"""Celery tasks. No arguments: the sweep reads job state from PostgreSQL."""

from __future__ import annotations

from celery import shared_task

from . import extraction


@shared_task(name="documents.dispatch_due_extractions", ignore_result=True)
def dispatch_due_extractions() -> int:
    return extraction.dispatch_due()
