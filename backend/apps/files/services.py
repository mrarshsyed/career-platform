"""Store files into quarantine and decide who may read them
(docs/package-2b/PRIVATE_STORAGE.md). Features call ``store`` for uploads; Package 3
adds ``store_generated`` for CVs the platform renders from confirmed facts
(docs/package-3/DATA_MODEL.md)."""

from __future__ import annotations

import hashlib
import re
import unicodedata

from django.conf import settings
from django.db import transaction

from apps.audit.services import record
from apps.identity.access import mfa_verified

from .models import StoredFile
from .storage import get_storage

SIGNATURES = {
    "application/pdf": (b"%PDF-",),
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": (b"PK\x03\x04",),
    "image/png": (b"\x89PNG\r\n\x1a\n",),
    "image/jpeg": (b"\xff\xd8\xff",),
    "text/plain": (),  # checked as UTF-8 text without NUL bytes
}


def discard_object(key: str) -> None:
    """Best-effort delete of an object whose database row was never committed (review
    finding 2). A failure is logged by key only; the orphan sweep removes it later."""
    import logging

    try:
        get_storage().delete(key)
    except Exception as exc:
        logging.getLogger("apps.files").warning(
            "file_orphan discard_failed key=%s error_class=%s", key, type(exc).__name__
        )


