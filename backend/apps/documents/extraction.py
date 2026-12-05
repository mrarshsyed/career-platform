"""The CV extraction sweep (docs/package-3/CV_PIPELINE.md).

Only clean files reach extraction, checked three times: the claim requires the
stored file to be ``clean`` in the same transaction that takes the lease; the worker
reads only the ``clean/`` object; the bytes must hash to the SHA-256 recorded at
upload. Infected and unscannable files block the job, and the parser never sees
them.

A job is claimed with ``SELECT … FOR UPDATE SKIP LOCKED`` plus a lease and a claim
token, as in the Package 2B outbox. The draft is created only by the conditional
``running → succeeded`` transition holding the current claim token, and the draft is
one-to-one with the job, so duplicated or late workers can never create a second
draft or change an existing one.
"""

from __future__ import annotations

import hashlib
import json
import logging
import subprocess
import sys
import tempfile
import uuid
from datetime import timedelta
from pathlib import Path

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone

from apps.ai import gateway
from apps.ai.models import Budget
from apps.audit.services import record
from apps.candidates.services import get_profile
from apps.files.models import StoredFile
from apps.files.storage import StorageUnavailable, get_storage

from . import ai_task
from .models import ExtractionDraft, ExtractionJob

logger = logging.getLogger("apps.documents")
State = ExtractionJob.State
FileState = StoredFile.State
SCRIPT = Path(__file__).resolve().parent / "textextract.py"
WALL_SECONDS = 30
# Review finding 3: the parser starts with this environment and nothing else, so no
# database, Redis, S3, email or AI credential from the worker reaches it. It runs in an
# empty temporary working directory with no inherited file descriptors. Filesystem and
# network restriction is a deployment gate (docs/package-3/CV_PIPELINE.md).
PARSER_ENV = {
    "PATH": "/usr/bin:/bin",
    "LANG": "C.UTF-8",
    "LC_ALL": "C.UTF-8",
    "PYTHONDONTWRITEBYTECODE": "1",
}
# Errors a candidate may retry (the cause may be temporary). Everything else is final
# for that file; manual entry stays available.
RETRYABLE = frozenset(
    {
        "ai_timeout",
        "ai_provider_unavailable",
        "ai_invalid_output",
        "ai_disabled",
        "ai_budget_exceeded",
        "ai_task_disabled",
        "storage_unavailable",
    }
)
GATEWAY_REFUSALS = frozenset({"ai_disabled", "ai_budget_exceeded", "ai_task_disabled"})
KINDS = {
    "application/pdf": "pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
}


class ExtractionFailed(Exception):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


# Scan hand-off -------------------------------------------------------------------


def advance_waiting() -> int:
    """Move jobs whose file finished scanning: clean → pending; infected or
    scan_failed → blocked. Conditional updates, safe to run concurrently.

    The ``waiting_for_scan`` condition must be on the row the UPDATE modifies, not
    only inside a subquery. A filter across the file join makes Django emit
    ``UPDATE … WHERE id IN (SELECT … WHERE state = 'waiting_for_scan' …)``; when the
    UPDATE waits for a row lock, PostgreSQL re-checks only the outer WHERE against the
    new row version, so a job another worker claimed meanwhile was reset to pending
    and claimed twice. So: select the candidates, then update only rows still waiting
    (no join, so the state check is re-evaluated after any lock wait)."""
    now = timezone.now()
    waiting = ExtractionJob.objects.filter(state=State.WAITING_FOR_SCAN)
    clean_ids = list(
        waiting.filter(document__stored_file__state=FileState.CLEAN).values_list("pk", flat=True)
    )
    released = 0
    if clean_ids:
        released = ExtractionJob.objects.filter(
            pk__in=clean_ids, state=State.WAITING_FOR_SCAN
        ).update(state=State.PENDING, next_attempt_at=now)
    blocked_ids = list(
        waiting.filter(
            document__stored_file__state__in=[FileState.INFECTED, FileState.SCAN_FAILED]
        ).values_list("pk", flat=True)
    )
    blocked = 0
    for pk in blocked_ids:
        updated = ExtractionJob.objects.filter(pk=pk, state=State.WAITING_FOR_SCAN).update(
            state=State.BLOCKED, error_code="file_blocked", finished_at=now
        )
        if updated:
            blocked += 1
            job = ExtractionJob.objects.select_related("document").get(pk=pk)
            _audit(job, "cv.extraction_blocked", "failure")
            _log(job, State.BLOCKED, "file_blocked")
    return released + blocked


# Claim -----------------------------------------------------------------------------


