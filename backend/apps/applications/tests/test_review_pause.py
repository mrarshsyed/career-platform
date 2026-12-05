"""Package 6A (docs/package-6a/ACCEPTANCE_TESTS.md): R1 to R5, C1, C2 and P1. Employer
applicant access is paused while the organization is not verified; candidates keep
reading and withdrawing their own applications."""

from __future__ import annotations

import json
import threading
from datetime import timedelta
from unittest import mock

from django.core.cache import cache
from django.db import connections
from django.utils import timezone

from apps.administration import views as admin_views
from apps.applications import employer_views, pipeline, services
from apps.applications.models import Application, ApplicationNote
from apps.audit.models import AuditEvent
from apps.core.testing import TruncatingTestCase
from apps.jobs.models import Job
from apps.jobs.tests.helpers import candidate_client, member_client, verified_org
from apps.tenancy.models import Membership, Organization
from apps.tenancy.testing import (
    add_member,
    grant_verify_employers,
    make_user,
    mfa_client,
    signed_in,
)

from .helpers import publish_job
from .test_pipeline import NOTE, PipelineTestCase, apply

PAUSED = "organization_unverified"


class ReviewPauseTests(PipelineTestCase):
    def setUp(self):
        super().setUp()
        self.verifier = mfa_client(
            grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
        )
        # Opened before revocation: the pause must apply to sessions already open.
        self.recruiter = member_client(self.org, "recruiter")

    def set_verification(self, action, org=None):
        org = org or self.org
        response = self.verifier.post(
            f"/admin/organizations/{org.id}/verification", {"action": action}
        )
        self.assertEqual(response.status_code, 200, response.content)

    def snapshot_state(self):
        stored = Application.objects.get(id=self.application.id)
        return (
            stored.status,
            stored.revision,
            ApplicationNote.objects.count(),
            AuditEvent.objects.filter(event_type__startswith="application.").count(),
        )

    def test_r1_every_route_paused_for_owner_and_admin_in_open_sessions(self):
        self.moved("in_review")
        self.owner.post(f"{self.base()}/notes", {"body": NOTE})
        before = self.snapshot_state()
        self.set_verification("revoke")
        for client_name, client in (("owner", self.owner), ("admin", self.admin)):
            for method, path, body in self.all_routes():
                with self.subTest(client=client_name, method=method, path=path):
                    body = dict(body or {})
                    if "revision" in body:
                        body["revision"] = 2
                    response = self.call(client, method, path, body)
                    error = self.assertError(response, 403, PAUSED)
                    self.assertNotIn(NOTE, json.dumps(error))
                    self.assertNotIn("Casey", json.dumps(error))
        self.assertEqual(self.snapshot_state(), before)

    def test_r1_status_change_refused_before_body_validation(self):
        self.set_verification("revoke")
        self.assertError(self.owner.post(f"{self.base()}/status", {"status": "bogus"}), 403, PAUSED)
        self.assertError(self.owner.post(f"{self.base()}/notes", {}), 403, PAUSED)

    def test_r2_scope_and_role_checks_still_come_first(self):
        self.set_verification("revoke")
        for method, path, body in self.all_routes():
            with self.subTest(path=path):
                self.assertError(
                    self.call(self.recruiter, method, path, body), 403, "permission_denied"
                )
        other = verified_org("other")
        other_job = publish_job(other)
        for method, path, body in self.all_routes(job=other_job):
            with self.subTest(path=path, scope="other organization"):
                self.assertError(self.call(self.owner, method, path, body), 404, "not_found")
        # Under another job of the same organization the pause is checked on the job
        # first, so the answer is the same 403 whether or not the application exists.
        for method, path, body in self.all_routes(job=self.other_job):
            with self.subTest(path=path, scope="other job"):
                self.assertError(self.call(self.owner, method, path, body), 403, PAUSED)

    def test_r2_jobs_area_still_works_and_reports_the_pause(self):
        self.set_verification("revoke")
        listing = self.owner.get("/organization/jobs")
        self.assertEqual(listing.status_code, 200)
        body = listing.json()
        self.assertEqual(body["organization"]["verification_status"], "unverified")
        self.assertFalse(body["permissions"]["view_applicants"])
        self.assertTrue(body["permissions"]["applicant_review_paused"])
        self.assertEqual(self.owner.get(f"/organization/jobs/{self.job.id}").status_code, 200)
        recruiter_permissions = self.recruiter.get("/organization/jobs").json()["permissions"]
        self.assertFalse(recruiter_permissions["view_applicants"])
        self.assertFalse(recruiter_permissions["applicant_review_paused"])
        # Job visibility as in 5A: the job is hidden from candidates while unverified.
        self.assertError(self.candidate_client.get(f"/jobs/{self.job.id}"), 404, "not_found")
        self.assertEqual(Job.objects.get(id=self.job.id).status, "published")

    def test_r2_other_organization_unaffected(self):
        other = verified_org("other")
        other_job = publish_job(other)
        other_owner = member_client(other, "owner")
        apply(make_user("cand2@example.test", candidate=True), other_job)
        self.set_verification("revoke")
        listing = other_owner.get(f"/organization/jobs/{other_job.id}/applications")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.json()["applications"]), 1)

    def test_r3_reverification_restores_access(self):
        self.set_verification("revoke")
        self.assertError(
            self.owner.get(f"/organization/jobs/{self.job.id}/applications"), 403, PAUSED
        )
        self.set_verification("verify")
        listing = self.owner.get(f"/organization/jobs/{self.job.id}/applications")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.json()["applications"][0]["id"], str(self.application.id))
        self.moved("in_review", self.admin)
        self.assertEqual(
            self.owner.post(f"{self.base()}/notes", {"body": "After reverification."}).status_code,
            201,
        )
        permissions = self.owner.get("/organization/jobs").json()["permissions"]
        self.assertTrue(permissions["view_applicants"])
        self.assertFalse(permissions["applicant_review_paused"])

    def test_r3_reverification_does_not_restore_removed_or_demoted_members(self):
        self.set_verification("revoke")
        admin_membership = Membership.objects.get(organization=self.org, role="admin")
        admin_membership.role = Membership.Role.RECRUITER
        admin_membership.save(update_fields=["role"])
        owner_membership = Membership.objects.get(organization=self.org, role="owner")
        owner_membership.status = Membership.Status.REMOVED
        owner_membership.save(update_fields=["status"])
        self.set_verification("verify")
        for method, path, body in self.all_routes():
            with self.subTest(path=path):
                self.assertError(
                    self.call(self.admin, method, path, body), 403, "permission_denied"
                )
                self.assertEqual(self.call(self.owner, method, path, body).status_code, 403)

    def test_r3_suspended_organization_stays_refused_after_reverification(self):
        self.set_verification("revoke")
        Organization.objects.filter(id=self.org.id).update(status=Organization.Status.SUSPENDED)
        self.set_verification("verify")
        for method, path, body in self.all_routes():
            with self.subTest(path=path):
                self.assertEqual(self.call(self.owner, method, path, body).status_code, 403)

    def test_r4_closed_or_expired_job_stays_reviewable_when_verified(self):
        Job.objects.filter(id=self.job.id).update(expires_at=timezone.now() - timedelta(minutes=1))
        self.assertEqual(self.moved("in_review")["status"], "in_review")
        Job.objects.filter(id=self.job.id).update(status="closed", closed_at=timezone.now())
        self.assertEqual(self.moved("shortlisted")["status"], "shortlisted")
        self.assertEqual(
            self.owner.post(f"{self.base()}/notes", {"body": "Closed job note."}).status_code, 201
        )
        self.assertEqual(
            self.owner.get(f"/organization/jobs/{self.job.id}/applications").status_code, 200
        )

    def test_r5_candidate_reads_and_withdraws_during_the_pause(self):
        self.moved("in_review")
        self.set_verification("revoke")
        listing = self.candidate_client.get("/me/applications")
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(listing.json()["applications"][0]["status"], "in_review")
        detail = self.candidate_client.get(f"/me/applications/{self.application.id}")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["status"], "in_review")
        withdrawn = self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw")
        self.assertEqual(withdrawn.status_code, 200, withdrawn.content)
        self.assertEqual(withdrawn.json()["status"], "withdrawn")
        self.assertError(
            self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw"),
            409,
            "invalid_transition",
        )
        # The employer still cannot see it until reverification; then it shows withdrawn.
        self.assertError(self.owner.get(self.base()), 403, PAUSED)
        self.set_verification("verify")
        self.assertEqual(self.owner.get(self.base()).json()["status"], "withdrawn")

    def test_r5_rejected_application_not_withdrawable_during_the_pause(self):
        self.moved("rejected")
        self.set_verification("revoke")
        self.assertError(
            self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw"),
            409,
            "invalid_transition",
        )
        self.assertEqual(
            self.candidate_client.get(f"/me/applications/{self.application.id}").json()["status"],
            "rejected",
        )

    def test_r5_other_candidates_cannot_read_during_the_pause(self):
        self.set_verification("revoke")
        stranger = candidate_client("stranger@example.test")
        self.assertError(stranger.get(f"/me/applications/{self.application.id}"), 404, "not_found")
        self.assertError(
            stranger.post(f"/me/applications/{self.application.id}/withdraw"), 404, "not_found"
        )

    def test_p1_revocation_audit_holds_no_applicant_content(self):
        self.owner.post(f"{self.base()}/notes", {"body": NOTE})
        self.set_verification("revoke")
        self.set_verification("verify")
        for event in AuditEvent.objects.filter(event_type__startswith="organization."):
            text = json.dumps(event.metadata)
            with self.subTest(event=event.event_type):
                self.assertNotIn(NOTE, text)
                self.assertNotIn("Casey", text)
                self.assertNotIn("cand@example.test", text)
                self.assertNotIn("application_id", text)


