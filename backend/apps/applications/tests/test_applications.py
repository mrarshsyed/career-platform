"""A1 to A7, W1, W2, I1, I2 (docs/package-5b/ACCEPTANCE_TESTS.md)."""

from __future__ import annotations

import threading
from datetime import timedelta
from unittest import mock

from django.db import connection, connections, transaction
from django.db.utils import DatabaseError
from django.utils import timezone

from apps.applications import services
from apps.applications.models import Application
from apps.audit.models import AuditEvent
from apps.candidates import services as profiles
from apps.candidates.models import CandidateProfile
from apps.core.testing import ApiClient, ApiTestCase, TruncatingTestCase
from apps.jobs import services as job_services
from apps.jobs.models import Job
from apps.jobs.tests.helpers import member_client, verified_org
from apps.tenancy.models import Membership, Organization
from apps.tenancy.testing import (
    add_member,
    grant_verify_employers,
    make_user,
    mfa_client,
    signed_in,
)

from .helpers import fill_profile, publish_job

SNAPSHOT_KEYS = {
    "version",
    "contact",
    "headline",
    "summary",
    "experience",
    "education",
    "skills",
    "languages",
    "certifications",
    "cover_note",
}


class ApplicationTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.user = make_user("cand@example.test", candidate=True)
        self.profile = fill_profile(self.user)
        self.client_ = signed_in(self.user)

    def preview(self, job=None, client=None):
        response = (client or self.client_).get(f"/jobs/{(job or self.job).id}/application-preview")
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def submit(self, job=None, client=None, revision=None, job_revision=None, **extra):
        job = job or self.job
        client = client or self.client_
        if revision is None:
            revision = self.preview(job, client)["profile_revision"]
        return client.post(
            f"/jobs/{job.id}/applications",
            {
                "profile_revision": revision,
                "job_revision": job_revision or Job.objects.get(id=job.id).revision,
                "confirm": True,
                **extra,
            },
        )

    def applied(self, **extra) -> dict:
        response = self.submit(**extra)
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()


