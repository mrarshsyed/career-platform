"""Checkpoint 2 with real transactions and a real scanner: concurrent scan workers
(S9) and ClamAV detecting the EICAR test string (S13). Synthetic files only."""

from __future__ import annotations

import threading

from django.conf import settings
from django.db import connections
from django.test import override_settings

from apps.core.testing import ApiTestCase, TruncatingTestCase, require_service
from apps.files import scanning, services
from apps.files.models import StoredFile
from apps.files.scanner import ClamdScanner
from apps.files.testing import PDF, FakeClamd, S3TestMixin, eicar
from apps.tenancy.testing import make_user

FILES = 12
WORKERS = 4


class ConcurrentScanTests(S3TestMixin, TruncatingTestCase):
    def test_each_file_is_scanned_once_by_concurrent_workers(self):  # S9
        clamd = FakeClamd("clean")
        self.addCleanup(clamd.close)
        owner = make_user("cand@example.test", candidate=True)
        with clamd.settings():
            ids = [
                services.store(
                    data=PDF + str(i).encode(),
                    name=f"{i}.pdf",
                    content_type="application/pdf",
                    owner_user=owner,
                ).pk
                for i in range(FILES)
            ]
            # Autocommit: each store published an eager scan already. Re-queue them all
            # so the workers below race for the same due files.
            StoredFile.objects.update(
                state=StoredFile.State.QUARANTINED, scan_attempts=0, scanned_at=None
            )
            for pk in ids:
                key = f"clean/{pk}"
                self.s3.copy_object(
                    Bucket=self.bucket,
                    Key=f"quarantine/{pk}",
                    CopySource={"Bucket": self.bucket, "Key": key},
                )
                self.s3.delete_object(Bucket=self.bucket, Key=key)
            clamd.received.clear()

            barrier = threading.Barrier(WORKERS)
            processed = [0] * WORKERS

            def worker(index):
                try:
                    barrier.wait()
                    processed[index] = scanning.dispatch_due(limit=FILES)
                finally:
                    connections.close_all()

            threads = [threading.Thread(target=worker, args=(i,)) for i in range(WORKERS)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join(60)

        self.assertEqual(sum(processed), FILES, processed)
        self.assertEqual(len(clamd.received), FILES)  # one scan per file
        self.assertEqual(
            set(StoredFile.objects.values_list("state", "scan_attempts")),
            {(StoredFile.State.CLEAN, 1)},
        )
        self.assertEqual(self.keys(), {f"clean/{pk}" for pk in ids})


class RealClamdTests(S3TestMixin, ApiTestCase):
    def setUp(self):
        self.host = settings.CLAMAV_HOST or "127.0.0.1"
        self.port = settings.CLAMAV_PORT
        require_service("ClamAV clamd", self.host, self.port)
        super().setUp()
        self.scanner = ClamdScanner(self.host, self.port, 5, 60)
        self.owner = make_user("cand@example.test", candidate=True)

    def test_eicar_is_detected(self):  # S13
        result = self.scanner.scan(iter([eicar()]))
        self.assertFalse(result.clean)
        self.assertIn("Eicar", result.signature)

    def test_a_clean_synthetic_file_passes_in_chunks(self):  # S13
        chunks = [PDF[i : i + 7] for i in range(0, len(PDF), 7)]
        self.assertTrue(self.scanner.scan(iter(chunks)).clean)

    def test_workflow_with_real_clamd(self):  # S13: S3 quarantine to clamd to a state
        with override_settings(CLAMAV_HOST=self.host, CLAMAV_PORT=self.port):
            clean = services.store(
                data=PDF, name="a.pdf", content_type="application/pdf", owner_user=self.owner
            )
            infected = services.store(
                data=eicar(), name="b.txt", content_type="text/plain", owner_user=self.owner
            )
            self.assertEqual(scanning.dispatch_due(), 2)
        clean.refresh_from_db()
        infected.refresh_from_db()
        self.assertEqual(clean.state, StoredFile.State.CLEAN)
        self.assertEqual(infected.state, StoredFile.State.INFECTED)
        self.assertIn("Eicar", infected.detection)
        self.assertEqual(self.keys(), {f"clean/{clean.pk}"})