class RevocationConcurrencyBase(TruncatingTestCase):
    """Real transactions on separate connections: setup and thread helpers."""

    def setUp(self):
        super().setUp()
        cache.clear()  # several sign-ins per test: rate-limit counters must not leak
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.candidate = make_user("cand@example.test", candidate=True)
        self.application = apply(self.candidate, self.job)
        self.owner = make_user("owner@example.test")
        self.membership = add_member(self.owner, self.org, "owner")
        self.admin_user = grant_verify_employers(
            make_user("verifier@example.test", platform_admin=True)
        )
        self.admin = mfa_client(self.admin_user)
        self.owner_client = mfa_client(self.owner)
        ApplicationNote.objects.create(application=self.application, author=self.owner, body=NOTE)

    def run_thread(self, name, fn):
        results, errors = {}, {}

        def wrap():
            try:
                results[name] = fn()
            except Exception as exc:
                errors[name] = exc
            finally:
                connections.close_all()

        thread = threading.Thread(target=wrap)
        thread.start()
        return thread, results, errors

    def pause_in(self, module, event_type):
        inside, release = threading.Event(), threading.Event()
        real = module.record

        def slow(kind, *args, **kwargs):
            if kind == event_type:
                inside.set()
                release.wait(10)
            return real(kind, *args, **kwargs)

        patcher = mock.patch.object(module, "record", side_effect=slow)
        patcher.start()
        self.addCleanup(patcher.stop)
        return inside, release

    def fresh_membership(self):
        return Membership.objects.select_related("organization").get(id=self.membership.id)

    def employer_change(self):
        return pipeline.change_status(
            self.fresh_membership(), self.owner, self.job.id, self.application.id, "in_review", 1
        )

    def employer_note(self):
        return pipeline.add_note(
            self.fresh_membership(),
            self.owner,
            self.job.id,
            self.application.id,
            "Concurrent note.",
        )

    def revoke(self):
        return self.admin.post(
            f"/admin/organizations/{self.org.id}/verification", {"action": "revoke"}
        ).status_code