class SubmitTests(ApplicationTestCase):
    def test_a1_preview_is_exactly_what_is_stored(self):
        preview = self.preview()
        self.assertEqual(set(preview["shared"]), SNAPSHOT_KEYS)
        self.assertEqual(preview["shared"]["contact"]["email"], "cand@example.test")
        self.assertEqual(preview["shared"]["skills"], [{"name": "SQL", "proficiency": "advanced"}])
        self.assertEqual(preview["existing_application"], None)
        self.assertEqual(preview["missing"], ["education", "languages", "certifications"])
        text = str(preview["shared"])
        for private in (
            "12000",
            "actively_looking",
            "grow_current",
            "Lead Analyst",
            "hybrid",
            "source",
            "revision",
        ):
            self.assertNotIn(private, text)
        body = self.applied(cover_note="  Synthetic note.  ")
        stored = Application.objects.get(id=body["id"])
        self.assertEqual(stored.snapshot, {**preview["shared"], "cover_note": "Synthetic note."})
        self.assertEqual(body["shared"], stored.snapshot)
        self.assertEqual(stored.profile_revision, preview["profile_revision"])
        self.assertEqual(body["job"]["title"], "Synthetic Data Analyst")
        self.assertNotIn("REQ-PRIVATE-5B", str(body))

    def test_a2_submit_and_audit_without_profile_values(self):
        body = self.applied()
        self.assertEqual(body["status"], "submitted")
        self.assertTrue(body["job_available"])
        event = AuditEvent.objects.get(event_type="application.submitted")
        self.assertEqual(event.actor, self.user)
        self.assertEqual(event.organization, self.org)
        self.assertEqual(
            set(event.metadata), {"application_id", "job_id", "profile_revision", "status"}
        )
        for value in ("Casey", "SQL", "Dubai", "Data analyst", "+971"):
            self.assertNotIn(value, str(event.metadata))
        job = self.client_.get(f"/jobs/{self.job.id}").json()
        self.assertEqual(job["application"], {"id": body["id"], "status": "submitted"})

    def test_a3_jobs_that_are_not_visible_refuse(self):
        revision = self.preview()["profile_revision"]
        cases = {
            "closed": {"status": "closed", "closed_at": timezone.now()},
            "draft": {"status": "draft", "published_at": None},
            "expired": {"expires_at": timezone.now()},
        }
        for name, change in cases.items():
            with self.subTest(name):
                job = publish_job(self.org, title=name)
                Job.objects.filter(id=job.id).update(**change)
                self.assertError(self.submit(job, revision=revision), 404, "not_found")
                self.assertError(
                    self.client_.get(f"/jobs/{job.id}/application-preview"), 404, "not_found"
                )
        revoked = verified_org("revoked")
        job = publish_job(revoked)
        Organization.objects.filter(id=revoked.id).update(
            verification_status="unverified", verified_at=None, verified_by=None
        )
        self.assertError(self.submit(job, revision=revision), 404, "not_found")
        suspended = verified_org("suspended")
        job = publish_job(suspended)
        Organization.objects.filter(id=suspended.id).update(status="suspended")
        self.assertError(self.submit(job, revision=revision), 404, "not_found")
        self.assertFalse(Application.objects.exists())
        self.assertFalse(AuditEvent.objects.filter(event_type="application.submitted").exists())

    def test_a3_expiry_boundary_at_submission(self):
        revision = self.preview()["profile_revision"]
        expires = self.job.expires_at
        with mock.patch.object(services, "_now", return_value=expires):
            self.assertError(self.submit(revision=revision), 404, "not_found")
        with mock.patch.object(services, "_now", return_value=expires - timedelta(seconds=1)):
            r = self.submit(revision=revision)
            self.assertEqual(r.status_code, 201, r.content)
        self.assertEqual(Application.objects.get().submitted_at, expires - timedelta(seconds=1))

    def test_a4_second_submit_refused(self):
        first = self.applied()
        body = self.assertError(self.submit(), 409, "already_applied")
        self.assertEqual(body["error"]["fields"], {"application_id": first["id"]})
        self.assertEqual(Application.objects.count(), 1)
        self.assertEqual(self.preview()["existing_application"]["id"], first["id"])

    def test_a5_snapshot_unchanged_after_profile_edit(self):
        body = self.applied()
        profile = profiles.get_profile(self.user)
        response = self.client_.patch(
            "/me/profile", {"revision": profile.revision, "headline": "Changed headline"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.client_.post("/me/profile/skills", {"name": "Python", "proficiency": "expert"})
        stored = self.client_.get(f"/me/applications/{body['id']}").json()
        self.assertEqual(stored["shared"], body["shared"])
        self.assertEqual(stored["shared"]["headline"], "Data analyst")
        self.assertEqual(len(stored["shared"]["skills"]), 1)
        self.assertEqual(self.preview()["existing_application"]["id"], body["id"])

    def test_a5_database_rejects_snapshot_changes(self):
        body = self.applied()
        for change in (
            {"snapshot": {"tampered": True}},
            {"job_snapshot": {}},
            {"profile_revision": 99},
            {"submitted_at": timezone.now()},
        ):
            with (
                self.subTest(change=list(change)),
                self.assertRaises(DatabaseError),
                transaction.atomic(),
            ):
                Application.objects.filter(id=body["id"]).update(**change)
        application = Application.objects.get(id=body["id"])
        application.snapshot = {"tampered": True}
        with self.assertRaises(RuntimeError):
            application.save()

    def test_a5_database_rejects_reverting_withdrawal(self):
        body = self.applied()
        self.client_.post(f"/me/applications/{body['id']}/withdraw")
        with self.assertRaises(DatabaseError), transaction.atomic():
            Application.objects.filter(id=body["id"]).update(status="submitted", withdrawn_at=None)

    def test_a6_stale_revision_and_confirmation(self):
        revision = self.preview()["profile_revision"]
        self.client_.patch("/me/profile", {"revision": revision, "headline": "New"})
        self.assertError(self.submit(revision=revision), 409, "stale_revision")
        response = self.client_.post(
            f"/jobs/{self.job.id}/applications",
            {"profile_revision": revision + 1, "job_revision": 1, "confirm": False},
        )
        self.assertError(response, 400, "invalid_request")
        response = self.client_.post(
            f"/jobs/{self.job.id}/applications",
            {"profile_revision": revision + 1, "job_revision": 1},
        )
        self.assertError(response, 400, "invalid_request")
        self.assertError(
            self.submit(revision=revision + 1, cover_note="x" * 2001), 400, "invalid_request"
        )
        self.assertError(
            self.client_.post(
                f"/jobs/{self.job.id}/applications",
                {
                    "profile_revision": revision + 1,
                    "job_revision": 1,
                    "confirm": True,
                    "snapshot": {},
                },
            ),
            400,
            "invalid_request",
        )
        self.assertFalse(Application.objects.exists())

    def test_job_changed_after_review_is_refused(self):
        """Review fix 1: the confirmation is bound to the job revision shown."""
        preview = self.preview()
        self.assertEqual(preview["job_revision"], 1)
        owner = member_client(self.org, "owner")
        response = owner.patch(
            f"/organization/jobs/{self.job.id}",
            {"revision": preview["job_revision"], "title": "Synthetic Data Analyst II"},
        )
        self.assertEqual(response.status_code, 200, response.content)
        body = self.assertError(
            self.submit(revision=preview["profile_revision"], job_revision=preview["job_revision"]),
            409,
            "job_changed",
        )
        self.assertNotIn("Synthetic", str(body["error"].get("fields", {})))
        self.assertFalse(Application.objects.exists())
        self.assertFalse(AuditEvent.objects.filter(event_type="application.submitted").exists())
        # The refreshed review shows the edited job, and confirming it succeeds.
        refreshed = self.preview()
        self.assertEqual(refreshed["job_revision"], 2)
        self.assertEqual(refreshed["job"]["title"], "Synthetic Data Analyst II")
        response = self.submit(
            revision=refreshed["profile_revision"], job_revision=refreshed["job_revision"]
        )
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["job"]["title"], "Synthetic Data Analyst II")

    def test_job_revision_required(self):
        revision = self.preview()["profile_revision"]
        response = self.client_.post(
            f"/jobs/{self.job.id}/applications", {"profile_revision": revision, "confirm": True}
        )
        body = self.assertError(response, 400, "invalid_request")
        self.assertIn("job_revision", body["error"]["fields"])
        self.assertFalse(Application.objects.exists())

    def test_full_name_required(self):
        profile = profiles.get_profile(self.user)
        profile.full_name = ""
        profile.save()
        self.assertError(self.submit(), 400, "profile_incomplete")


class WithdrawTests(ApplicationTestCase):
    def test_w1_withdraw_once_and_no_reapply(self):
        body = self.applied()
        response = self.client_.post(f"/me/applications/{body['id']}/withdraw")
        self.assertEqual(response.status_code, 200, response.content)
        withdrawn = response.json()
        self.assertEqual(withdrawn["status"], "withdrawn")
        self.assertIsNotNone(withdrawn["withdrawn_at"])
        self.assertEqual(withdrawn["shared"], body["shared"])
        event = AuditEvent.objects.get(event_type="application.withdrawn")
        self.assertEqual(event.metadata["application_id"], body["id"])
        self.assertEqual(event.organization, self.org)
        self.assertError(
            self.client_.post(f"/me/applications/{body['id']}/withdraw"), 409, "invalid_transition"
        )
        self.assertError(self.submit(), 409, "already_applied")

    def test_w2_withdraw_after_job_closed(self):
        body = self.applied()
        Job.objects.filter(id=self.job.id).update(status="closed", closed_at=timezone.now())
        listed = self.client_.get("/me/applications").json()["applications"][0]
        self.assertFalse(listed["job_available"])
        self.assertEqual(listed["job"]["title"], "Synthetic Data Analyst")
        response = self.client_.post(f"/me/applications/{body['id']}/withdraw")
        self.assertEqual(response.json()["status"], "withdrawn")


class IsolationTests(ApplicationTestCase):
    def test_i1_candidates_see_only_their_own(self):
        mine = self.applied()
        other_user = make_user("other@example.test", candidate=True)
        fill_profile(other_user, full_name="Other Person")
        other = signed_in(other_user)
        theirs = self.submit(client=other).json()
        self.assertError(other.get(f"/me/applications/{mine['id']}"), 404, "not_found")
        self.assertError(other.post(f"/me/applications/{mine['id']}/withdraw"), 404, "not_found")
        self.assertEqual(Application.objects.get(id=mine["id"]).status, "submitted")
        self.assertEqual(
            [a["id"] for a in self.client_.get("/me/applications").json()["applications"]],
            [mine["id"]],
        )
        self.assertEqual(
            [a["id"] for a in other.get("/me/applications").json()["applications"]],
            [theirs["id"]],
        )
        self.assertNotIn(
            "Other Person", str(self.client_.get(f"/me/applications/{mine['id']}").json())
        )

    def test_i2_non_candidates_refused(self):
        body = self.applied()
        owner = member_client(self.org, "owner")
        admin = mfa_client(make_user("admin@example.test", platform_admin=True))
        routes = [
            ("get", f"/jobs/{self.job.id}/application-preview"),
            ("post", f"/jobs/{self.job.id}/applications"),
            ("get", "/me/applications"),
            ("get", f"/me/applications/{body['id']}"),
            ("post", f"/me/applications/{body['id']}/withdraw"),
        ]
        for method, path in routes:
            with self.subTest(path=path):
                self.assertError(getattr(owner, method)(path), 403, "not_candidate")
                self.assertError(getattr(admin, method)(path), 403, "not_candidate")
                self.assertError(getattr(ApiClient(), method)(path), 401, "not_authenticated")
        self.assertEqual(Application.objects.get().status, "submitted")


class ConcurrencyTests(TruncatingTestCase):
    """A4 and A7 with real transactions on separate connections."""

    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.user = make_user("cand@example.test", candidate=True)
        self.revision = fill_profile(self.user).revision
        owner = make_user("owner@example.test")
        self.membership = add_member(owner, self.org, "owner")
        self.owner = owner

    def run_threads(self, *targets):
        results, errors = {}, {}

        def wrap(name, fn):
            try:
                results[name] = fn()
            except Exception as exc:
                errors[name] = exc
            finally:
                connections.close_all()

        threads = [threading.Thread(target=wrap, args=t) for t in targets]
        for t in threads:
            t.start()
        return threads, results, errors

    def test_a4_simultaneous_submissions_create_one_row(self):
        barrier = threading.Barrier(4)

        def attempt():
            barrier.wait()
            return services.submit(self.user, self.job.id, self.revision, 1, "")

        threads, results, errors = self.run_threads(*[(n, attempt) for n in range(4)])
        for t in threads:
            t.join(10)
        self.assertEqual(len(results), 1, errors)
        self.assertEqual(len(errors), 3)
        for exc in errors.values():
            self.assertEqual(getattr(exc, "error_code", None), "already_applied", exc)
        self.assertEqual(Application.objects.count(), 1)
        self.assertEqual(AuditEvent.objects.filter(event_type="application.submitted").count(), 1)

    def paused_submission(self):
        """Starts a submission that pauses inside its transaction, after its locks."""
        inside, release = threading.Event(), threading.Event()
        real_build = services.snapshot.build

        def slow_build(*args, **kwargs):
            inside.set()
            release.wait(10)
            return real_build(*args, **kwargs)

        patcher = mock.patch.object(services.snapshot, "build", side_effect=slow_build)
        patcher.start()
        self.addCleanup(patcher.stop)
        threads, results, errors = self.run_threads(
            ("submit", lambda: services.submit(self.user, self.job.id, self.revision, 1, ""))
        )
        self.assertTrue(inside.wait(10))
        return threads[0], release, results, errors

    def test_a7_close_waits_for_an_in_flight_submission(self):
        submit_thread, release, _results, errors = self.paused_submission()
        membership = Membership.objects.get(id=self.membership.id)
        close_threads, _close_results, close_errors = self.run_threads(
            ("close", lambda: job_services.close(membership, self.owner, self.job.id, 1))
        )
        close_threads[0].join(1)
        self.assertTrue(close_threads[0].is_alive(), "close must wait for the submission")
        release.set()
        submit_thread.join(10)
        close_threads[0].join(10)
        self.assertEqual(errors, {})
        self.assertEqual(close_errors, {})
        self.assertEqual(Application.objects.get().status, "submitted")
        self.assertEqual(Job.objects.get(id=self.job.id).status, "closed")
        # After the close committed, a new submission is refused.
        later = make_user("later@example.test", candidate=True)
        revision = fill_profile(later).revision
        with self.assertRaises(Exception) as caught:
            services.submit(later, self.job.id, revision, 1, "")
        self.assertEqual(type(caught.exception).__name__, "Http404")

    def test_a7_revocation_waits_for_an_in_flight_submission(self):
        submit_thread, release, _results, errors = self.paused_submission()
        admin = grant_verify_employers(make_user("admin@example.test", platform_admin=True))
        client = mfa_client(admin)
        revoke_threads, revoke_results, revoke_errors = self.run_threads(
            (
                "revoke",
                lambda: (
                    client.post(
                        f"/admin/organizations/{self.org.id}/verification", {"action": "revoke"}
                    ).status_code
                ),
            )
        )
        revoke_threads[0].join(1)
        self.assertTrue(revoke_threads[0].is_alive(), "revocation must wait for the submission")
        release.set()
        submit_thread.join(10)
        revoke_threads[0].join(10)
        self.assertEqual(errors, {})
        self.assertEqual(revoke_results, {"revoke": 200}, revoke_errors)
        self.assertEqual(Application.objects.get().status, "submitted")
        self.assertFalse(Job.objects.visible().filter(id=self.job.id).exists())

    def test_expiry_is_evaluated_after_waiting_for_the_profile_lock(self):
        """Review fix 2: a submission that waits for the profile lock past the closing
        date is refused, and nothing is stored."""
        expires = Job.objects.get(id=self.job.id).expires_at
        clock = [expires - timedelta(seconds=1)]
        patcher = mock.patch.object(services, "_now", side_effect=lambda: clock[0])
        patcher.start()
        self.addCleanup(patcher.stop)
        profile_id = profiles.get_profile(self.user).pk
        holding, release = threading.Event(), threading.Event()

        def hold_profile():
            with transaction.atomic():
                CandidateProfile.objects.select_for_update().get(pk=profile_id)
                holding.set()
                release.wait(10)

        holders, _held, hold_errors = self.run_threads(("hold", hold_profile))
        self.assertTrue(holding.wait(10))
        submitters, results, errors = self.run_threads(
            ("submit", lambda: services.submit(self.user, self.job.id, self.revision, 1, ""))
        )
        submitters[0].join(1)
        self.assertTrue(submitters[0].is_alive(), "the submission must wait for the profile")
        clock[0] = expires  # the closing date passes while it waits
        release.set()
        holders[0].join(10)
        submitters[0].join(10)
        self.assertEqual(hold_errors, {})
        self.assertEqual(results, {})
        self.assertEqual(type(errors["submit"]).__name__, "Http404")
        self.assertFalse(Application.objects.exists())
        self.assertFalse(AuditEvent.objects.filter(event_type="application.submitted").exists())

    def test_submitted_at_is_the_instant_checked_after_the_locks(self):
        instant = Job.objects.get(id=self.job.id).expires_at - timedelta(microseconds=1)
        with mock.patch.object(services, "_now", return_value=instant):
            application = services.submit(self.user, self.job.id, self.revision, 1, "")
        self.assertEqual(application.submitted_at, instant)

    def test_a7_submission_after_committed_close_is_refused(self):
        with connection.cursor():
            pass
        Job.objects.filter(id=self.job.id).update(status="closed", closed_at=timezone.now())
        with self.assertRaises(Exception) as caught:
            services.submit(self.user, self.job.id, self.revision, 1, "")
        self.assertEqual(type(caught.exception).__name__, "Http404")
        self.assertFalse(Application.objects.exists())
