"""Celery tasks. Arguments are row IDs only."""

from __future__ import annotations

from celery import shared_task

from . import scanning


@shared_task(name="files.scan_file", ignore_result=True)
def scan_file(file_id: str) -> None:
    stored = scanning.claim(pk=file_id)
    if stored is not None:
        scanning.scan(stored)


@shared_task(name="files.dispatch_due_scans", ignore_result=True)
def dispatch_due_scans() -> int:
    return scanning.dispatch_due()


@shared_task(name="files.reconcile_orphans", ignore_result=True)
def reconcile_orphans() -> int:
    from .reconcile import reconcile_orphans as run

    return run().deleted