class FileRejected(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class NotAllowed(Exception):
    pass


def sanitize_name(name: str) -> str:
    name = re.split(r"[\\/]", name or "")[-1]
    name = "".join(ch for ch in name if unicodedata.category(ch)[0] != "C")
    name = " ".join(name.split()).strip(" .")
    return name[:200] or "file"


def _matches_signature(content_type: str, data: bytes) -> bool:
    if content_type == "text/plain":
        if b"\0" in data:
            return False
        try:
            data.decode("utf-8")
        except UnicodeDecodeError:
            return False
        return True
    return any(data.startswith(prefix) for prefix in SIGNATURES[content_type])


def _active_organization(request):
    from apps.tenancy.context import resolve_active_membership

    membership = resolve_active_membership(request)
    return membership.organization if membership else None


def _member_with_mfa(request, organization) -> bool:
    user = request.user
    if not (user.is_authenticated and user.is_active and mfa_verified(user)):
        return False
    active = _active_organization(request)
    return active is not None and active.pk == organization.pk


def can_write(request, *, owner_user=None, organization=None) -> bool:
    user = request.user
    if owner_user is not None:
        return bool(user.is_authenticated and user.is_active and user.pk == owner_user.pk)
    return _member_with_mfa(request, organization)


def can_read(request, stored: StoredFile) -> bool:
    """Candidate files: the owner only. Organization files: active members of that
    organization, MFA-verified, with it as the active organization."""
    user = request.user
    if not (user.is_authenticated and user.is_active):
        return False
    if stored.owner_user_id is not None:
        return stored.owner_user_id == user.pk
    return _member_with_mfa(request, stored.organization)


def store(
    *,
    data: bytes,
    name: str,
    content_type: str,
    owner_user=None,
    organization=None,
    request=None,
    purpose: str | None = None,
) -> StoredFile:
    """Validate, write to quarantine and record the file. The scan sweep (a separate
    worker process) picks it up; nothing is published from the caller's request.

    ``request`` is the writer's request; omit it only in trusted server-side code (the
    system as writer). Raises ``FileRejected``, ``NotAllowed`` or ``StorageUnavailable``.
    Nothing is written to S3 unless every check passes."""
    if (owner_user is None) == (organization is None):
        raise ValueError("Exactly one of owner_user and organization is required.")
    user_purposes = (StoredFile.Purpose.CANDIDATE_DOCUMENT, StoredFile.Purpose.CANDIDATE_CV)
    if purpose is None:
        purpose = (
            StoredFile.Purpose.CANDIDATE_DOCUMENT
            if owner_user is not None
            else StoredFile.Purpose.ORGANIZATION_DOCUMENT
        )
    elif owner_user is None or purpose not in user_purposes:
        raise ValueError("Uploads may not use this purpose.")
    if request is not None and not can_write(
        request, owner_user=owner_user, organization=organization
    ):
        raise NotAllowed
    if not data:
        raise FileRejected("empty")
    if len(data) > settings.FILES_MAX_BYTES:
        raise FileRejected("too_large")
    if content_type not in SIGNATURES:
        raise FileRejected("type_not_allowed")
    if not _matches_signature(content_type, data):
        raise FileRejected("content_mismatch")

    storage = get_storage()
    stored = StoredFile(
        owner_user=owner_user,
        organization=organization,
        purpose=purpose,
        original_name=sanitize_name(name),
        content_type=content_type,
        size=len(data),
        sha256=hashlib.sha256(data).hexdigest(),
        max_scan_attempts=settings.FILES_SCAN_MAX_ATTEMPTS,
        created_by=request.user if request is not None else None,
    )
    storage.put(stored.quarantine_key, data)
    try:
        with transaction.atomic():
            stored.save(force_insert=True)
            record(
                "file.stored",
                "success",
                actor=stored.created_by,
                target_user=owner_user,
                organization=organization,
                metadata={"file_id": str(stored.pk), "purpose": stored.purpose},
            )
    except BaseException:
        # The row was not written: remove the object now. A caller whose own
        # transaction later rolls back removes it too (``discard_object``).
        discard_object(stored.quarantine_key)
        raise
    # No publish, no on-commit callback (IMP-069): the scan sweep runs every few
    # seconds in the worker, so the request path never touches the broker.
    return stored


def store_generated(*, data: bytes, name: str, content_type: str, owner_user) -> StoredFile:
    """Store a CV the platform generated from the candidate's confirmed facts.

    The one way a file is created ``clean`` without a scan: the bytes come from the
    platform's own template, never from an upload. The purpose is fixed and a
    database constraint enforces that only this purpose may be clean unscanned.
    Must be called inside the caller's transaction; the object is written first, so
    a failed write leaves no row. If the row is not written the object is deleted; a
    caller whose transaction rolls back later deletes it with ``discard_object``."""
    if not data:
        raise FileRejected("empty")
    if content_type not in SIGNATURES or not _matches_signature(content_type, data):
        raise FileRejected("content_mismatch")
    stored = StoredFile(
        owner_user=owner_user,
        purpose=StoredFile.Purpose.CANDIDATE_GENERATED_CV,
        original_name=sanitize_name(name),
        content_type=content_type,
        size=len(data),
        sha256=hashlib.sha256(data).hexdigest(),
        state=StoredFile.State.CLEAN,
        scan_attempts=0,
        max_scan_attempts=0,
        created_by=owner_user,
    )
    get_storage().put(stored.clean_key, data)
    try:
        with transaction.atomic():
            stored.save(force_insert=True)
            record(
                "file.generated",
                "success",
                actor=owner_user,
                target_user=owner_user,
                metadata={"file_id": str(stored.pk), "purpose": stored.purpose},
            )
    except BaseException:
        discard_object(stored.clean_key)
        raise
    return stored


def publish_scan(pk) -> None:
    """Operator rescans only (``files_rescan``); never called from a web request."""
    import logging

    from .tasks import scan_file

    try:
        scan_file.apply_async(args=[str(pk)], retry=True)
    except Exception as exc:  # the periodic sweep scans every due file
        logging.getLogger("apps.files").warning(
            "file_scan publish_failed file_id=%s error_class=%s", pk, type(exc).__name__
        )


def issue_download_url(request, stored: StoredFile) -> str:
    """Only for a clean file the caller may read; check both before calling."""
    assert stored.state == StoredFile.State.CLEAN  # noqa: S101 (callers check first)
    url = get_storage().presign_clean(
        stored.clean_key,
        stored.original_name,
        stored.content_type,
        settings.S3_DOWNLOAD_URL_SECONDS,
    )
    record(
        "file.download_url_issued",
        "success",
        actor=request.user,
        target_user=stored.owner_user,
        organization=stored.organization,
        metadata={"file_id": str(stored.pk), "purpose": stored.purpose},
    )
    return url
