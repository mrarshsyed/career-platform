"""Checkpoint 2 with real transactions (PostgreSQL row locks): duplicate
confirmations (U14) and duplicated or retried jobs (U15). Synthetic CVs only."""

from __future__ import annotations

import threading
from datetime import timedelta

from django.core.cache import cache
from django.db import connections
from django.utils import timezone

from apps.ai.providers.testing import test_provider
from apps.candidates.models import CandidateProfile, Skill
from apps.core.testing import TruncatingTestCase
from apps.documents import extraction
from apps.documents.models import CvVersion, ExtractionDraft, ExtractionJob
from apps.documents.testing import PipelineMixin, run_pipeline, synthetic_pdf, upload
from apps.files import scanning
from apps.files.models import StoredFile
from apps.tenancy.testing import make_user, signed_in

THREADS = 6


def race(target, count=THREADS):
    barrier = threading.Barrier(count)
    results = [None] * count

    def run(index):
        try:
            barrier.wait()
            results[index] = target(index)
        finally:
            connections.close_all()

    threads = [threading.Thread(target=run, args=(i,)) for i in range(count)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(60)
    return results


class ConcurrencyTestCase(PipelineMixin, TruncatingTestCase):
    def setUp(self):
        super().setUp()
        cache.clear()  # rate-limit counters must not leak between tests
        self.user = make_user("layla@example.test", candidate=True)
        self.client_ = signed_in(self.user)
        self.document_id = upload(self.client_, synthetic_pdf()).json()["id"]


class DuplicateConfirmationTests(ConcurrencyTestCase):
    def test_concurrent_confirmations_apply_exactly_once(self):  # U14
        run_pipeline()
        data = self.client_.get(f"/me/documents/{self.document_id}/draft").json()["data"]
        body = {
            "personal": {"city": "Dubai"},
            "skills": data["skills"],
            "experience": data["experience"],
        }
        clients = [signed_in(self.user) for _ in range(THREADS)]  # several devices

        def confirm(index):
            response = clients[index].post(f"/me/documents/{self.document_id}/draft/confirm", body)
            return response.status_code, response.json().get("error", {}).get("code")

        results = race(confirm)
        self.assertEqual(results.count((200, None)), 1, results)
        self.assertEqual(results.count((409, "draft_already_decided")), THREADS - 1, results)
        self.assertEqual(Skill.objects.count(), 4)
        profile = CandidateProfile.objects.get()
        self.assertEqual((profile.revision, profile.experience.count()), (2, 2))


class DuplicatedJobTests(ConcurrencyTestCase):
    def test_concurrent_workers_produce_one_attempt_and_one_draft(self):  # U15
        scanning.dispatch_due()
        test_provider.delay = 0.2  # keep the first claim busy while the others try
        results = race(lambda index: extraction.dispatch_due())
        self.assertEqual(sum(results), 1, results)
        job = ExtractionJob.objects.get()
        self.assertEqual((job.state, job.attempts), (ExtractionJob.State.SUCCEEDED, 1))
        self.assertEqual(ExtractionDraft.objects.count(), 1)
        self.assertEqual(len(test_provider.calls), 1)

    def test_a_late_worker_cannot_overwrite_the_outcome_or_the_draft(self):  # U15
        scanning.dispatch_due()
        extraction.advance_waiting()
        slow = extraction.claim()  # worker A claims, then stalls past its lease
        ExtractionJob.objects.filter(pk=slow.pk).update(
            lease_expires_at=timezone.now() - timedelta(seconds=1)
        )
        fast = extraction.claim()  # worker B re-claims the expired lease
        self.assertNotEqual(slow.claim_token, fast.claim_token)
        self.assertEqual(extraction.execute(fast), ExtractionJob.State.SUCCEEDED)
        draft = ExtractionDraft.objects.get()
        before = (draft.data, draft.state, draft.created_at)

        test_provider.script(
            '{"personal": {"full_name": "Late Worker"}, "experience": [], '
            '"education": [], "skills": [], "languages": [], "certifications": []}'
        )
        self.assertEqual(extraction.execute(slow), "claim_lost")
        draft.refresh_from_db()
        self.assertEqual((draft.data, draft.state, draft.created_at), before)
        self.assertEqual(ExtractionDraft.objects.count(), 1)
        job = ExtractionJob.objects.get()
        self.assertEqual((job.state, job.attempts), (ExtractionJob.State.SUCCEEDED, 2))

    def test_a_worker_whose_lease_was_taken_over_cannot_record_first(self):  # U15
        scanning.dispatch_due()
        extraction.advance_waiting()
        slow = extraction.claim()
        ExtractionJob.objects.filter(pk=slow.pk).update(
            lease_expires_at=timezone.now() - timedelta(seconds=1)
        )
        fast = extraction.claim()
        # The stale worker finishes before the current holder: it records nothing.
        self.assertEqual(extraction.execute(slow), "claim_lost")
        self.assertFalse(ExtractionDraft.objects.exists())
        self.assertEqual(extraction.execute(fast), ExtractionJob.State.SUCCEEDED)
        self.assertEqual(ExtractionDraft.objects.count(), 1)

    def test_retry_after_success_or_confirmation_changes_nothing(self):  # U15
        run_pipeline()
        data = self.client_.get(f"/me/documents/{self.document_id}/draft").json()["data"]
        self.client_.post(
            f"/me/documents/{self.document_id}/draft/confirm", {"skills": data["skills"][:1]}
        )
        profile = CandidateProfile.objects.get()
        retry = self.client_.post(f"/me/documents/{self.document_id}/extraction/retry")
        self.assertEqual(retry.status_code, 409)
        # Even a job forced back to pending cannot create a second draft.
        ExtractionJob.objects.update(
            state=ExtractionJob.State.PENDING, next_attempt_at=timezone.now()
        )
        run_pipeline()
        self.assertEqual(ExtractionDraft.objects.count(), 1)
        self.assertEqual(ExtractionDraft.objects.get().state, "confirmed")
        profile.refresh_from_db()
        self.assertEqual((profile.revision, Skill.objects.count()), (2, 1))


class ConcurrentGenerationTests(PipelineMixin, TruncatingTestCase):
    def test_concurrent_generation_creates_one_version(self):  # T5
        cache.clear()
        user = make_user("ada@example.test", candidate=True)
        client = signed_in(user)
        client.post("/me/profile/skills", {"name": "Excel"})
        clients = [signed_in(user) for _ in range(THREADS)]

        def generate(index):
            response = clients[index].post("/me/cv-versions", {"format": "pdf"})
            return response.status_code, response.json().get("id")

        results = race(generate)
        statuses = sorted(status for status, _ in results)
        self.assertEqual(statuses, [200] * (THREADS - 1) + [201], results)
        self.assertEqual(len({version_id for _, version_id in results}), 1)
        self.assertEqual(CvVersion.objects.count(), 1)
        self.assertEqual(StoredFile.objects.filter(purpose="candidate_generated_cv").count(), 1)
