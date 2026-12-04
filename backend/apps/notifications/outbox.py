"""Enqueue, claim and deliver outbox emails (docs/package-2b/EMAIL_OUTBOX.md).

Guarantees: a message is durable once the enqueuing transaction commits; it is
delivered at least once within its attempt limit; two workers never hold the same
message at once (row lock with SKIP LOCKED plus a lease); a worker that lost its
lease cannot overwrite the outcome (claim token). Logs carry the message ID, kind,
attempt, state and error class only: never the address, link, token or body.
"""

from __future__ import annotations

import logging
import random
import smtplib
import uuid
from datetime import datetime, timedelta
from email.utils import parseaddr

from django.conf import settings
from django.core import mail
from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from . import registry
from .models import EmailMessage

logger = logging.getLogger("apps.notifications")

State = EmailMessage.State


def enqueue(
    kind: str,
    user,
    *,
    context: str = "",
    token_digest: str = "",
    token_timestamp: int | None = None,
) -> EmailMessage:
    """Write the message in the caller's transaction; publish it after commit."""
    message = EmailMessage.objects.create(
        kind=kind,
        user=user,
        recipient=user.email,
        context=context[:500],
        token_digest=token_digest,
        token_timestamp=token_timestamp,
        max_attempts=settings.EMAIL_OUTBOX_MAX_ATTEMPTS,
    )
    pk = message.pk
    transaction.on_commit(lambda: publish(pk))
    return message


def publish(pk) -> None:
    """Ask a worker to deliver now. Failure is harmless: the periodic sweep delivers
    every due message, so a broker outage only delays delivery."""
    from .tasks import deliver_email

    try:
        deliver_email.apply_async(args=[str(pk)], retry=True)
    except Exception as exc:  # broker down or misconfigured
        logger.warning(
            "email_outbox publish_failed message_id=%s error_class=%s", pk, type(exc).__name__
        )


def _due(now: datetime) -> Q:
    return Q(state=State.PENDING, next_attempt_at__lte=now) | Q(
        state=State.SENDING, lease_expires_at__lte=now
    )


def claim(pk=None) -> EmailMessage | None:
    """Take one due message (a specific one if ``pk`` is given) for this worker.

    A message whose final attempt was abandoned by a dead worker (expired lease, no
    attempts left) is marked failed here instead of being attempted again."""
    while True:
        now = timezone.now()
        with transaction.atomic():
            candidates = EmailMessage.objects.select_for_update(skip_locked=True).filter(_due(now))
            if pk is not None:
                candidates = candidates.filter(pk=pk)
            message = candidates.order_by("next_attempt_at").first()
            if message is None:
                return None
            if message.attempts >= message.max_attempts:
                message.state = State.FAILED
                message.finished_at = now
                message.last_error = "lease_expired"
                message.claim_token = message.lease_expires_at = None
                message.save(
                    update_fields=[
                        "state",
                        "finished_at",
                        "last_error",
                        "claim_token",
                        "lease_expires_at",
                    ]
                )
                _log(message, State.FAILED, "lease_expired")
                continue
            return _take(message, now)


def _take(message: EmailMessage, now: datetime) -> EmailMessage:
    message.state = State.SENDING
    message.attempts += 1
    message.claim_token = uuid.uuid4()
    message.lease_expires_at = now + timedelta(seconds=settings.EMAIL_OUTBOX_LEASE_SECONDS)
    message.save(update_fields=["state", "attempts", "claim_token", "lease_expires_at"])
    return message


def deliver(message: EmailMessage) -> str:
    """Render and send a claimed message, then record the outcome. Returns the state."""
    try:
        rendered = registry.render(message)
    except registry.Skip as skip:
        return _finish(message, skip.state, error=skip.reason)
    except Exception as exc:  # e.g. a database error while re-checking the account
        return _retry_or_fail(message, exc)
    try:
        _send(message, rendered)
    except Exception as exc:
        if _is_permanent(exc):
            return _finish(message, State.FAILED, error=_describe(exc))
        return _retry_or_fail(message, exc)
    return _finish(message, State.SENT)


