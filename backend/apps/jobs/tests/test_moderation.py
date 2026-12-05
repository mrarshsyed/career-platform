"""Package 6D acceptance tests (docs/package-6d/ACCEPTANCE_TESTS.md)."""

from __future__ import annotations

import threading
import uuid
from datetime import timedelta
from io import StringIO
from unittest import mock

from django.core.management import call_command
from django.db import IntegrityError, connection, connections, transaction
from django.db.migrations.executor import MigrationExecutor
from django.utils import timezone

from apps.applications import services as applications
from apps.applications.models import Application
from apps.applications.tests.helpers import fill_profile, publish_job
from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase, TruncatingTestCase
from apps.identity.models import PlatformPermissionGrant
from apps.jobs import moderation
from apps.jobs.models import Job, JobModerationHold
from apps.tenancy.models import Organization
from apps.tenancy.testing import (
    add_member,
    grant_manage_ai,
    grant_manage_catalogue,
    grant_moderate_jobs,
    grant_verify_employers,
    make_user,
    mfa_client,
    signed_in,
)

from .helpers import member_client, verified_org

MODERATE = PlatformPermissionGrant.Permission.MODERATE_JOBS
REASON = "Synthetic moderation reason: misleading salary claim"


def run(command, *args) -> str:
    out = StringIO()
    call_command(command, *args, stdout=out)
    return out.getvalue()


def routes(job_id):
    return [
        ("get", "/admin/jobs", None),
        ("get", f"/admin/jobs/{job_id}", None),
        ("post", f"/admin/jobs/{job_id}/hold", {"reason": REASON}),
        ("post", f"/admin/jobs/{job_id}/lift", {"hold_id": str(uuid.uuid4())}),
    ]


def call(client, method, path, body):
    return getattr(client, method)(path, body) if body is not None else client.get(path)


class ModerationTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.moderator = grant_moderate_jobs(make_user("mod@example.test", platform_admin=True))
        self.admin = mfa_client(self.moderator)
        self.candidate_user = make_user("cand@example.test", candidate=True)
        self.candidate = signed_in(self.candidate_user)

    def hold(self, job=None, reason=REASON, client=None):
        return (client or self.admin).post(
            f"/admin/jobs/{(job or self.job).id}/hold", {"reason": reason}
        )

    def lift(self, job=None, client=None, hold_id=None):
        """Lift the hold the moderator reviewed: by default the current active hold."""
        job = job or self.job
        if hold_id is None:
            active = JobModerationHold.active.filter(job_id=job.id).first()
            hold_id = active.id if active else uuid.uuid4()
        return (client or self.admin).post(f"/admin/jobs/{job.id}/lift", {"hold_id": str(hold_id)})

    def ok(self, response) -> dict:
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def listed(self) -> list[str]:
        return [j["id"] for j in self.ok(self.candidate.get("/jobs"))["jobs"]]

    def events(self, event_type):
        return AuditEvent.objects.filter(event_type=event_type)


# --- M: access ------------------------------------------------------------------------


