"""Delete S3 objects that have no stored-file row (review finding 2). Prints counts
only. ``--dry-run`` counts what would be deleted."""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.files.reconcile import reconcile_orphans


class Command(BaseCommand):
    help = "Delete storage objects older than the grace period that have no stored-file row."

    def add_arguments(self, parser):
        parser.add_argument("--dry-run", action="store_true")

    def handle(self, *args, **options):
        result = reconcile_orphans(dry_run=options["dry_run"])
        verb = "would delete" if options["dry_run"] else "deleted"
        self.stdout.write(
            f"scanned={result.scanned} {verb}={result.deleted} kept_recent={result.kept_recent} "
            f"unrecognised={result.unrecognised} failed={result.failed}"
        )
