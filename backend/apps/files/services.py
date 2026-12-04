"""Store files into quarantine and decide who may read them
(docs/package-2b/PRIVATE_STORAGE.md). There is no upload endpoint in Package 2B:
later approved features call ``store``."""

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
) -> StoredFile:
    """Validate, write to quarantine and record the file; a scan is queued after commit.

    ``request`` is the writer's request; omit it only in trusted server-side code (the
    system as writer). Raises ``FileRejected``, ``NotAllowed`` or ``StorageUnavailable``.
    Nothing is written to S3 unless every check passes."""
    if (owner_user is None) == (organization is None):
        raise ValueError("Exactly one of owner_user and organization is required.")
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
        purpose=(
            StoredFile.Purpose.CANDIDATE_DOCUMENT
            if owner_user is not None
            else StoredFile.Purpose.ORGANIZATION_DOCUMENT
        ),
        original_name=sanitize_name(name),
        content_type=content_type,
        size=len(data),
        sha256=hashlib.sha256(data).hexdigest(),
        max_scan_attempts=settings.FILES_SCAN_MAX_ATTEMPTS,
        created_by=request.user if request is not None else None,
    )
    storage.put(stored.quarantine_key, data)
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
        pk = stored.pk
        transaction.on_commit(lambda: publish_scan(pk))
    return stored


def publish_scan(pk) -> None:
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
