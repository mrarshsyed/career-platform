"""List stored files by scan state. Prints IDs, purposes, attempts and error classes,
never file names or contents."""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.files.models import StoredFile


class Command(BaseCommand):
    help = "List stored files and their scan state."

    def add_arguments(self, parser):
        parser.add_argument("--state", choices=StoredFile.State.values)
        parser.add_argument("--limit", type=int, default=50)

    def handle(self, *args, **options):
        files = StoredFile.objects.order_by("-created_at")
        if options["state"]:
            files = files.filter(state=options["state"])
        for stored in files[: options["limit"]]:
            self.stdout.write(
                f"{stored.pk} {stored.purpose} {stored.state} attempts={stored.scan_attempts}/"
                f"{stored.max_scan_attempts} created={stored.created_at.isoformat()} "
                f"last_error={stored.last_error or '-'} detection={stored.detection or '-'}"
            )