def claim(pk=None) -> ExtractionJob | None:
    while True:
        now = timezone.now()
        due = Q(state=State.PENDING, next_attempt_at__lte=now) | Q(
            state=State.RUNNING, lease_expires_at__lte=now
        )
        with transaction.atomic():
            candidates = (
                ExtractionJob.objects.select_for_update(skip_locked=True, of=("self",))
                .select_related("document__stored_file")
                # Check 1: only while the stored file is clean, in this transaction.
                .filter(due, document__stored_file__state=FileState.CLEAN)
            )
            if pk is not None:
                candidates = candidates.filter(pk=pk)
            job = candidates.order_by("next_attempt_at").first()
            if job is None:
                return None
            if job.attempts < job.max_attempts:
                job.state = State.RUNNING
                job.attempts += 1
                job.claim_token = uuid.uuid4()
                job.lease_expires_at = now + timedelta(seconds=settings.CV_EXTRACTION_LEASE_SECONDS)
                job.save(update_fields=["state", "attempts", "claim_token", "lease_expires_at"])
                return job
            # The final attempt was abandoned by a dead worker.
            job.state = State.FAILED
            job.error_code = "lease_expired"
            job.finished_at = now
            job.claim_token = job.lease_expires_at = None
            job.save(
                update_fields=[
                    "state",
                    "error_code",
                    "finished_at",
                    "claim_token",
                    "lease_expires_at",
                ]
            )
        _log(job, State.FAILED, "lease_expired")


# Run -------------------------------------------------------------------------------


def parser_env() -> dict[str, str]:
    """The complete environment of the parser process: an explicit allowlist."""
    return dict(PARSER_ENV)


def _launch_parser(kind: str, data: bytes) -> subprocess.CompletedProcess:
    with tempfile.TemporaryDirectory(prefix="cp-parser-") as workdir:
        return subprocess.run(  # noqa: S603 (fixed argv; input on stdin)
            [sys.executable, "-I", str(SCRIPT), kind],
            input=data,
            capture_output=True,
            timeout=WALL_SECONDS,
            check=False,
            env=parser_env(),
            cwd=workdir,
            close_fds=True,
        )


def run_text_extractor(kind: str, data: bytes) -> str:
    """The isolated parser subprocess. Returns text or raises ExtractionFailed."""
    try:
        completed = _launch_parser(kind, data)
    except subprocess.TimeoutExpired:
        raise ExtractionFailed("parser_limit") from None
    if completed.returncode != 0:
        # Killed by a resource limit (negative: signal) or crashed.
        raise ExtractionFailed("parser_limit" if completed.returncode < 0 else "unreadable")
    try:
        result = json.loads(completed.stdout)
    except ValueError:
        raise ExtractionFailed("unreadable") from None
    if not isinstance(result, dict) or not result.get("ok"):
        code = result.get("code") if isinstance(result, dict) else None
        raise ExtractionFailed(code if isinstance(code, str) else "unreadable")
    text = result.get("text")
    if not isinstance(text, str) or not text:
        raise ExtractionFailed("no_text")
    return text


def _read_clean(stored: StoredFile) -> bytes:
    """Check 2 and 3: the clean object only, and exactly the uploaded bytes."""
    fresh = StoredFile.objects.get(pk=stored.pk)
    if fresh.state != FileState.CLEAN:
        raise ExtractionFailed("file_blocked")
    try:
        storage = get_storage()
        data = b"".join(storage.iter_chunks(fresh.clean_key, settings.CLAMAV_CHUNK_BYTES))
    except StorageUnavailable:
        raise ExtractionFailed("storage_unavailable") from None
    except Exception:
        raise ExtractionFailed("file_changed") from None
    if hashlib.sha256(data).hexdigest() != fresh.sha256:
        raise ExtractionFailed("file_changed")
    return data


def ensure_candidate_budget(user) -> None:
    """DEC-3-3: the candidate's monthly budget is created on first use from
    ``AI_CANDIDATE_MONTHLY_TOKENS`` (0 when deployed until the owner sets it), or from
    the value an authorized admin set on the AI controls screen (DEC-6C-4)."""
    try:
        with transaction.atomic():
            Budget.objects.get_or_create(
                scope=Budget.Scope.USER,
                user=user,
                organization=None,
                period_start=gateway.current_period(),
                defaults={"limit_tokens": gateway.candidate_monthly_tokens()},
            )
    except IntegrityError:  # created concurrently
        pass