class AccessTests(ModerationTestCase):
    def test_m1_unauthorized_callers_refused_on_every_route(self):
        owner = member_client(self.org, "owner")
        callers = {
            "candidate": (self.candidate, 403),
            "employer owner": (owner, 403),
            "admin without grant": (
                mfa_client(make_user("plain@example.test", platform_admin=True)),
                403,
            ),
            "verify_employers": (
                mfa_client(
                    grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
                ),
                403,
            ),
            "manage_catalogue": (
                mfa_client(
                    grant_manage_catalogue(make_user("curator@example.test", platform_admin=True))
                ),
                403,
            ),
            "manage_ai": (
                mfa_client(grant_manage_ai(make_user("ai@example.test", platform_admin=True))),
                403,
            ),
        }
        for method, path, body in routes(self.job.id):
            with self.subTest(path=path, caller="anonymous"):
                self.assertError(call(ApiClient(), method, path, body), 401, "not_authenticated")
            for name, (client, code) in callers.items():
                with self.subTest(path=path, caller=name):
                    self.assertError(call(client, method, path, body), code, "permission_denied")
        self.assertFalse(JobModerationHold.objects.exists())
        # Only writes by platform admins without the grant are audited (DEC-6D-2): four
        # such admins, two write routes each.
        denied = self.events("job.moderation_denied")
        self.assertEqual(denied.count(), 8)
        for event in denied:
            self.assertEqual(event.metadata, {"reason": "permission", "job_id": str(self.job.id)})
            self.assertEqual(event.organization, self.org)
            self.assertEqual(event.outcome, "denied")

    def test_m2_missing_mfa(self):
        client = signed_in(self.moderator)
        for method, path, body in routes(self.job.id):
            with self.subTest(path=path):
                self.assertError(call(client, method, path, body), 403, "mfa_required")
        self.assertFalse(JobModerationHold.objects.exists())
        self.assertIn(self.job.id, Job.objects.visible().values_list("id", flat=True))

    def test_m3_revoked_grant_takes_effect_in_open_session(self):
        self.ok(self.admin.get("/admin/jobs"))
        run("revoke_platform_permission", "--email", self.moderator.email, "--permission", MODERATE)
        for method, path, body in routes(self.job.id):
            with self.subTest(path=path):
                self.assertError(call(self.admin, method, path, body), 403, "permission_denied")
        self.assertFalse(JobModerationHold.objects.exists())
        run("grant_platform_permission", "--email", self.moderator.email, "--permission", MODERATE)
        self.ok(self.hold())
        # Losing the platform-admin role makes the grant inert.
        type(self.moderator).objects.filter(pk=self.moderator.pk).update(platform_role="")
        self.assertError(self.lift(), 403, "permission_denied")
        self.assertTrue(JobModerationHold.active.filter(job=self.job).exists())

    def test_m4_grant_is_explicit(self):
        fresh = make_user("fresh-admin@example.test", platform_admin=True)
        client = mfa_client(fresh)
        self.assertError(client.get("/admin/jobs"), 403, "permission_denied")
        run("grant_platform_permission", "--email", fresh.email, "--permission", MODERATE)
        event = self.events("platform_permission.granted").latest("created_at")
        self.assertEqual(event.metadata.get("permission"), MODERATE)
        self.ok(client.get("/admin/jobs"))


# --- H: hold and lift -------------------------------------------------------------------


