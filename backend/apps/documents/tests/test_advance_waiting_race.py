"""Regression test (PostgreSQL, real transactions): ``advance_waiting()`` must not reset
a job that another worker claimed while the update was waiting for the row lock.

The race: ``advance_waiting()`` reads the job as ``waiting_for_scan`` and its UPDATE
blocks on the job row, held by another worker that moves the job on and claims it
(``running``, attempt 1). When that worker commits, PostgreSQL re-checks the UPDATE's
WHERE clause against the new row version, but only the conditions on the updated row
itself; a condition inside an ``id IN (SELECT …)`` subquery is not re-evaluated. If
``waiting_for_scan`` is checked only in the subquery, the claimed job is reset to
``pending`` and claimed a second time (seen in CI as ``claim_lost`` and two attempts).
Synthetic CVs only."""

from __future__ import annotations

import threading
import time
import uuid
from datetime import timedelta

from django.db import connection, connections, transaction
from django.utils import timezone

from apps.documents import extraction
from apps.documents.models import ExtractionJob
from apps.files import scanning

from .test_concurrency import ConcurrencyTestCase

State = ExtractionJob.State


def _advance_update_waiting_on_a_lock() -> bool:
    """True while another backend's UPDATE of the job table waits for a row lock."""
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT count(*) FROM pg_stat_activity"
            " WHERE wait_event_type = 'Lock' AND pid <> pg_backend_pid()"
            " AND query LIKE 'UPDATE \"documents_extractionjob\"%%'"
        )
        return cursor.fetchone()[0] > 0


class AdvanceWaitingRaceTests(ConcurrencyTestCase):
    def test_a_job_claimed_while_advance_waits_is_not_reset_to_pending(self):
        scanning.dispatch_due()  # the file is clean; the job is still waiting
        job = ExtractionJob.objects.get()
        self.assertEqual(job.state, State.WAITING_FOR_SCAN)
        token = uuid.uuid4()
        locked, release = threading.Event(), threading.Event()
        errors, released = [], []

        def other_worker():
            """Holds the row lock, then commits the job as advanced and claimed."""
            try:
                with transaction.atomic():
                    row = ExtractionJob.objects.select_for_update().get(pk=job.pk)
                    locked.set()
                    release.wait(15)
                    now = timezone.now()
                    row.state = State.RUNNING
                    row.attempts = 1
                    row.claim_token = token
                    row.next_attempt_at = now
                    row.lease_expires_at = now + timedelta(minutes=5)
                    row.save()
            except Exception as exc:
                errors.append(exc)
            finally:
                connections.close_all()

        def advancer():
            try:
                released.append(extraction.advance_waiting())
            except Exception as exc:
                errors.append(exc)
            finally:
                connections.close_all()

        holder = threading.Thread(target=other_worker)
        holder.start()
        self.assertTrue(locked.wait(10), errors)
        advance = threading.Thread(target=advancer)
        advance.start()
        # Wait until advance_waiting's UPDATE has started and is blocked on the row.
        deadline = time.monotonic() + 10
        while not _advance_update_waiting_on_a_lock():
            self.assertTrue(advance.is_alive(), "advance_waiting finished without waiting")
            self.assertLess(time.monotonic(), deadline, "advance_waiting never blocked")
            time.sleep(0.02)
        release.set()
        holder.join(15)
        advance.join(15)
        self.assertFalse(holder.is_alive() or advance.is_alive())
        self.assertEqual(errors, [])

        job.refresh_from_db()
        self.assertEqual(
            (job.state, job.attempts, job.claim_token),
            (State.RUNNING, 1, token),
            "advance_waiting reset a job another worker had already claimed",
        )
        self.assertEqual(released, [0])
        # The claimed job is not claimable again while its lease runs.
        self.assertIsNone(extraction.claim())

    def test_waiting_jobs_with_a_clean_file_are_still_released(self):
        scanning.dispatch_due()
        self.assertEqual(extraction.advance_waiting(), 1)
        self.assertEqual(ExtractionJob.objects.get().state, State.PENDING)
        self.assertEqual(extraction.advance_waiting(), 0)