def dispatch_due(limit: int | None = None) -> int:
    """Deliver due messages one claim at a time (the periodic sweep). Returns how many
    were processed. Claiming one at a time keeps every lease fresh."""
    limit = limit or settings.EMAIL_OUTBOX_BATCH_SIZE
    processed = 0
    while processed < limit:
        message = claim()
        if message is None:
            break
        deliver(message)
        processed += 1
    return processed


def retry_failed(pk) -> bool:
    """Operator action: re-queue a failed message with a fresh attempt budget."""
    updated = EmailMessage.objects.filter(pk=pk, state=State.FAILED).update(
        state=State.PENDING,
        attempts=0,
        next_attempt_at=timezone.now(),
        finished_at=None,
        claim_token=None,
        lease_expires_at=None,
    )
    if updated:
        publish(pk)
    return bool(updated)


def backoff(attempts: int) -> timedelta:
    """1, 2, 4, 8, 16, 32 then 60 minutes, each plus up to 10% jitter."""
    minutes = min(2 ** max(attempts - 1, 0), 60)
    return timedelta(minutes=minutes) * (1 + random.random() * 0.1)  # noqa: S311 (jitter)


def _sender_domain() -> str:
    address = parseaddr(settings.DEFAULT_FROM_EMAIL)[1]
    return address.rpartition("@")[2] or "localhost"


def _send(message: EmailMessage, rendered: registry.Rendered) -> None:
    # The Message-ID is derived from the outbox row, so a duplicate delivery after a
    # worker crash carries the same ID and mail clients can collapse it.
    email = mail.EmailMessage(
        subject=rendered.subject,
        body=rendered.body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        to=[message.recipient],
        headers={"Message-ID": f"<{message.pk}@{_sender_domain()}>"},
    )
    email.send(fail_silently=False)


def _is_permanent(exc: Exception) -> bool:
    """Only errors about this message are permanent. Connection, authentication and
    sender problems are configuration or availability issues and are retried."""
    if isinstance(exc, smtplib.SMTPRecipientsRefused):
        codes = [code for code, _ in exc.recipients.values()]
        return bool(codes) and all(code >= 500 for code in codes)
    if isinstance(exc, smtplib.SMTPDataError):
        return exc.smtp_code >= 500
    return False


def _describe(exc: Exception) -> str:
    """Error class and SMTP code only: server messages can echo addresses."""
    name = type(exc).__name__
    if isinstance(exc, smtplib.SMTPRecipientsRefused):
        codes = sorted({code for code, _ in exc.recipients.values()})
        return f"{name} {','.join(str(c) for c in codes)}"[:120]
    if isinstance(exc, smtplib.SMTPResponseException):
        return f"{name} {exc.smtp_code}"
    return name[:120]


def _retry_or_fail(message: EmailMessage, exc: Exception) -> str:
    error = _describe(exc)
    if message.attempts >= message.max_attempts:
        return _finish(message, State.FAILED, error=error)
    now = timezone.now()
    updated = EmailMessage.objects.filter(
        pk=message.pk, claim_token=message.claim_token, state=State.SENDING
    ).update(
        state=State.PENDING,
        next_attempt_at=now + backoff(message.attempts),
        last_error=error,
        claim_token=None,
        lease_expires_at=None,
    )
    _log(message, State.PENDING if updated else "claim_lost", error, retry=True)
    return State.PENDING


def _finish(message: EmailMessage, state: str, *, error: str = "") -> str:
    now = timezone.now()
    fields = {
        "state": state,
        "finished_at": now,
        "claim_token": None,
        "lease_expires_at": None,
        "last_error": error,
    }
    if state == State.SENT:
        fields["sent_at"] = now
    updated = EmailMessage.objects.filter(
        pk=message.pk, claim_token=message.claim_token, state=State.SENDING
    ).update(**fields)
    _log(message, state if updated else "claim_lost", error)
    return state


def _log(message: EmailMessage, state: str, error: str, *, retry: bool = False) -> None:
    level = logging.WARNING if (retry or state in (State.FAILED, "claim_lost")) else logging.INFO
    logger.log(
        level,
        "email_outbox state=%s message_id=%s kind=%s attempt=%d error_class=%s",
        state,
        message.pk,
        message.kind,
        message.attempts,
        error or "-",
    )
