"""Claim and scan quarantined files (docs/package-2b/PRIVATE_STORAGE.md).

Fail closed: a file becomes ``clean`` only after clamd answered OK for exactly the
bytes recorded at upload (SHA-256 re-verified while streaming), the copy to
``clean/`` was conditional on the ETag returned by the read that supplied the scanned
bytes, and the promoted copy's SHA-256 was verified again. Every error leaves it
quarantined; repeated errors end in ``scan_failed``, which is still quarantined and
never served.
"""

from __future__ import annotations

import hashlib
import logging
import random
import uuid
from collections.abc import Iterator
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.audit.services import record

from .models import StoredFile
from .scanner import ScannerError, ScannerUnavailable, default_scanner
from .storage import ObjectMissing, SourceChanged, StorageUnavailable, get_storage

logger = logging.getLogger("apps.files")
State = StoredFile.State
RETRYABLE = (ScannerUnavailable, ScannerError, StorageUnavailable, ObjectMissing, SourceChanged)


def claim(pk=None) -> StoredFile | None:
    """Take one due file for this worker. A file whose final attempt was abandoned by a
    dead worker becomes ``scan_failed`` (still quarantined) instead."""
    while True:
        now = timezone.now()
        due = Q(state=State.QUARANTINED, next_scan_at__lte=now) | Q(
            state=State.SCANNING, lease_expires_at__lte=now
        )
        with transaction.atomic():
            candidates = StoredFile.objects.select_for_update(skip_locked=True).filter(due)
            if pk is not None:
                candidates = candidates.filter(pk=pk)
            stored = candidates.order_by("next_scan_at").first()
            if stored is None:
                return None
            if stored.scan_attempts < stored.max_scan_attempts:
                return _take(stored, now)
            stored.state = State.SCAN_FAILED
            stored.last_error = "lease_expired"
            stored.claim_token = stored.lease_expires_at = None
            stored.save(update_fields=["state", "last_error", "claim_token", "lease_expires_at"])
            _audit(stored, State.SCAN_FAILED, "")
        _log(stored, State.SCAN_FAILED, "lease_expired")


def _take(stored: StoredFile, now) -> StoredFile:
    stored.state = State.SCANNING
    stored.scan_attempts += 1
    stored.claim_token = uuid.uuid4()
    stored.lease_expires_at = now + timedelta(seconds=settings.FILES_SCAN_LEASE_SECONDS)
    stored.save(update_fields=["state", "scan_attempts", "claim_token", "lease_expires_at"])
    return stored


class _Digesting:
    """Passes chunks through while computing their SHA-256."""

    def __init__(self, chunks: Iterator[bytes]):
        self.chunks = chunks
        self.hasher = hashlib.sha256()

    def __iter__(self):
        for chunk in self.chunks:
            self.hasher.update(chunk)
            yield chunk


def _digest_of(storage, key: str) -> str:
    hasher = hashlib.sha256()
    for chunk in storage.iter_chunks(key, settings.CLAMAV_CHUNK_BYTES):
        hasher.update(chunk)
    return hasher.hexdigest()


def scan(stored: StoredFile, scanner=None) -> str:
    """Scan a claimed file and record the outcome. Returns the resulting state."""
    scanner = scanner or default_scanner()
    try:
        storage = get_storage()
        if not storage.exists(stored.quarantine_key):
            # A previous attempt may have copied the file to clean/ and then died.
            if storage.exists(stored.clean_key) and (
                _digest_of(storage, stored.clean_key) == stored.sha256
            ):
                return _finish(stored, State.CLEAN)
            raise ObjectMissing(stored.quarantine_key)
        scanned = storage.read(stored.quarantine_key, settings.CLAMAV_CHUNK_BYTES)
        stream = _Digesting(scanned.chunks)
        result = scanner.scan(stream)
        if stream.hasher.hexdigest() != stored.sha256:
            # The object changed in quarantine: never clean; kept for investigation.
            return _finish(stored, State.INFECTED, detection="digest_mismatch")
        if not result.clean:
            try:
                storage.delete(stored.quarantine_key)
            except StorageUnavailable:
                logger.warning("file_scan delete_failed file_id=%s", stored.pk)
            return _finish(stored, State.INFECTED, detection=result.signature)
        _promote(storage, stored, scanned.etag)
        storage.delete(stored.quarantine_key)
        return _finish(stored, State.CLEAN)
    except RETRYABLE as exc:
        return _retry_or_fail(stored, exc)


