"""Base class for audited operator commands."""

from __future__ import annotations

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.core.middleware import request_id_scope


class AuditedCommand(BaseCommand):
    """Runs ``handle_audited`` in one transaction with its own request ID.

    The actor of audit events written by these commands is ``None`` (the system):
    operators act through server access, not an application account.
    """

    def handle(self, *args, **options):
        with request_id_scope() as request_id, transaction.atomic():
            message = self.handle_audited(*args, **options)
        self.stdout.write(f"{message} (request {request_id})")

    def handle_audited(self, *args, **options) -> str:  # pragma: no cover - abstract
        raise NotImplementedError