def execute(job: ExtractionJob) -> str:
    """Run one claimed attempt and record its outcome. Returns the resulting state."""
    document = job.document
    if ExtractionDraft.objects.filter(job=job).exists():
        # A draft already exists (for example a job re-queued by hand): never call the
        # provider again and never touch the draft.
        return _finish(job, State.SUCCEEDED, error="", audit=False)
    try:
        data = _read_clean(document.stored_file)
        text = run_text_extractor(KINDS.get(document.content_type, ""), data)
        del data
        ensure_candidate_budget(document.owner)
        try:
            result = gateway.run(
                ai_task.TASK, {"text": text[: settings.CV_EXTRACT_TEXT_CHARS]}, actor=document.owner
            )
        except gateway.GatewayError as exc:
            raise ExtractionFailed(exc.code) from None
        finally:
            del text
        data = ai_task.normalise(result.output)
    except ExtractionFailed as failure:
        state = State.UNAVAILABLE if failure.code in GATEWAY_REFUSALS else State.FAILED
        return _finish(job, state, error=failure.code)
    except Exception as exc:
        logger.warning(
            "cv_extraction unexpected job_id=%s error_class=%s", job.pk, type(exc).__name__
        )
        return _finish(job, State.FAILED, error="internal_error")
    return _succeed(job, data, result.request_id)


def _succeed(job: ExtractionJob, data: dict, request_id: str) -> str:
    from apps.ai.models import GatewayRequest
    from apps.ai.providers import get_provider

    provider = get_provider()
    ledger = GatewayRequest.objects.filter(pk=request_id).first()
    now = timezone.now()
    with transaction.atomic():
        updated = ExtractionJob.objects.filter(
            pk=job.pk, claim_token=job.claim_token, state=State.RUNNING
        ).update(
            state=State.SUCCEEDED,
            error_code="",
            finished_at=now,
            claim_token=None,
            lease_expires_at=None,
            gateway_request=ledger,
        )
        if not updated:
            _log(job, "claim_lost", "")
            return "claim_lost"
        if ExtractionDraft.objects.filter(job=job).exists():  # one draft per job, ever
            _log(job, State.SUCCEEDED, "draft_exists")
            return State.SUCCEEDED
        ExtractionDraft.objects.create(
            job=job,
            profile=get_profile(job.document.owner),
            data=data,
            provider=ledger.provider if ledger else (provider.name if provider else ""),
            model=ledger.model if ledger else "",
            prompt_version=ai_task.PROMPT_VERSION,
        )
        _audit(job, "cv.extraction_succeeded", "success")
    _log(job, State.SUCCEEDED, "")
    return State.SUCCEEDED


def _finish(job: ExtractionJob, state: str, *, error: str, audit: bool = True) -> str:
    updated = ExtractionJob.objects.filter(
        pk=job.pk, claim_token=job.claim_token, state=State.RUNNING
    ).update(
        state=state,
        error_code=error,
        finished_at=timezone.now(),
        claim_token=None,
        lease_expires_at=None,
    )
    if updated and audit:
        _audit(job, f"cv.extraction_{state}", "failure", error=error)
    _log(job, state if updated else "claim_lost", error)
    return state if updated else "claim_lost"


def dispatch_due(limit: int | None = None) -> int:
    advance_waiting()
    limit = limit or settings.CV_EXTRACTION_BATCH_SIZE
    processed = 0
    while processed < limit:
        job = claim()
        if job is None:
            break
        execute(job)
        processed += 1
    return processed


# Candidate retry -------------------------------------------------------------------


def retry_allowed(job: ExtractionJob) -> bool:
    return (
        job.state in (State.FAILED, State.UNAVAILABLE)
        and job.error_code in RETRYABLE
        and job.attempts < job.max_attempts
        and not ExtractionDraft.objects.filter(job=job).exists()
    )


def request_retry(job_pk) -> bool:
    """Candidate action: queue one more attempt (no automatic retries)."""
    with transaction.atomic():
        job = ExtractionJob.objects.select_for_update().filter(pk=job_pk).first()
        if job is None or not retry_allowed(job):
            return False
        job.state = State.PENDING
        job.next_attempt_at = timezone.now()
        job.error_code = ""
        job.finished_at = None
        job.save(update_fields=["state", "next_attempt_at", "error_code", "finished_at"])
    return True


# Logging and audit (IDs, states and codes only) -------------------------------------


def _audit(job: ExtractionJob, event: str, outcome: str, *, error: str = "") -> None:
    owner = job.document.owner
    metadata = {"document_id": str(job.document_id), "job_id": job.pk, "attempt": job.attempts}
    if error:
        metadata["error_code"] = error
    record(event, outcome, actor=None, target_user=owner, metadata=metadata)


def _log(job: ExtractionJob, state: str, error: str) -> None:
    level = logging.INFO if state in (State.SUCCEEDED,) else logging.WARNING
    logger.log(
        level,
        "cv_extraction state=%s job_id=%s document_id=%s attempt=%d error_code=%s",
        state,
        job.pk,
        job.document_id,
        job.attempts,
        error or "-",
    )
