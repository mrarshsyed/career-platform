"""U17: an uploaded synthetic CV is scanned by real clamd and extracted by a real
Celery worker, with beat publishing the sweeps over Redis. The upload request itself
publishes nothing. Runs when clamd and Redis are reachable; CI requires both
(REQUIRE_TEST_SERVICES=1)."""

from __future__ import annotations

import os
import tempfile
import time
from contextlib import contextmanager
from urllib.parse import urlsplit

from django.conf import settings
from django.core.cache import cache
from django.test import override_settings

from apps.ai.models import GatewayControl
from apps.ai.providers.testing import test_provider
from apps.ai.testing import set_budget
from apps.core.testing import TruncatingTestCase, require_service
from apps.documents.models import ExtractionDraft, ExtractionJob
from apps.documents.synthetic import docx_bytes
from apps.documents.testing import DOCX_TYPE, synthetic_pdf, upload
from apps.files.models import StoredFile
from apps.files.testing import S3TestMixin, eicar
from apps.notifications.testing import celery_broker
from apps.tenancy.testing import make_user, signed_in


class RealPipelineTests(S3TestMixin, TruncatingTestCase):
    def setUp(self):
        super().setUp()
        cache.clear()
        self.clamd_host = settings.CLAMAV_HOST or "127.0.0.1"
        require_service("clamd", self.clamd_host, settings.CLAMAV_PORT)
        broker = urlsplit(settings.CELERY_BROKER_URL)
        require_service("Redis", broker.hostname or "127.0.0.1", broker.port or 6379)
        services = override_settings(
            CLAMAV_HOST=self.clamd_host, AI_PROVIDER="test", AI_GATEWAY_ENABLED=True
        )
        services.enable()
        self.addCleanup(services.disable)
        GatewayControl.objects.update_or_create(pk=1, defaults={"enabled": True})
        set_budget("platform", 10_000_000)
        test_provider.reset()
        self.addCleanup(test_provider.reset)

    @contextmanager
    def workers(self):
        from celery.beat import EmbeddedService
        from celery.contrib.testing.worker import start_worker

        with (
            tempfile.TemporaryDirectory() as directory,
            celery_broker() as app,
            start_worker(app, pool="solo", perform_ping_check=False, loglevel="WARNING"),
        ):
            beat = EmbeddedService(
                app, thread=True, schedule_filename=os.path.join(directory, "beat-schedule")
            )
            beat.start()
            try:
                yield
            finally:
                beat.stop()
                beat.join(10)

    def wait(self, condition, seconds=60):
        deadline = time.monotonic() + seconds
        while time.monotonic() < deadline:
            if condition():
                return True
            time.sleep(0.5)
        return False

    def test_real_clamd_and_worker_extract_a_clean_cv_and_block_an_infected_one(self):
        user = make_user("layla@example.test", candidate=True)
        client = signed_in(user)
        with celery_broker("redis://127.0.0.1:1/0"):  # the request must not need Redis
            clean = upload(client, synthetic_pdf())
            # A DOCX-shaped archive carrying the EICAR test file: clamd scans archives.
            infected = upload(
                client,
                docx_bytes(["Synthetic"], extra={"eicar.com": eicar()}),
                name="x.docx",
                content_type=DOCX_TYPE,
            )
        self.assertEqual((clean.status_code, infected.status_code), (202, 202))
        clean_id, infected_id = clean.json()["id"], infected.json()["id"]

        with self.workers():
            finished = self.wait(
                lambda: (
                    ExtractionJob.objects.filter(
                        state__in=[ExtractionJob.State.SUCCEEDED, ExtractionJob.State.BLOCKED]
                    ).count()
                    == 2
                )
            )
        self.assertTrue(finished, list(ExtractionJob.objects.values("state", "error_code")))
        job = ExtractionJob.objects.get(document_id=clean_id)
        self.assertEqual((job.state, job.attempts), (ExtractionJob.State.SUCCEEDED, 1))
        draft = ExtractionDraft.objects.get(job=job)
        self.assertEqual(draft.data["personal"]["full_name"], "Layla Example")
        blocked = ExtractionJob.objects.get(document_id=infected_id)
        self.assertEqual((blocked.state, blocked.attempts), (ExtractionJob.State.BLOCKED, 0))
        stored = StoredFile.objects.get(cv_document__pk=infected_id)
        self.assertEqual(stored.state, StoredFile.State.INFECTED)
        self.assertIn("Eicar", stored.detection)
        self.assertEqual(len(test_provider.calls), 1)  # only the clean CV reached the AI