def _promote(storage, stored: StoredFile, etag: str) -> None:
    """Copy the scanned object into clean storage, or leave the file quarantined.

    The copy is conditional on the ETag from the scan read, so S3 refuses it if the
    quarantined object changed after it was read (``SourceChanged``). The promoted
    copy is then hashed again and compared with the scanned digest. That catches a
    store that does not enforce copy conditions and an ETag collision (with SSE-S3
    the ETag is an MD5); a mismatch deletes the copy and keeps the file quarantined.
    """
    storage.copy(stored.quarantine_key, stored.clean_key, etag=etag)
    if _digest_of(storage, stored.clean_key) != stored.sha256:
        storage.delete(stored.clean_key)
        raise SourceChanged(stored.quarantine_key)


def dispatch_due(limit: int | None = None) -> int:
    limit = limit or settings.FILES_SCAN_BATCH_SIZE
    processed = 0
    while processed < limit:
        stored = claim()
        if stored is None:
            break
        scan(stored)
        processed += 1
    return processed


def rescan(pk) -> bool:
    """Operator action: re-queue a scan_failed file with a fresh attempt budget."""
    updated = StoredFile.objects.filter(pk=pk, state=State.SCAN_FAILED).update(
        state=State.QUARANTINED,
        scan_attempts=0,
        next_scan_at=timezone.now(),
        claim_token=None,
        lease_expires_at=None,
    )
    if updated:
        stored = StoredFile.objects.get(pk=pk)
        record(
            "file.rescan_requested",
            "success",
            target_user=stored.owner_user,
            organization=stored.organization,
            metadata={"file_id": str(pk), "purpose": stored.purpose},
        )
        from .services import publish_scan

        publish_scan(pk)
    return bool(updated)


def backoff(attempts: int) -> timedelta:
    """1, 2, 4, 8, 16 then 30 minutes, each plus up to 10% jitter."""
    minutes = min(2 ** max(attempts - 1, 0), 30)
    return timedelta(minutes=minutes) * (1 + random.random() * 0.1)  # noqa: S311 (jitter)


def _describe(exc: Exception) -> str:
    if isinstance(exc, SourceChanged):
        return "source_changed"
    detail = str(exc) if isinstance(exc, ScannerUnavailable | ScannerError) else ""
    return f"{type(exc).__name__} {detail}".strip()[:120]


def _retry_or_fail(stored: StoredFile, exc: Exception) -> str:
    error = _describe(exc)
    if stored.scan_attempts >= stored.max_scan_attempts:
        return _finish(stored, State.SCAN_FAILED, error=error)
    updated = StoredFile.objects.filter(
        pk=stored.pk, claim_token=stored.claim_token, state=State.SCANNING
    ).update(
        state=State.QUARANTINED,
        next_scan_at=timezone.now() + backoff(stored.scan_attempts),
        last_error=error,
        claim_token=None,
        lease_expires_at=None,
    )
    _log(stored, State.QUARANTINED if updated else "claim_lost", error)
    return State.QUARANTINED


EVENTS = {
    State.CLEAN: ("file.scan_clean", "success"),
    State.INFECTED: ("file.scan_infected", "failure"),
    State.SCAN_FAILED: ("file.scan_failed", "failure"),
}


def _finish(stored: StoredFile, state: str, *, detection: str = "", error: str = "") -> str:
    now = timezone.now()
    with transaction.atomic():
        updated = StoredFile.objects.filter(
            pk=stored.pk, claim_token=stored.claim_token, state=State.SCANNING
        ).update(
            state=state,
            detection=detection[:200],
            last_error=error,
            scanned_at=now if state in (State.CLEAN, State.INFECTED) else None,
            claim_token=None,
            lease_expires_at=None,
        )
        if updated:
            _audit(stored, state, detection)
    _log(stored, state if updated else "claim_lost", error or detection)
    return state


def _audit(stored: StoredFile, state: str, detection: str) -> None:
    event, outcome = EVENTS[state]
    metadata = {"file_id": str(stored.pk), "purpose": stored.purpose}
    if detection:
        metadata["detection"] = detection[:200]
    record(
        event,
        outcome,
        target_user=stored.owner_user,
        organization=stored.organization,
        metadata=metadata,
    )


def _log(stored: StoredFile, state: str, detail: str) -> None:
    level = logging.INFO if state == State.CLEAN else logging.WARNING
    logger.log(
        level,
        "file_scan state=%s file_id=%s attempt=%d detail=%s",
        state,
        stored.pk,
        stored.scan_attempts,
        detail or "-",
    )