class RevocationConcurrencyTests(RevocationConcurrencyBase):
    """C1 and C2: verification changes and employer writes with real transactions."""

    def assert_waits_then_paused(self, write):
        inside, release = self.pause_in(admin_views, "organization.verification_revoked")
        revoke, revoke_results, revoke_errors = self.run_thread("revoke", self.revoke)
        self.assertTrue(inside.wait(10), (revoke_results, revoke_errors))
        writer, _, write_errors = self.run_thread("write", write)
        writer.join(1)
        self.assertTrue(writer.is_alive(), "the employer write must wait for the revocation")
        release.set()
        revoke.join(10)
        writer.join(10)
        self.assertEqual((revoke_results, revoke_errors), ({"revoke": 200}, {}))
        self.assertEqual(getattr(write_errors.get("write"), "error_code", None), PAUSED)
        stored = Application.objects.get(id=self.application.id)
        self.assertEqual((stored.status, stored.revision), ("submitted", 1))
        self.assertEqual(ApplicationNote.objects.count(), 1)  # only the setUp note
        self.assertFalse(
            AuditEvent.objects.filter(event_type__startswith="application.status").exists()
        )
        self.assertFalse(AuditEvent.objects.filter(event_type="application.note_added").exists())

    def test_c1_revocation_first_status_change_waits_then_refused(self):
        self.assert_waits_then_paused(self.employer_change)

    def test_c1_revocation_first_note_waits_then_refused(self):
        self.assert_waits_then_paused(self.employer_note)

    def test_c2_status_change_first_revocation_waits_and_change_stands(self):
        inside, release = self.pause_in(pipeline, "application.status_changed")
        writer, _, write_errors = self.run_thread("write", self.employer_change)
        self.assertTrue(inside.wait(10), write_errors)
        revoke, revoke_results, revoke_errors = self.run_thread("revoke", self.revoke)
        revoke.join(1)
        self.assertTrue(revoke.is_alive(), "the revocation must wait for the employer write")
        release.set()
        writer.join(10)
        revoke.join(10)
        self.assertEqual(write_errors, {})
        self.assertEqual((revoke_results, revoke_errors), ({"revoke": 200}, {}))
        self.assertEqual(Application.objects.get(id=self.application.id).status, "in_review")
        self.org.refresh_from_db()
        self.assertEqual(self.org.verification_status, "unverified")
        # Once revoked, the next write is paused.
        with self.assertRaises(Exception) as caught:
            pipeline.change_status(
                self.fresh_membership(),
                self.owner,
                self.job.id,
                self.application.id,
                "shortlisted",
                2,
            )
        self.assertEqual(getattr(caught.exception, "error_code", None), PAUSED)

    def test_c_withdrawal_during_revocation_is_not_blocked(self):
        """Candidate withdrawal does not touch the organization row, so a revocation in
        progress neither blocks nor refuses it."""
        inside, release = self.pause_in(admin_views, "organization.verification_revoked")
        revoke, _, revoke_errors = self.run_thread("revoke", self.revoke)
        self.assertTrue(inside.wait(10))
        try:
            withdrawn = services.withdraw(self.candidate, self.application.id)
        finally:
            release.set()
            revoke.join(10)
        self.assertEqual(withdrawn.status, "withdrawn")
        self.assertEqual(revoke_errors, {})


