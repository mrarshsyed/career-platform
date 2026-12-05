"""Celery tasks (docs/package-2b/EMAIL_OUTBOX.md). Beat publishes the sweep every few
seconds; nothing in a web request publishes a task."""

from __future__ import annotations

from celery import shared_task

from . import outbox


@shared_task(name="notifications.dispatch_due_emails", ignore_result=True)
def dispatch_due_emails() -> int:
    return outbox.dispatch_due()
