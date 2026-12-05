"""Review finding 2: an S3 object written before a database failure is removed, at
once or by the reconciliation sweep. Synthetic CVs only."""

from __future__ import annotations

import io
from datetime import timedelta
from unittest import mock

from django.conf import settings
from django.core.management import call_command
from django.db import DatabaseError
from django.test import override_settings
from django.utils import timezone

from apps.documents.models import CandidateDocument, CvVersion, ExtractionJob
from apps.documents.testing import synthetic_pdf, upload
from apps.documents.tests.test_versions import VersionTestCase
from apps.files import reconcile
from apps.files.models import StoredFile
from apps.files.storage import S3Storage


def later(seconds: int):
    """Run the sweep as if ``seconds`` had passed, so existing objects are old."""
    now = timezone.now() + timedelta(seconds=seconds)
    return mock.patch("apps.files.reconcile.timezone.now", return_value=now)


class FailedWriteTests(VersionTestCase):
    def test_a_database_failure_after_the_upload_write_leaves_no_object(self):
        failure = DatabaseError("synthetic failure")
        with (
            mock.patch.object(ExtractionJob.objects, "create", side_effect=failure),
            self.assertLogs("django.request", "ERROR"),
        ):
            self.assertEqual(upload(self.client_, synthetic_pdf()).status_code, 500)
        self.assertEqual(self.keys(), set())
        self.assertFalse(StoredFile.objects.exists())
        self.assertFalse(CandidateDocument.objects.exists())
        # Nothing is left half-done: the same file uploads normally afterwards.
        self.assertEqual(upload(self.client_, synthetic_pdf()).status_code, 202)
        self.assertEqual(len(self.keys()), 1)

    def test_a_failure_saving_the_file_row_removes_the_object(self):
        with (
            mock.patch.object(StoredFile, "save", side_effect=DatabaseError("synthetic")),
            self.assertLogs("django.request", "ERROR"),
        ):
            self.assertEqual(upload(self.client_, synthetic_pdf()).status_code, 500)
        self.assertEqual(self.keys(), set())

    def test_a_database_failure_after_generation_leaves_no_object(self):
        self.fill_manually()
        with (
            mock.patch.object(CvVersion.objects, "create", side_effect=DatabaseError("synthetic")),
            self.assertLogs("django.request", "ERROR"),
        ):
            self.assertEqual(self.generate("pdf").status_code, 500)
        self.assertEqual(self.keys(), set())
        self.assertFalse(StoredFile.objects.exists())
        self.assertEqual(self.generate("pdf").status_code, 201)

    def test_when_the_immediate_delete_fails_the_sweep_removes_the_object(self):
        with (
            mock.patch.object(ExtractionJob.objects, "create", side_effect=DatabaseError("x")),
            mock.patch.object(S3Storage, "delete", side_effect=RuntimeError("s3 down")),
            self.assertLogs("apps.files", "WARNING") as logs,
            self.assertLogs("django.request", "ERROR"),
        ):
            self.assertEqual(upload(self.client_, synthetic_pdf()).status_code, 500)
        self.assertIn("discard_failed", logs.output[0])
        (orphan,) = self.keys()
        self.assertTrue(orphan.startswith("quarantine/"))
        # Within the grace period the object is left alone; after it, it is deleted.
        self.assertEqual(reconcile.reconcile_orphans().kept_recent, 1)
        with later(settings.FILES_ORPHAN_GRACE_SECONDS + 60):
            result = reconcile.reconcile_orphans()
        self.assertEqual((result.deleted, result.failed), (1, 0))
        self.assertEqual(self.keys(), set())


class ReconciliationTests(VersionTestCase):
    def setUp(self):
        super().setUp()
        # Referenced objects: an uploaded CV (quarantine/) and a generated CV (clean/).
        self.assertEqual(upload(self.client_, synthetic_pdf()).status_code, 202)
        self.fill_manually()
        self.assertEqual(self.generate("pdf").status_code, 201)
        self.referenced = self.keys()
        self.assertEqual(len(self.referenced), 2)
        self.orphans = {
            "quarantine/00000000-0000-4000-8000-000000000001",
            "clean/00000000-0000-4000-8000-000000000002",
        }
        for key in self.orphans | {"clean/not-a-file-id"}:
            self.s3.put_object(Bucket=self.bucket, Key=key, Body=b"synthetic")

    def test_old_orphans_are_deleted_and_referenced_objects_kept(self):
        with later(settings.FILES_ORPHAN_GRACE_SECONDS + 60):
            result = reconcile.reconcile_orphans()
        self.assertEqual(
            (result.scanned, result.deleted, result.unrecognised, result.failed), (5, 2, 1, 0)
        )
        self.assertEqual(self.keys(), self.referenced | {"clean/not-a-file-id"})

    def test_recent_orphans_are_kept(self):
        result = reconcile.reconcile_orphans()
        self.assertEqual((result.deleted, result.kept_recent), (0, 4))
        self.assertTrue(self.orphans <= self.keys())

    @override_settings(FILES_ORPHAN_GRACE_SECONDS=0)
    def test_the_command_reports_counts_and_supports_a_dry_run(self):
        out = io.StringIO()
        with later(5):
            call_command("files_reconcile_orphans", "--dry-run", stdout=out)
        self.assertIn("would delete=2", out.getvalue())
        self.assertTrue(self.orphans <= self.keys())
        out = io.StringIO()
        with later(5):
            call_command("files_reconcile_orphans", stdout=out)
        self.assertIn("deleted=2", out.getvalue())
        self.assertNotIn("00000000", out.getvalue())  # counts only, no keys
        self.assertFalse(self.orphans & self.keys())

    def test_the_sweep_is_scheduled(self):
        entry = settings.CELERY_BEAT_SCHEDULE["reconcile-file-orphans"]
        self.assertEqual(entry["task"], "files.reconcile_orphans")
        self.assertLessEqual(entry["schedule"], 24 * 3600)