class HoldTests(ModerationTestCase):
    def test_h1_hold_hides_job_from_list_detail_preview_and_submission(self):
        fill_profile(self.candidate_user)
        self.assertIn(str(self.job.id), self.listed())
        body = self.ok(self.hold(reason=f"  {REASON}  "))
        self.assertFalse(body["candidate_visible"])
        self.assertEqual(body["other_visibility_blockers"], [])
        self.assertEqual(body["hold"]["reason"], REASON)
        self.assertEqual(body["hold"]["placed_by"]["id"], str(self.moderator.id))
        self.assertIsNone(body["hold"]["lifted_at"])
        self.assertEqual(len(body["history"]), 1)
        self.assertNotIn(str(self.job.id), self.listed())
        self.assertError(self.candidate.get(f"/jobs/{self.job.id}"), 404, "not_found")
        self.assertError(
            self.candidate.get(f"/jobs/{self.job.id}/application-preview"), 404, "not_found"
        )
        response = self.candidate.post(
            f"/jobs/{self.job.id}/applications",
            {"profile_revision": 1, "job_revision": 1, "confirm": True},
        )
        self.assertError(response, 404, "not_found")
        self.assertFalse(Application.objects.exists())
        # The job itself is unchanged (DEC-6D-3).
        job = Job.objects.get(id=self.job.id)
        self.assertEqual((job.status, job.revision), ("published", self.job.revision))

    def test_h2_lift_restores_visibility_when_every_rule_holds(self):
        self.ok(self.hold())
        body = self.ok(self.lift())
        self.assertTrue(body["candidate_visible"])
        self.assertIsNone(body["hold"])
        self.assertEqual(body["history"][0]["lifted_by"]["id"], str(self.moderator.id))
        self.assertIsNotNone(body["history"][0]["lifted_at"])
        self.assertIn(str(self.job.id), self.listed())
        self.ok(self.candidate.get(f"/jobs/{self.job.id}"))
        # A new hold can be placed later; history keeps both.
        self.ok(self.hold(reason="Second synthetic reason"))
        self.assertEqual(len(self.ok(self.admin.get(f"/admin/jobs/{self.job.id}"))["history"]), 2)

    def test_h3_validation_and_transitions(self):
        for body in ({}, {"reason": ""}, {"reason": "   "}, {"reason": "x" * 1001}):
            with self.subTest(body=body):
                response = self.admin.post(f"/admin/jobs/{self.job.id}/hold", body)
                self.assertError(response, 400, "invalid_request")
        response = self.admin.post(
            f"/admin/jobs/{self.job.id}/hold", {"reason": REASON, "notify": True}
        )
        self.assertError(response, 400, "invalid_request")
        lift_path = f"/admin/jobs/{self.job.id}/lift"
        for body in ({}, {"x": 1}, {"hold_id": "not-a-uuid"}, {"hold_id": None}):
            with self.subTest(body=body):
                self.assertError(self.admin.post(lift_path, body), 400, "invalid_request")
        self.assertError(self.lift(), 409, "invalid_transition")
        self.ok(self.hold(reason="x" * 1000))
        self.assertError(self.hold(), 409, "invalid_transition")
        draft = publish_job(self.org, status="draft", published_at=None, title="Draft")
        closed = publish_job(self.org, status="closed", closed_at=timezone.now(), title="Closed")
        self.assertError(self.hold(draft), 409, "invalid_transition")
        self.assertError(self.hold(closed), 409, "invalid_transition")
        missing = "00000000-0000-0000-0000-000000000000"
        self.assertError(
            self.admin.post(f"/admin/jobs/{missing}/hold", {"reason": REASON}), 404, "not_found"
        )
        self.assertError(self.admin.get(f"/admin/jobs/{missing}"), 404, "not_found")
        self.assertEqual(JobModerationHold.objects.count(), 1)
        # An expired published job can be held.
        expired = publish_job(self.org, title="Expired", expires_at=timezone.now())
        self.ok(self.hold(expired))

    def test_h5_stale_lift_of_a_replaced_hold_is_refused(self):
        """Review fix 1: the moderator reviews hold A; meanwhile A is lifted and hold B
        placed; the stale confirmation for A must not lift B."""
        reviewed = self.ok(self.hold(reason="Synthetic reason A"))["hold"]
        other = mfa_client(
            grant_moderate_jobs(make_user("mod-b@example.test", platform_admin=True))
        )
        self.ok(self.lift(client=other, hold_id=reviewed["id"]))
        hold_b = self.ok(self.hold(reason="Synthetic reason B", client=other))["hold"]
        self.assertNotEqual(hold_b["id"], reviewed["id"])
        lifted_before = self.events("job.moderation_hold_lifted").count()

        response = self.lift(hold_id=reviewed["id"])

        self.assertError(response, 409, "hold_changed")
        active = JobModerationHold.active.get(job=self.job)
        self.assertEqual(str(active.id), hold_b["id"])
        self.assertIsNone(active.lifted_at)
        self.assertEqual(self.events("job.moderation_hold_lifted").count(), lifted_before)
        self.assertFalse(Job.objects.visible().filter(id=self.job.id).exists())
        self.assertNotIn(str(self.job.id), self.listed())
        self.assertError(self.candidate.get(f"/jobs/{self.job.id}"), 404, "not_found")
        # The refreshed detail shows hold B, which can then be lifted deliberately.
        detail = self.ok(self.admin.get(f"/admin/jobs/{self.job.id}"))
        self.assertEqual(detail["hold"]["id"], hold_b["id"])
        self.assertEqual(detail["hold"]["reason"], "Synthetic reason B")
        self.ok(self.lift(hold_id=hold_b["id"]))
        self.assertTrue(Job.objects.visible().filter(id=self.job.id).exists())

    def test_h4_database_allows_one_active_hold_per_job(self):
        self.ok(self.hold())
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobModerationHold.objects.create(job=self.job, reason="x", placed_by=self.moderator)
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobModerationHold.objects.filter(job=self.job).update(reason="")
        with self.assertRaises(IntegrityError), transaction.atomic():
            JobModerationHold.objects.filter(job=self.job).update(lifted_by=self.moderator)


