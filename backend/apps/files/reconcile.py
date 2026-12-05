"""Durable reconciliation of S3 objects with no ``StoredFile`` row (review finding 2).

Objects are written before their row commits. Callers delete the object when the
row is not committed, but that delete is best-effort: a crash, a lost connection or
an S3 error in between can leave an object behind. This sweep lists ``quarantine/``
and ``clean/`` and deletes objects older than ``FILES_ORPHAN_GRACE_SECONDS`` whose ID
has no row. The grace period is far longer than any upload or generation
transaction, so an object whose row is about to commit is never touched. Logs
counts only, never keys of files that are kept or any file content."""

from __future__ import annotations

import logging
import uuid
from dataclasses import dataclass
from datetime import timedelta

from django.conf import settings
from django.utils import timezone

from .models import StoredFile
from .storage import CLEAN_PREFIX, QUARANTINE_PREFIX, get_storage

logger = logging.getLogger("apps.files")
BATCH = 500


@dataclass
class Result:
    scanned: int = 0
    deleted: int = 0
    kept_recent: int = 0
    unrecognised: int = 0
    failed: int = 0


def reconcile_orphans(*, dry_run: bool = False) -> Result:
    storage = get_storage()
    cutoff = timezone.now() - timedelta(seconds=settings.FILES_ORPHAN_GRACE_SECONDS)
    result = Result()
    for prefix in (QUARANTINE_PREFIX, CLEAN_PREFIX):
        batch: list[tuple[str, uuid.UUID]] = []
        for key, modified in storage.list_objects(prefix):
            result.scanned += 1
            try:
                pk = uuid.UUID(key[len(prefix) :])
            except ValueError:
                result.unrecognised += 1  # not a key this app writes: left alone
                continue
            if modified > cutoff:
                result.kept_recent += 1
                continue
            batch.append((key, pk))
            if len(batch) >= BATCH:
                _delete_orphans(storage, batch, result, dry_run)
                batch = []
        _delete_orphans(storage, batch, result, dry_run)
    logger.info(
        "file_orphans scanned=%d deleted=%d kept_recent=%d unrecognised=%d failed=%d dry_run=%s",
        result.scanned,
        result.deleted,
        result.kept_recent,
        result.unrecognised,
        result.failed,
        dry_run,
    )
    return result


def _delete_orphans(storage, batch, result: Result, dry_run: bool) -> None:
    if not batch:
        return
    known = set(
        StoredFile.objects.filter(pk__in=[pk for _, pk in batch]).values_list("pk", flat=True)
    )
    for key, pk in batch:
        if pk in known:
            continue
        if dry_run:
            result.deleted += 1
            continue
        try:
            storage.delete(key)
        except Exception as exc:
            result.failed += 1
            logger.warning("file_orphan delete_failed error_class=%s", type(exc).__name__)
        else:
            result.deleted += 1
