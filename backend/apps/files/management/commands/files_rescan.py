"""Re-queue a file whose scan failed (audited)."""

from __future__ import annotations

from django.core.management.base import BaseCommand, CommandError

from apps.files import scanning
from apps.files.models import StoredFile


class Command(BaseCommand):
    help = "Re-queue a scan_failed file for scanning."

    def add_arguments(self, parser):
        parser.add_argument("id")

    def handle(self, *args, **options):
        stored = StoredFile.objects.filter(pk=options["id"]).first()
        if stored is None:
            raise CommandError(f"No file {options['id']}.")
        if not scanning.rescan(stored.pk):
            raise CommandError(f"Only scan_failed files can be re-queued (state: {stored.state}).")
        self.stdout.write(f"Re-queued {stored.pk}.")