class EmployerEditTests(ModerationTestCase):
    """E1: the hold is separate from the employer lifecycle (DEC-6D-3, DEC-6D-8)."""

    def test_e1_employer_edits_do_not_clear_the_hold(self):
        owner = member_client(self.org, "owner")
        self.ok(self.hold())
        path = f"/organization/jobs/{self.job.id}"
        current = self.ok(owner.get(path))
        self.assertFalse(current["visible"])
        self.assertTrue(current["moderation_hold"]["held"])
        self.assertIsNotNone(current["moderation_hold"]["held_at"])
        self.assertNotIn(REASON, str(current))
        self.assertNotIn("mod@example.test", str(current))
        edited = self.ok(
            owner.patch(
                path,
                {
                    "revision": current["revision"],
                    "title": "Edited synthetic title",
                    "expires_at": (timezone.now() + timedelta(days=20)).isoformat(),
                },
            )
        )
        self.assertFalse(edited["visible"])
        self.assertTrue(edited["moderation_hold"]["held"])
        self.assertTrue(JobModerationHold.active.filter(job=self.job).exists())
        self.assertNotIn(str(self.job.id), self.listed())
        listing = self.ok(owner.get("/organization/jobs"))
        row = next(j for j in listing["jobs"] if j["id"] == str(self.job.id))
        self.assertTrue(row["moderation_hold"]["held"])
        self.assertFalse(row["visible"])
        self.assertNotIn(REASON, str(listing))
        # An unheld job reports no hold.
        other = publish_job(self.org, title="Other")
        self.assertIsNone(self.ok(owner.get(f"/organization/jobs/{other.id}"))["moderation_hold"])

    def test_e2_closing_a_held_job_keeps_the_hold_and_it_stays_hidden_after_lift(self):
        owner = member_client(self.org, "owner")
        self.ok(self.hold())
        path = f"/organization/jobs/{self.job.id}"
        current = self.ok(owner.get(path))
        self.ok(owner.post(f"{path}/close", {"revision": current["revision"]}))
        self.assertTrue(JobModerationHold.active.filter(job=self.job).exists())
        # Still listed for moderators while held, though closed.
        ids = [j["id"] for j in self.ok(self.admin.get("/admin/jobs?hold=held"))["jobs"]]
        self.assertIn(str(self.job.id), ids)
        body = self.ok(self.lift())
        self.assertFalse(body["candidate_visible"])
        self.assertEqual(body["other_visibility_blockers"], ["job_closed"])
        self.assertFalse(self.events("job.moderation_hold_lifted").get().metadata["visible"])


