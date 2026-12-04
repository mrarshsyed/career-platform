"""Celery tasks. Arguments are row IDs only (docs/package-2b/EMAIL_OUTBOX.md)."""

from __future__ import annotations

from celery import shared_task

from . import outbox


@shared_task(name="notifications.deliver_email", ignore_result=True)
def deliver_email(message_id: str) -> None:
    message = outbox.claim(pk=message_id)
    if message is not None:
        outbox.deliver(message)


@shared_task(name="notifications.dispatch_due_emails", ignore_result=True)
def dispatch_due_emails() -> int:
    return outbox.dispatch_due()
