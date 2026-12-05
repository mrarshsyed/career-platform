"""Uploaded CVs and extraction drafts (docs/package-3/API_V1.md, CV_PIPELINE.md).

Ownership comes from the caller's account. Extracted values change the profile only
through ``confirm_draft``: the candidate's reviewed selection, validated exactly like
manual entry, applied in one transaction under row locks. Existing entries are never
modified, and a confirmed personal value is replaced only when the candidate names
it in ``replace``.
"""

from __future__ import annotations

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Max
from django.db.models.functions import Lower
from django.utils import timezone
from rest_framework import serializers

from apps.audit.services import record
from apps.candidates import serializers as cs
from apps.candidates.services import SECTIONS, get_profile, lock_profile
from apps.files import services as files
from apps.files.models import StoredFile

from .extraction import retry_allowed
from .models import CandidateDocument, ExtractionDraft, ExtractionJob

PDF = "application/pdf"
DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
EXTENSIONS = {".pdf": PDF, ".docx": DOCX}
PERSONAL_FIELDS = ("full_name", "headline", "city", "country", "phone", "summary")
DRAFT_SECTIONS = ("experience", "education", "skills", "languages", "certifications")


class UploadRefused(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class DraftDecided(Exception):
    pass


class ConfirmationRequired(Exception):
    def __init__(self, conflicts: list[str]):
        super().__init__("conflicts")
        self.conflicts = conflicts


class ConfirmInvalid(Exception):
    def __init__(self, errors: dict):
        super().__init__("invalid")
        self.errors = errors


class LimitReached(Exception):
    pass


class StaleRevision(Exception):
    """The profile changed after the candidate reviewed it (another device)."""

    def __init__(self, profile):
        super().__init__("stale")
        self.profile = profile


# Upload ----------------------------------------------------------------------------


def declared_type(upload) -> str | None:
    """PDF or DOCX by declared type; a generic declared type falls back to the
    extension. The file signature is checked separately by the storage service."""
    declared = (upload.content_type or "").split(";")[0].strip().lower()
    if declared in (PDF, DOCX):
        return declared
    if declared in ("", "application/octet-stream"):
        name = (upload.name or "").lower()
        for extension, content_type in EXTENSIONS.items():
            if name.endswith(extension):
                return content_type
    return None


def upload_cv(request, upload) -> tuple[CandidateDocument, bool]:
    """Store an uploaded CV. Returns ``(document, created)``."""
    import hashlib

    if upload is None:
        raise UploadRefused("file_required")
    content_type = declared_type(upload)
    if content_type is None:
        raise UploadRefused("unsupported_type")
    if upload.size == 0:
        raise UploadRefused("file_empty")
    if upload.size > settings.FILES_MAX_BYTES:
        raise UploadRefused("file_too_large")
    data = upload.read(settings.FILES_MAX_BYTES + 1)
    user = request.user
    sha256 = hashlib.sha256(data).hexdigest()
    get_profile(user)
    written: list[str] = []
    try:
        with transaction.atomic():
            # Review finding 2: the profile row lock serializes this candidate's uploads,
            # so the duplicate check and the document limit below see every earlier
            # upload. Concurrent copies of one file return one document and one job;
            # concurrent distinct files cannot pass the limit together.
            lock_profile(user)
            existing = CandidateDocument.objects.filter(owner=user, sha256=sha256).first()
            if existing is not None:
                return existing, False
            if CandidateDocument.objects.filter(owner=user).count() >= settings.CV_MAX_DOCUMENTS:
                raise LimitReached
            stored = files.store(
                data=data,
                name=upload.name or "cv",
                content_type=content_type,
                owner_user=user,
                request=request,
                purpose=StoredFile.Purpose.CANDIDATE_CV,
            )
            written.append(stored.quarantine_key)
            document = CandidateDocument.objects.create(
                owner=user,
                stored_file=stored,
                original_name=stored.original_name,
                content_type=stored.content_type,
                sha256=stored.sha256,
                size=stored.size,
            )
            ExtractionJob.objects.create(
                document=document, max_attempts=settings.CV_EXTRACTION_MAX_ATTEMPTS
            )
            record(
                "cv.uploaded",
                "success",
                actor=user,
                target_user=user,
                metadata={"document_id": str(document.pk), "file_id": str(stored.pk)},
            )
    except BaseException as exc:
        # Nothing committed: the object written to quarantine has no row. Delete it now;
        # the orphan sweep (apps/files/reconcile.py) catches a delete that fails here.
        for key in written:
            files.discard_object(key)
        if isinstance(exc, files.FileRejected):
            code = {"empty": "file_empty", "too_large": "file_too_large"}.get(
                exc.code, "unsupported_type"
            )
            raise UploadRefused(code) from None
        if isinstance(exc, IntegrityError):  # backstop: the unique (owner, sha256)
            return CandidateDocument.objects.get(owner=user, sha256=sha256), False
        raise
    return document, True


# Reads -----------------------------------------------------------------------------


def documents_for(user):
    return CandidateDocument.objects.filter(owner=user).select_related(
        "stored_file", "extraction", "extraction__draft"
    )


def document_data(document: CandidateDocument) -> dict:
    job = getattr(document, "extraction", None)
    draft = getattr(job, "draft", None) if job else None
    return {
        "id": str(document.pk),
        "original_name": document.original_name,
        "content_type": document.content_type,
        "size": document.size,
        "created_at": document.created_at.isoformat(),
        "scan_state": document.stored_file.state,
        "extraction": (
            {
                "state": job.state,
                "attempts": job.attempts,
                "max_attempts": job.max_attempts,
                "error_code": job.error_code or None,
                "retry_allowed": retry_allowed(job),
            }
            if job
            else None
        ),
        "draft": {"id": str(draft.pk), "state": draft.state} if draft else None,
    }


def conflicts_of(profile, data: dict) -> list[dict]:
    conflicts = []
    for name, value in (data.get("personal") or {}).items():
        current = getattr(profile, name, "")
        if current and value and current != value:
            conflicts.append({"field": name, "current": current, "extracted": value})
    return conflicts


def draft_data(draft: ExtractionDraft) -> dict:
    profile = draft.profile
    return {
        "id": str(draft.pk),
        "document_id": str(draft.job.document_id),
        "state": draft.state,
        "provider": draft.provider,
        "synthetic": draft.provider == "test",
        "data": draft.data,
        # The confirmed profile revision the conflicts were computed against; the
        # candidate's confirmation must name it (review finding 1).
        "profile_revision": profile.revision,
        "conflicts": conflicts_of(profile, draft.data) if draft.state == "pending_review" else [],
        "decision": draft.decision,
        "created_at": draft.created_at.isoformat(),
        "decided_at": draft.decided_at.isoformat() if draft.decided_at else None,
    }


# Confirm and reject ----------------------------------------------------------------


class ConfirmSerializer(cs.StrictSerializer):
    # The profile revision the candidate reviewed (from GET .../draft). Required.
    profile_revision = serializers.IntegerField(min_value=1)
    personal = serializers.DictField(required=False)
    replace = serializers.ListField(
        child=serializers.ChoiceField(choices=PERSONAL_FIELDS), required=False, max_length=6
    )
    experience = serializers.ListField(child=serializers.DictField(), required=False, max_length=30)
    education = serializers.ListField(child=serializers.DictField(), required=False, max_length=20)
    skills = serializers.ListField(child=serializers.DictField(), required=False, max_length=60)
    languages = serializers.ListField(child=serializers.DictField(), required=False, max_length=20)
    certifications = serializers.ListField(
        child=serializers.DictField(), required=False, max_length=30
    )


class PersonalConfirm(cs.StrictSerializer):
    full_name = cs.Text(150)
    headline = cs.Text(160)
    city = cs.Text(100)
    country = cs.CodeField(cs.codes.countries)
    phone = cs.Text(32)
    summary = cs.Text(2000)

    validate_phone = cs.ProfilePatchSerializer.validate_phone


def _validate_selection(draft: ExtractionDraft, body: dict) -> tuple[dict, dict]:
    """Validate the candidate's selection with the manual-entry rules. Returns
    ``(personal, sections)``; raises ConfirmInvalid with per-item errors."""
    errors: dict = {}
    personal = {}
    if body.get("personal"):
        serializer = PersonalConfirm(data=body["personal"])
        if serializer.is_valid():
            personal = {k: v for k, v in serializer.validated_data.items() if v != ""}
        else:
            errors["personal"] = serializer.errors
    sections: dict[str, list] = {}
    for name in DRAFT_SECTIONS:
        known = {item["item_id"] for item in draft.data.get(name, [])}
        seen: set[str] = set()
        accepted = []
        for index, item in enumerate(body.get(name) or []):
            key = str(item.get("item_id", index))
            item_id = item.get("item_id")
            if item_id not in known:
                errors.setdefault(name, {})[key] = {"item_id": ["Not an item of this draft."]}
                continue
            if item_id in seen:
                errors.setdefault(name, {})[key] = {"item_id": ["Submitted more than once."]}
                continue
            seen.add(item_id)
            fields = {k: v for k, v in item.items() if k != "item_id"}
            spec = SECTIONS[name]
            serializer = spec.serializer(data=fields)
            if not serializer.is_valid():
                errors.setdefault(name, {})[key] = serializer.errors
                continue
            values = dict(serializer.validated_data)
            problems = spec.serializer.check(values)
            if problems:
                errors.setdefault(name, {})[key] = problems
                continue
            accepted.append((item_id, values))
        sections[name] = accepted
    if errors:
        raise ConfirmInvalid(errors)
    return personal, sections


def _draft_for_update(user, document_id) -> ExtractionDraft | None:
    return (
        ExtractionDraft.objects.select_for_update()
        .select_related("job__document")
        .filter(job__document__pk=document_id, job__document__owner=user)
        .first()
    )


def confirm_draft(user, document_id, body: dict):
    """Apply the selection. Returns ``(profile, decision)``, or None if no draft."""
    replace = set(body.get("replace") or [])
    with transaction.atomic():
        profile = lock_profile(user)  # lock order: profile, then draft
        draft = _draft_for_update(user, document_id)
        if draft is None:
            return None
        if draft.state != ExtractionDraft.State.PENDING_REVIEW:
            raise DraftDecided
        # Checked under the profile lock: the conflicts the candidate saw are only
        # valid for the revision they reviewed. Nothing is applied on a mismatch.
        if profile.revision != body["profile_revision"]:
            raise StaleRevision(profile)
        personal, sections = _validate_selection(draft, body)

        conflicts = sorted(
            name
            for name, value in personal.items()
            if getattr(profile, name) and getattr(profile, name) != value and name not in replace
        )
        if conflicts:
            raise ConfirmationRequired(conflicts)

        changed = [name for name, value in personal.items() if getattr(profile, name) != value]
        replaced = sorted(name for name in changed if getattr(profile, name))
        for name in changed:
            setattr(profile, name, personal[name])

        document = draft.job.document
        applied, skipped, accepted_ids = {}, {}, []
        for name, items in sections.items():
            spec = SECTIONS[name]
            model = spec.model
            existing = model.objects.filter(profile=profile)
            if existing.count() + len(items) > spec.limit:
                raise LimitReached
            names = (
                set(existing.annotate(n=Lower("name")).values_list("n", flat=True))
                if spec.unique_name
                else set()
            )
            top = existing.aggregate(m=Max("position"))["m"] if spec.ordered else None
            created = 0
            for item_id, values in items:
                if spec.unique_name:
                    if values["name"].lower() in names:
                        skipped.setdefault(name, []).append(item_id)
                        continue
                    names.add(values["name"].lower())
                if spec.ordered and "position" not in values:
                    top = 0 if top is None else top + 1
                    values["position"] = top
                model.objects.create(
                    profile=profile, source="cv", source_document=document, **values
                )
                accepted_ids.append(item_id)
                created += 1
            applied[name] = created

        if changed or any(applied.values()):
            profile.revision += 1
            profile.save(update_fields=[*changed, "revision", "updated_at"])

        decision = {
            "applied": applied,
            "skipped": skipped,
            "replaced": replaced,
            "personal_fields": sorted(changed),
            "accepted_item_ids": accepted_ids,
        }
        draft.state = ExtractionDraft.State.CONFIRMED
        draft.decision = decision
        draft.decided_at = timezone.now()
        draft.save(update_fields=["state", "decision", "decided_at"])
        record(
            "cv.draft_confirmed",
            "success",
            actor=user,
            target_user=user,
            metadata={
                "document_id": str(document.pk),
                "draft_id": str(draft.pk),
                "applied": applied,
                "skipped": {k: len(v) for k, v in skipped.items()},
                "replaced": replaced,
            },
        )
    return profile, decision


def reject_draft(user, document_id) -> ExtractionDraft | None:
    with transaction.atomic():
        draft = _draft_for_update(user, document_id)
        if draft is None:
            return None
        if draft.state != ExtractionDraft.State.PENDING_REVIEW:
            raise DraftDecided
        draft.state = ExtractionDraft.State.REJECTED
        draft.decision = {"rejected": True}
        draft.decided_at = timezone.now()
        draft.save(update_fields=["state", "decision", "decided_at"])
        record(
            "cv.draft_rejected",
            "success",
            actor=user,
            target_user=user,
            metadata={"document_id": str(document_id), "draft_id": str(draft.pk)},
        )
    return draft