class LiftRuleTests(ModerationTestCase):
    """L1, L2: lifting never bypasses another visibility rule (DEC-6D-5)."""

    def test_l1_lifting_after_expiry_keeps_job_hidden(self):
        self.ok(self.hold())
        Job.objects.filter(id=self.job.id).update(expires_at=timezone.now() - timedelta(minutes=1))
        body = self.ok(self.lift())
        self.assertFalse(body["candidate_visible"])
        self.assertEqual(body["effective_status"], "expired")
        self.assertEqual(body["other_visibility_blockers"], ["job_expired"])
        self.assertNotIn(str(self.job.id), self.listed())
        self.assertError(self.candidate.get(f"/jobs/{self.job.id}"), 404, "not_found")
        event = self.events("job.moderation_hold_lifted").get()
        self.assertFalse(event.metadata["visible"])

    def test_l2_lifting_after_verification_revocation_keeps_job_hidden(self):
        self.ok(self.hold())
        verifier = mfa_client(
            grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
        )
        response = verifier.post(
            f"/admin/organizations/{self.org.id}/verification", {"action": "revoke"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        body = self.ok(self.lift())
        self.assertFalse(body["candidate_visible"])
        self.assertEqual(body["other_visibility_blockers"], ["organization_unverified"])
        self.assertNotIn(str(self.job.id), self.listed())
        self.assertError(self.candidate.get(f"/jobs/{self.job.id}"), 404, "not_found")

    def test_l3_lifting_with_suspended_organization_keeps_job_hidden(self):
        self.ok(self.hold())
        Organization.objects.filter(id=self.org.id).update(status=Organization.Status.SUSPENDED)
        body = self.ok(self.lift())
        self.assertFalse(body["candidate_visible"])
        self.assertIn("organization_inactive", body["other_visibility_blockers"])


class ExistingApplicationTests(ModerationTestCase):
    """X1: existing applications stay readable and withdrawable (DEC-6D-7)."""

    def test_x1_candidate_reads_and_withdraws_existing_application(self):
        revision = fill_profile(self.candidate_user).revision
        application = applications.submit(self.candidate_user, self.job.id, revision, 1, "")
        self.ok(self.hold())
        listing = self.ok(self.candidate.get("/me/applications"))
        self.assertEqual(listing["applications"][0]["id"], str(application.id))
        self.assertFalse(listing["applications"][0]["job_available"])
        detail = self.ok(self.candidate.get(f"/me/applications/{application.id}"))
        self.assertFalse(detail["job_available"])
        for text in (str(listing), str(detail)):
            self.assertNotIn(REASON, text)
            self.assertNotIn("moderation", text)
        withdrawn = self.ok(self.candidate.post(f"/me/applications/{application.id}/withdraw"))
        self.assertEqual(withdrawn["status"], "withdrawn")
        # Employer review is not paused by the hold.
        owner = member_client(self.org, "owner")
        self.ok(owner.get(f"/organization/jobs/{self.job.id}/applications/{application.id}"))


class ListTests(ModerationTestCase):
    """D1: admin list and detail (DEC-6D-10)."""

    def test_d1_list_filters_and_rows(self):
        other_org = verified_org("globex")
        other = publish_job(other_org, title="Synthetic Warehouse Lead")
        publish_job(self.org, status="draft", published_at=None, title="Hidden draft")
        self.ok(self.hold(other))
        body = self.ok(self.admin.get("/admin/jobs"))
        self.assertFalse(body["truncated"])
        titles = {j["title"] for j in body["jobs"]}
        self.assertEqual(titles, {"Synthetic Data Analyst", "Synthetic Warehouse Lead"})
        row = next(j for j in body["jobs"] if j["id"] == str(other.id))
        self.assertEqual(row["organization"]["name"], other_org.name)
        self.assertEqual(row["organization"]["verification_status"], "verified")
        self.assertFalse(row["candidate_visible"])
        self.assertEqual(row["hold"]["reason"], REASON)
        held = self.ok(self.admin.get("/admin/jobs?hold=held"))["jobs"]
        self.assertEqual([j["id"] for j in held], [str(other.id)])
        not_held = self.ok(self.admin.get("/admin/jobs?hold=not_held"))["jobs"]
        self.assertEqual([j["id"] for j in not_held], [str(self.job.id)])
        by_title = self.ok(self.admin.get("/admin/jobs?q=warehouse"))["jobs"]
        self.assertEqual([j["id"] for j in by_title], [str(other.id)])
        by_org = self.ok(self.admin.get(f"/admin/jobs?q={self.org.name[:4]}"))["jobs"]
        self.assertIn(str(self.job.id), [j["id"] for j in by_org])
        self.assertError(self.admin.get("/admin/jobs?hold=maybe"), 400, "invalid_request")
        self.assertError(self.admin.get(f"/admin/jobs?q={'x' * 151}"), 400, "invalid_request")
        detail = self.ok(self.admin.get(f"/admin/jobs/{self.job.id}"))
        self.assertIn("description", detail)
        self.assertEqual(detail["history"], [])
        self.assertTrue(detail["candidate_visible"])

    def test_d2_list_truncates(self):
        with mock.patch("apps.jobs.moderation_views.MAX_ROWS", 1):
            publish_job(self.org, title="Second")
            body = self.ok(self.admin.get("/admin/jobs"))
        self.assertEqual(len(body["jobs"]), 1)
        self.assertTrue(body["truncated"])


class AuditTests(ModerationTestCase):
    """A1: who, when and why (DEC-6D-11); no reason reaches candidates."""

    def test_a1_hold_and_lift_audited(self):
        hold = self.ok(self.hold())["hold"]
        self.ok(self.lift())
        placed = self.events("job.moderation_hold_placed").get()
        lifted = self.events("job.moderation_hold_lifted").get()
        self.assertEqual((placed.actor, placed.organization), (self.moderator, self.org))
        self.assertEqual((lifted.actor, lifted.organization), (self.moderator, self.org))
        self.assertEqual(
            placed.metadata, {"job_id": str(self.job.id), "hold_id": hold["id"], "reason": REASON}
        )
        self.assertEqual(
            lifted.metadata,
            {
                "job_id": str(self.job.id),
                "hold_id": hold["id"],
                "reason": REASON,
                "visible": True,
            },
        )
        self.assertIsNotNone(placed.created_at)
        self.assertLessEqual(placed.created_at, lifted.created_at)

    def test_a2_reason_absent_from_candidate_and_public_responses(self):
        self.ok(self.hold())
        self.ok(self.lift())
        for path in ("/jobs", f"/jobs/{self.job.id}"):
            with self.subTest(path=path):
                text = str(self.ok(self.candidate.get(path)))
                self.assertNotIn(REASON, text)
                self.assertNotIn("moderation", text)

    def test_failed_audit_write_leaves_no_hold(self):
        with (
            mock.patch.object(moderation, "record", side_effect=RuntimeError("audit down")),
            self.assertLogs("apps.core.errors", level="ERROR"),
        ):
            response = self.hold()
        self.assertError(response, 500, "server_error")
        self.assertFalse(JobModerationHold.objects.exists())
        self.assertTrue(Job.objects.visible().filter(id=self.job.id).exists())


# --- real transactions ------------------------------------------------------------------


class ThreadMixin:
    def run_thread(self, fn):
        results, errors = {}, {}

        def wrap():
            try:
                results["value"] = fn()
            except Exception as exc:
                errors["value"] = exc
            finally:
                connections.close_all()

        thread = threading.Thread(target=wrap)
        thread.start()
        return thread, results, errors

    def pause_record(self, module, event_type):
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


class SubmissionOrderingTests(ThreadMixin, TruncatingTestCase):
    """C1, C2: placing a hold and submitting an application serialize on the job row
    (DEC-6D-6), with real transactions in both orders."""

    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.moderator = grant_moderate_jobs(make_user("mod@example.test", platform_admin=True))
        self.admin = mfa_client(self.moderator)
        self.user = make_user("cand@example.test", candidate=True)
        self.revision = fill_profile(self.user).revision

    def place(self):
        response = self.admin.post(f"/admin/jobs/{self.job.id}/hold", {"reason": REASON})
        return response.status_code

    def submit(self):
        return applications.submit(self.user, self.job.id, self.revision, 1, "")

    def test_c1_hold_commits_first_submission_refused(self):
        inside, release = self.pause_record(moderation, "job.moderation_hold_placed")
        holder, hold_results, hold_errors = self.run_thread(self.place)
        self.assertTrue(inside.wait(10), hold_errors)
        submitter, results, errors = self.run_thread(self.submit)
        submitter.join(1)
        self.assertTrue(submitter.is_alive(), "the submission must wait for the hold")
        release.set()
        holder.join(10)
        submitter.join(10)
        self.assertEqual((hold_results, hold_errors), ({"value": 200}, {}))
        self.assertEqual(results, {})
        self.assertEqual(type(errors["value"]).__name__, "Http404")
        self.assertFalse(Application.objects.exists())
        self.assertFalse(AuditEvent.objects.filter(event_type="application.submitted").exists())

    def test_c2_submission_commits_first_hold_waits_and_application_stands(self):
        inside, release = threading.Event(), threading.Event()
        real_build = applications.snapshot.build

        def slow_build(*args, **kwargs):
            inside.set()
            release.wait(10)
            return real_build(*args, **kwargs)

        patcher = mock.patch.object(applications.snapshot, "build", side_effect=slow_build)
        patcher.start()
        self.addCleanup(patcher.stop)
        submitter, _results, errors = self.run_thread(self.submit)
        self.assertTrue(inside.wait(10), errors)
        holder, hold_results, hold_errors = self.run_thread(self.place)
        holder.join(1)
        self.assertTrue(holder.is_alive(), "the hold must wait for the submission")
        release.set()
        submitter.join(10)
        holder.join(10)
        self.assertEqual(errors, {})
        self.assertEqual((hold_results, hold_errors), ({"value": 200}, {}))
        application = Application.objects.get()
        self.assertEqual(application.status, "submitted")
        self.assertFalse(Job.objects.visible().filter(id=self.job.id).exists())


class GrantRemovalOrderingTests(ThreadMixin, TruncatingTestCase):
    """M5: a hold and the removal of the moderator's grant serialize on the admin's
    user row (6A review fix 1), in both orders."""

    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.moderator = grant_moderate_jobs(make_user("mod@example.test", platform_admin=True))
        self.admin = mfa_client(self.moderator)

    def remove_grant(self):
        return run(
            "revoke_platform_permission", "--email", self.moderator.email, "--permission", MODERATE
        )

    def place(self):
        response = self.admin.post(f"/admin/jobs/{self.job.id}/hold", {"reason": REASON})
        return response.status_code, response.json()

    def test_removal_first_hold_waits_then_denied_and_audited(self):
        from apps.identity.management.commands import revoke_platform_permission as command

        inside, release = self.pause_record(command, "platform_permission.revoked")
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        self.assertTrue(inside.wait(10), removal_errors)
        attempt, results, errors = self.run_thread(self.place)
        attempt.join(1)
        self.assertTrue(attempt.is_alive(), "the hold must wait for the grant removal")
        release.set()
        removal.join(10)
        attempt.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        code, body = results["value"]
        self.assertEqual((code, body["error"]["code"]), (403, "permission_denied"))
        self.assertFalse(JobModerationHold.objects.exists())
        self.assertFalse(
            AuditEvent.objects.filter(event_type="job.moderation_hold_placed").exists()
        )
        denied = AuditEvent.objects.get(event_type="job.moderation_denied")
        self.assertEqual(denied.actor_id, self.moderator.id)
        self.assertEqual(denied.metadata, {"reason": "permission", "job_id": str(self.job.id)})

    def test_hold_first_removal_waits_and_hold_stands(self):
        inside, release = self.pause_record(moderation, "job.moderation_hold_placed")
        attempt, results, errors = self.run_thread(self.place)
        self.assertTrue(inside.wait(10), errors)
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        removal.join(1)
        self.assertTrue(removal.is_alive(), "the grant removal must wait for the hold")
        release.set()
        attempt.join(10)
        removal.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        self.assertEqual(results["value"][0], 200)
        self.assertTrue(JobModerationHold.active.filter(job=self.job).exists())
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=self.moderator).exists())
        self.assertEqual(self.admin.get("/admin/jobs").status_code, 403)


class MigrationTests(TruncatingTestCase):
    """M4: identity.0007 and jobs.0002 grant nothing and change no job."""

    def test_migrations_grant_nothing_and_leave_jobs_unchanged(self):
        executor = MigrationExecutor(connection)
        executor.migrate(
            [
                ("identity", "0006_platformpermissiongrant_manage_ai"),
                ("jobs", "0001_initial"),
            ]
        )
        admin = make_user("existing-admin@example.test", platform_admin=True)
        grant_verify_employers(admin)
        add_member(make_user("owner@example.test"), verified_org("acme", admin), "owner")
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(executor.loader.graph.leaf_nodes())
        self.assertEqual(
            list(PlatformPermissionGrant.objects.values_list("permission", flat=True)),
            ["verify_employers"],
        )
        self.assertFalse(JobModerationHold.objects.exists())