class CandidateSessionDuringPause(PipelineTestCase):
    """The candidate's own client signed in before revocation keeps working."""

    def test_signed_in_before_revocation(self):
        client = signed_in(self.candidate)
        verifier = mfa_client(
            grant_verify_employers(make_user("v2@example.test", platform_admin=True))
        )
        verifier.post(f"/admin/organizations/{self.org.id}/verification", {"action": "revoke"})
        self.assertEqual(client.get(f"/me/applications/{self.application.id}").status_code, 200)


class RevocationReadConcurrencyTests(RevocationConcurrencyBase):
    """Review fix 2: applicant reads check verification and build the whole response
    (rows, snapshot and notes) under the organization share lock, in both orders."""

    def list_path(self):
        return f"/organization/jobs/{self.job.id}/applications"

    def detail_path(self):
        return f"{self.list_path()}/{self.application.id}"

    def read(self, path):
        response = self.owner_client.get(path)
        return response.status_code, response.content.decode()

    def assert_revocation_first_read_refused(self, path):
        inside, release = self.pause_in(admin_views, "organization.verification_revoked")
        revoke, revoke_results, revoke_errors = self.run_thread("revoke", self.revoke)
        self.assertTrue(inside.wait(10), (revoke_results, revoke_errors))
        reader, results, errors = self.run_thread("read", lambda: self.read(path))
        reader.join(1)
        self.assertTrue(reader.is_alive(), "the read must wait for the revocation")
        release.set()
        revoke.join(10)
        reader.join(10)
        self.assertEqual((revoke_results, revoke_errors), ({"revoke": 200}, {}))
        self.assertEqual(errors, {})
        code, content = results["read"]
        self.assertEqual(code, 403)
        self.assertIn(PAUSED, content)
        for private in (NOTE, "Casey", "cand@example.test", str(self.application.id)):
            self.assertNotIn(private, content)

    def test_revocation_first_list_waits_then_refused_without_data(self):
        self.assert_revocation_first_read_refused(self.list_path())

    def test_revocation_first_detail_waits_then_refused_without_data(self):
        self.assert_revocation_first_read_refused(self.detail_path())

    def assert_read_first_completes_then_revocation(self, path, builder):
        inside, release = threading.Event(), threading.Event()
        real = getattr(employer_views, builder)

        def slow(*args, **kwargs):
            inside.set()
            release.wait(10)
            return real(*args, **kwargs)

        patcher = mock.patch.object(employer_views, builder, side_effect=slow)
        patcher.start()
        self.addCleanup(patcher.stop)
        reader, results, errors = self.run_thread("read", lambda: self.read(path))
        self.assertTrue(inside.wait(10), errors)
        revoke, revoke_results, revoke_errors = self.run_thread("revoke", self.revoke)
        revoke.join(1)
        self.assertTrue(revoke.is_alive(), "the revocation must wait for the read")
        release.set()
        reader.join(10)
        revoke.join(10)
        self.assertEqual((errors, revoke_errors), ({}, {}))
        self.assertEqual(revoke_results, {"revoke": 200})
        code, content = results["read"]
        self.assertEqual(code, 200, content)
        self.assertIn("Casey", content)
        self.org.refresh_from_db()
        self.assertEqual(self.org.verification_status, "unverified")
        # Once revoked, the next read is refused.
        self.assertEqual(self.read(path)[0], 403)
        return content

    def test_list_first_revocation_waits_for_the_response(self):
        self.assert_read_first_completes_then_revocation(self.list_path(), "summary_body")

    def test_detail_first_revocation_waits_for_snapshot_and_notes(self):
        content = self.assert_read_first_completes_then_revocation(
            self.detail_path(), "detail_body"
        )
        self.assertIn(NOTE, content)

    def test_candidate_reads_while_revocation_holds_the_lock(self):
        """Candidate routes take no organization lock: not blocked, not refused."""
        candidate = signed_in(self.candidate)
        inside, release = self.pause_in(admin_views, "organization.verification_revoked")
        revoke, _, revoke_errors = self.run_thread("revoke", self.revoke)
        self.assertTrue(inside.wait(10))
        try:
            response = candidate.get(f"/me/applications/{self.application.id}")
        finally:
            release.set()
            revoke.join(10)
        self.assertEqual(response.status_code, 200)
        self.assertNotIn(NOTE, response.content.decode())
        self.assertEqual(revoke_errors, {})
