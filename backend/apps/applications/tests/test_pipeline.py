"""Package 5C acceptance tests (docs/package-5c/ACCEPTANCE_TESTS.md): P1 to P5, T1 to T5,
C1 to C2, N1 to N2 and M1, plus the review fix for the notes limit."""

from __future__ import annotations

import json
import threading
import uuid
from datetime import timedelta
from unittest import mock

from django.db import connection, connections, transaction
from django.db.migrations.executor import MigrationExecutor
from django.db.utils import DatabaseError
from django.utils import timezone

from apps.applications import pipeline, services
from apps.applications.models import Application, ApplicationNote
from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase, TruncatingTestCase
from apps.jobs.models import Job
from apps.jobs.tests.helpers import member_client, verified_org
from apps.tenancy.models import Membership, Organization
from apps.tenancy.testing import add_member, make_user, mfa_client, signed_in

from .helpers import fill_profile, publish_job

S = Application.Status
NOTE = "Internal: strong SQL, ask about notice period. PRIVATE-NOTE-5C"


def apply(user, job, cover_note="") -> Application:
    profile = fill_profile(user)
    return services.submit(user, job.id, profile.revision, job.revision, cover_note)


class PipelineTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.other_job = publish_job(self.org, title="Synthetic Second Job")
        self.candidate = make_user("cand@example.test", candidate=True)
        self.application = apply(self.candidate, self.job, "Synthetic cover note.")
        self.candidate_client = signed_in(self.candidate)
        self.owner = member_client(self.org, "owner")
        self.admin = member_client(self.org, "admin")

    def base(self, job=None, application=None) -> str:
        job = job or self.job
        application = application or self.application
        return f"/organization/jobs/{job.id}/applications/{application.id}"

    def move(self, to_status, client=None, revision=None, **kw):
        current = Application.objects.get(id=self.application.id)
        return (client or self.owner).post(
            f"{self.base(**kw)}/status",
            {"status": to_status, "revision": revision or current.revision},
        )

    def moved(self, to_status, client=None):
        response = self.move(to_status, client)
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def all_routes(self, job=None, application=None):
        """(method, path, body) for every employer applicant route."""
        base = self.base(job, application)
        job = job or self.job
        return [
            ("GET", f"/organization/jobs/{job.id}/applications", None),
            ("GET", base, None),
            ("POST", f"{base}/status", {"status": "in_review", "revision": 1}),
            ("POST", f"{base}/notes", {"body": "A note."}),
        ]

    def call(self, client, method, path, body):
        return client.get(path) if method == "GET" else client.post(path, body)


class AccessTests(PipelineTestCase):
    def test_p1_owner_and_admin_list_and_read_the_snapshot(self):
        for client in (self.owner, self.admin):
            listing = client.get(f"/organization/jobs/{self.job.id}/applications")
            self.assertEqual(listing.status_code, 200, listing.content)
            body = listing.json()
            self.assertEqual(body["job"]["id"], str(self.job.id))
            self.assertEqual(len(body["applications"]), 1)
            row = body["applications"][0]
            self.assertEqual(
                row["candidate"], {"full_name": "Casey Candidate", "headline": "Data analyst"}
            )
            self.assertEqual(row["status"], "submitted")
            self.assertNotIn("shared", row)
            detail = client.get(self.base()).json()
            stored = Application.objects.get(id=self.application.id)
            self.assertEqual(detail["shared"], stored.snapshot)
            self.assertEqual(detail["allowed_transitions"], ["in_review", "rejected"])
            self.assertEqual(detail["notes"], [])
        # The other job of the same organization has no applications.
        empty = self.owner.get(f"/organization/jobs/{self.other_job.id}/applications").json()
        self.assertEqual(empty["applications"], [])

    def test_p1_view_applicants_permission_flag(self):
        self.assertTrue(
            self.owner.get("/organization/jobs").json()["permissions"]["view_applicants"]
        )
        recruiter = member_client(self.org, "recruiter")
        self.assertFalse(
            recruiter.get("/organization/jobs").json()["permissions"]["view_applicants"]
        )

    def test_p2_other_organization_is_not_found(self):
        other = verified_org("globex")
        outsider = member_client(other, "owner")
        for method, path, body in self.all_routes():
            self.assertError(self.call(outsider, method, path, body), 404, "not_found")
        # Its own job id with our application id is also 404.
        their_job = publish_job(other)
        for method, path, body in self.all_routes(job=their_job)[1:]:
            self.assertError(self.call(outsider, method, path, body), 404, "not_found")
        self.assertEqual(Application.objects.get(id=self.application.id).status, "submitted")
        self.assertFalse(ApplicationNote.objects.exists())

    def test_p3_application_under_another_job_is_not_found(self):
        for method, path, body in self.all_routes(job=self.other_job)[1:]:
            self.assertError(self.call(self.owner, method, path, body), 404, "not_found")
        unknown = Application(id=uuid.uuid4())
        for method, path, body in self.all_routes(application=unknown)[1:]:
            self.assertError(self.call(self.owner, method, path, body), 404, "not_found")
        self.assertEqual(Application.objects.get(id=self.application.id).status, "submitted")

    def test_p4_missing_mfa_and_inactive_membership(self):
        user = make_user("nomfa@example.test")
        add_member(user, self.org, "owner")
        no_mfa = signed_in(user)
        for method, path, body in self.all_routes():
            self.assertError(self.call(no_mfa, method, path, body), 403, "mfa_required")
        # Membership suspended after sign-in: refused on the next request.
        Membership.objects.filter(user__email="admin-acme@example.test").update(status="suspended")
        for method, path, body in self.all_routes():
            self.assertError(self.call(self.admin, method, path, body), 403, "permission_denied")
        # Organization suspended: refused for the owner as well.
        Organization.objects.filter(id=self.org.id).update(status="suspended")
        for method, path, body in self.all_routes():
            response = self.call(self.owner, method, path, body)
            self.assertEqual(response.status_code, 403, response.content)
        self.assertEqual(Application.objects.get(id=self.application.id).status, "submitted")

    def test_p5_role_restrictions(self):
        for role in ("recruiter", "hiring_manager"):
            client = member_client(self.org, role)
            for method, path, body in self.all_routes():
                self.assertError(self.call(client, method, path, body), 403, "permission_denied")
            # Out of scope stays 404 for them too (lookup before role).
            for method, path, body in self.all_routes(job=Job(id=uuid.uuid4())):
                self.assertError(self.call(client, method, path, body), 404, "not_found")
        admin = make_user("platform@example.test", platform_admin=True)
        for client, http_status in (
            (mfa_client(admin), 403),
            (self.candidate_client, 403),
            (ApiClient(), 401),
        ):
            for method, path, body in self.all_routes():
                response = self.call(client, method, path, body)
                self.assertEqual(response.status_code, http_status, (path, response.content))
        self.assertEqual(Application.objects.get(id=self.application.id).status, "submitted")
        self.assertFalse(ApplicationNote.objects.exists())


class TransitionTests(PipelineTestCase):
    def audits(self):
        return list(
            AuditEvent.objects.filter(event_type="application.status_changed").order_by(
                "created_at"
            )
        )

    def test_t1_forward_path_audited(self):
        detail = self.moved("in_review")
        self.assertEqual(detail["status"], "in_review")
        self.assertEqual(detail["revision"], 2)
        self.assertEqual(detail["allowed_transitions"], ["rejected", "shortlisted"])
        detail = self.moved("shortlisted", client=self.admin)
        self.assertEqual(detail["allowed_transitions"], ["rejected"])
        events = self.audits()
        self.assertEqual(
            [(e.metadata["from_status"], e.metadata["to_status"]) for e in events],
            [("submitted", "in_review"), ("in_review", "shortlisted")],
        )
        for event, actor in zip(
            events, ("owner-acme@example.test", "admin-acme@example.test"), strict=True
        ):
            self.assertEqual(event.actor.email, actor)
            self.assertEqual(event.organization_id, self.org.id)
            self.assertEqual(event.metadata["application_id"], str(self.application.id))
            self.assertEqual(
                set(event.metadata), {"application_id", "job_id", "from_status", "to_status"}
            )
        stored = Application.objects.get(id=self.application.id)
        self.assertEqual(stored.status_changed_by.email, "admin-acme@example.test")

    def test_t1_rejection_from_every_active_stage(self):
        for path in ([], ["in_review"], ["in_review", "shortlisted"]):
            with self.subTest(path=path):
                candidate = make_user(f"c{len(path)}@example.test", candidate=True)
                self.application = apply(candidate, self.job)
                for step in path:
                    self.moved(step)
                detail = self.moved("rejected")
                self.assertEqual(detail["status"], "rejected")
                self.assertEqual(detail["allowed_transitions"], [])
                last = self.audits()[-1]
                self.assertEqual(last.metadata["to_status"], "rejected")
                self.assertEqual(last.metadata["from_status"], path[-1] if path else "submitted")

    def assertRefused(self, to_status, code="invalid_transition", **kw):
        before = Application.objects.get(id=self.application.id)
        count = AuditEvent.objects.filter(event_type="application.status_changed").count()
        self.assertError(self.move(to_status, **kw), 409, code)
        after = Application.objects.get(id=self.application.id)
        self.assertEqual((after.status, after.revision), (before.status, before.revision))
        self.assertEqual(
            AuditEvent.objects.filter(event_type="application.status_changed").count(), count
        )

    def test_t2_refused_transitions(self):
        self.assertRefused("shortlisted")  # skipping
        self.moved("in_review")
        self.assertRefused("in_review")  # same status
        self.moved("shortlisted")
        self.assertRefused("in_review")  # backward
        self.assertRefused("shortlisted")
        self.moved("rejected")
        for target in ("in_review", "shortlisted", "rejected"):
            self.assertRefused(target)  # rejection is terminal
        # Statuses the employer may never set.
        for target in ("submitted", "withdrawn", "hired"):
            response = self.move(target)
            self.assertError(response, 400, "invalid_request")

    def test_t3_stale_revision(self):
        self.moved("in_review")  # revision 2
        self.assertRefused("shortlisted", code="stale_revision", revision=1)
        self.assertError(
            self.owner.post(f"{self.base()}/status", {"status": "shortlisted"}),
            400,
            "invalid_request",
        )
        self.moved("shortlisted")

    def test_t4_withdrawal_from_every_active_stage_ends_employer_changes(self):
        for path in ([], ["in_review"], ["in_review", "shortlisted"]):
            with self.subTest(path=path):
                candidate = make_user(f"w{len(path)}@example.test", candidate=True)
                self.application = apply(candidate, self.job)
                for step in path:
                    self.moved(step)
                response = signed_in(candidate).post(
                    f"/me/applications/{self.application.id}/withdraw"
                )
                self.assertEqual(response.status_code, 200, response.content)
                self.assertEqual(response.json()["status"], "withdrawn")
                event = AuditEvent.objects.filter(event_type="application.withdrawn").latest(
                    "created_at"
                )
                self.assertEqual(event.metadata["from_status"], path[-1] if path else "submitted")
                for target in ("in_review", "shortlisted", "rejected"):
                    self.assertRefused(target)
                detail = self.owner.get(self.base()).json()
                self.assertEqual(detail["status"], "withdrawn")
                self.assertEqual(detail["allowed_transitions"], [])

    def test_t4_withdrawal_after_the_job_closed(self):
        self.moved("in_review")
        Job.objects.filter(id=self.job.id).update(status="closed", closed_at=timezone.now())
        response = self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertRefused("shortlisted")

    def test_t4_employer_keeps_reviewing_after_close(self):
        Job.objects.filter(id=self.job.id).update(status="closed", closed_at=timezone.now())
        self.assertEqual(self.moved("in_review")["job"]["effective_status"], "closed")

    def test_t4_withdrawal_after_rejection_refused(self):
        self.moved("rejected")
        response = self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw")
        self.assertError(response, 409, "invalid_transition")
        self.assertEqual(Application.objects.get(id=self.application.id).status, "rejected")

    def test_t5_database_rejects_illegal_transitions(self):
        def raw_status(value):
            with self.assertRaises(DatabaseError), transaction.atomic():
                Application.objects.filter(id=self.application.id).update(status=value)

        raw_status("shortlisted")  # skipping
        Application.objects.filter(id=self.application.id).update(status="in_review")
        raw_status("submitted")  # backward
        Application.objects.filter(id=self.application.id).update(
            status="withdrawn", withdrawn_at=timezone.now()
        )
        for value in ("submitted", "in_review", "shortlisted", "rejected"):
            with self.assertRaises(DatabaseError), transaction.atomic():
                Application.objects.filter(id=self.application.id).update(
                    status=value, withdrawn_at=None
                )
        other = apply(make_user("r@example.test", candidate=True), self.job)
        Application.objects.filter(id=other.id).update(status="rejected")
        for value in ("submitted", "in_review", "shortlisted"):
            with self.assertRaises(DatabaseError), transaction.atomic():
                Application.objects.filter(id=other.id).update(status=value)
        with self.assertRaises(DatabaseError), transaction.atomic():
            Application.objects.filter(id=other.id).update(snapshot={"tampered": True})
        with self.assertRaises(DatabaseError), transaction.atomic():
            Application.objects.filter(id=other.id).update(revision=0)
        with self.assertRaises(DatabaseError), transaction.atomic():
            Application.objects.filter(id=other.id).update(status="hired")


class NotePrivacyTests(PipelineTestCase):
    def test_n1_notes_are_internal(self):
        response = self.owner.post(f"{self.base()}/notes", {"body": f"  {NOTE}  "})
        self.assertEqual(response.status_code, 201, response.content)
        notes = response.json()["notes"]
        self.assertEqual([n["body"] for n in notes], [NOTE])
        self.assertEqual(notes[0]["author"]["full_name"], "Owner-Acme")
        self.assertEqual(self.admin.get(self.base()).json()["notes"][0]["body"], NOTE)
        self.moved("in_review")

        candidate_bodies = [
            self.candidate_client.get("/me/applications"),
            self.candidate_client.get(f"/me/applications/{self.application.id}"),
            self.candidate_client.get(f"/jobs/{self.job.id}"),
            self.candidate_client.get("/jobs"),
            self.candidate_client.get(f"/jobs/{self.job.id}/application-preview"),
            self.candidate_client.post(f"/me/applications/{self.application.id}/withdraw"),
        ]
        for response in candidate_bodies:
            self.assertEqual(response.status_code, 200, response.content)
            text = response.content.decode()
            self.assertNotIn("PRIVATE-NOTE-5C", text)
            self.assertNotIn("notes", text)
        for event in AuditEvent.objects.all():
            self.assertNotIn("PRIVATE-NOTE-5C", json.dumps(event.metadata))
        added = AuditEvent.objects.get(event_type="application.note_added")
        self.assertEqual(set(added.metadata), {"application_id", "job_id"})
        self.assertEqual(added.actor.email, "owner-acme@example.test")

    def test_n1_note_validation(self):
        for body in ({"body": "   "}, {"body": "x" * 2001}, {}, {"body": "ok", "extra": 1}):
            self.assertError(self.owner.post(f"{self.base()}/notes", body), 400, "invalid_request")
        self.assertFalse(ApplicationNote.objects.exists())

    def test_n2_candidate_does_not_see_who_changed_the_status(self):
        self.moved("in_review")
        for path in ("/me/applications", f"/me/applications/{self.application.id}"):
            body = self.candidate_client.get(path).json()
            row = body["applications"][0] if "applications" in body else body
            self.assertEqual(row["status"], "in_review")
            self.assertIn("status_changed_at", row)
            for key in ("revision", "status_changed_by", "notes", "allowed_transitions"):
                self.assertNotIn(key, row)
            self.assertNotIn("owner-acme", json.dumps(body))


class NoteLimitTests(PipelineTestCase):
    """Review fix 1: the newest 200 notes are returned, oldest to newest, with a count of
    the older ones left out, so a newly added note never disappears."""

    def test_201st_note_is_visible_and_omission_reported(self):
        author = Membership.objects.get(user__email="owner-acme@example.test").user
        ApplicationNote.objects.bulk_create(
            ApplicationNote(application=self.application, author=author, body=f"Old note {i}")
            for i in range(200)
        )
        start = timezone.now() - timedelta(days=1)
        for note in ApplicationNote.objects.all():
            index = int(note.body.split()[-1])
            ApplicationNote.objects.filter(id=note.id).update(
                created_at=start + timedelta(seconds=index)
            )
        before = self.owner.get(self.base()).json()
        self.assertEqual(len(before["notes"]), 200)

        response = self.owner.post(f"{self.base()}/notes", {"body": "Note 201, just added."})
        self.assertEqual(response.status_code, 201, response.content)
        body = response.json()
        # The bug: the note just added was cut off by the 200 limit.
        self.assertEqual(body["notes"][-1]["body"], "Note 201, just added.")
        self.assertEqual(len(body["notes"]), 200)
        self.assertEqual(body["older_notes_omitted"], 1)
        self.assertEqual(before["older_notes_omitted"], 0)
        self.assertEqual(body["notes"][0]["body"], "Old note 1")  # "Old note 0" is omitted
        times = [n["created_at"] for n in body["notes"]]
        self.assertEqual(times, sorted(times))
        # A fresh read shows the same, and the candidate still sees no notes.
        self.assertEqual(self.admin.get(self.base()).json()["notes"], body["notes"])
        mine = self.candidate_client.get(f"/me/applications/{self.application.id}")
        self.assertNotIn("notes", mine.json())
        self.assertNotIn("older_notes_omitted", mine.json())
        self.assertNotIn("Note 201", mine.content.decode())


class PipelineConcurrencyTests(TruncatingTestCase):
    """C1 and C2 with real transactions on separate connections."""

    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.job = publish_job(self.org)
        self.candidate = make_user("cand@example.test", candidate=True)
        self.application = apply(self.candidate, self.job)
        self.owner = make_user("owner@example.test")
        self.membership = add_member(self.owner, self.org, "owner")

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
        """Pause inside the transaction (after the row lock) when ``event_type`` is audited."""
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

    def employer_change(self, to_status="in_review", revision=1):
        membership = Membership.objects.select_related("organization").get(id=self.membership.id)
        return pipeline.change_status(
            membership, self.owner, self.job.id, self.application.id, to_status, revision
        )

    def test_c1_withdrawal_first_employer_change_cannot_revive(self):
        inside, release = self.pause_in(services, "application.withdrawn")
        withdraw, _, withdraw_errors = self.run_thread(
            "withdraw", lambda: services.withdraw(self.candidate, self.application.id)
        )
        self.assertTrue(inside.wait(10))
        change, _, change_errors = self.run_thread("change", self.employer_change)
        change.join(1)
        self.assertTrue(change.is_alive(), "the employer change must wait for the row lock")
        release.set()
        withdraw.join(10)
        change.join(10)
        self.assertEqual(withdraw_errors, {})
        self.assertEqual(
            getattr(change_errors.get("change"), "error_code", None), "invalid_transition"
        )
        stored = Application.objects.get(id=self.application.id)
        self.assertEqual((stored.status, stored.revision), ("withdrawn", 2))
        self.assertFalse(
            AuditEvent.objects.filter(event_type="application.status_changed").exists()
        )

    def test_c2_employer_first_then_withdrawal_from_the_new_status(self):
        inside, release = self.pause_in(pipeline, "application.status_changed")
        change, _, change_errors = self.run_thread("change", self.employer_change)
        self.assertTrue(inside.wait(10))
        withdraw, _, withdraw_errors = self.run_thread(
            "withdraw", lambda: services.withdraw(self.candidate, self.application.id)
        )
        withdraw.join(1)
        self.assertTrue(withdraw.is_alive(), "the withdrawal must wait for the row lock")
        release.set()
        change.join(10)
        withdraw.join(10)
        self.assertEqual(change_errors, {})
        self.assertEqual(withdraw_errors, {})
        stored = Application.objects.get(id=self.application.id)
        self.assertEqual((stored.status, stored.revision), ("withdrawn", 3))
        event = AuditEvent.objects.get(event_type="application.withdrawn")
        self.assertEqual(event.metadata["from_status"], "in_review")

    def test_c2_rejection_first_then_withdrawal_refused(self):
        inside, release = self.pause_in(pipeline, "application.status_changed")
        change, _, change_errors = self.run_thread(
            "change", lambda: self.employer_change("rejected")
        )
        self.assertTrue(inside.wait(10))
        withdraw, _, withdraw_errors = self.run_thread(
            "withdraw", lambda: services.withdraw(self.candidate, self.application.id)
        )
        withdraw.join(1)
        self.assertTrue(withdraw.is_alive())
        release.set()
        change.join(10)
        withdraw.join(10)
        self.assertEqual(change_errors, {})
        self.assertEqual(
            getattr(withdraw_errors.get("withdraw"), "error_code", None), "invalid_transition"
        )
        self.assertEqual(Application.objects.get(id=self.application.id).status, "rejected")

    def test_c_simultaneous_employer_updates_one_wins(self):
        inside, release = self.pause_in(pipeline, "application.status_changed")
        first, _, first_errors = self.run_thread("first", self.employer_change)
        self.assertTrue(inside.wait(10))
        second, _, second_errors = self.run_thread(
            "second", lambda: self.employer_change("rejected")
        )
        second.join(1)
        self.assertTrue(second.is_alive())
        release.set()
        first.join(10)
        second.join(10)
        self.assertEqual(first_errors, {})
        self.assertEqual(getattr(second_errors.get("second"), "error_code", None), "stale_revision")
        self.assertEqual(Application.objects.get(id=self.application.id).status, "in_review")


class MigrationTests(TruncatingTestCase):
    """M1: rows written under 0002 survive 0003 unchanged."""

    BEFORE = [("applications", "0002_immutable_snapshot_trigger")]

    def migrate(self, targets):
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(targets)
        return executor

    def test_m1_existing_submitted_and_withdrawn_rows_are_preserved(self):
        latest = MigrationExecutor(connection).loader.graph.leaf_nodes("applications")
        self.addCleanup(self.migrate, latest)
        org = verified_org("acme")
        job = publish_job(org)
        first = make_user("a@example.test", candidate=True)
        second = make_user("b@example.test", candidate=True)
        executor = self.migrate(self.BEFORE)
        old_apps = executor.loader.project_state(self.BEFORE).apps
        Old = old_apps.get_model("applications", "Application")
        submitted_at = timezone.now()
        withdrawn_at = submitted_at + timedelta(hours=1)
        common = {"job_id": job.id, "snapshot": {"version": 1}, "job_snapshot": {"id": "x"}}
        kept = Old.objects.create(
            candidate_id=first.id, profile_revision=3, submitted_at=submitted_at, **common
        )
        gone = Old.objects.create(
            candidate_id=second.id,
            profile_revision=4,
            submitted_at=submitted_at,
            status="withdrawn",
            withdrawn_at=withdrawn_at,
            **common,
        )
        self.migrate(latest)
        kept = Application.objects.get(id=kept.id)
        gone = Application.objects.get(id=gone.id)
        self.assertEqual(
            (kept.status, kept.withdrawn_at, kept.status_changed_at, kept.revision),
            ("submitted", None, submitted_at, 1),
        )
        self.assertEqual(
            (gone.status, gone.withdrawn_at, gone.status_changed_at, gone.revision),
            ("withdrawn", withdrawn_at, withdrawn_at, 1),
        )
        self.assertEqual((kept.snapshot, kept.profile_revision), ({"version": 1}, 3))
        self.assertIsNone(kept.status_changed_by)
        # The pipeline works on a migrated row, and the withdrawn one stays closed.
        Application.objects.filter(id=kept.id).update(status="in_review", revision=2)
        with self.assertRaises(DatabaseError), transaction.atomic():
            Application.objects.filter(id=gone.id).update(status="in_review", withdrawn_at=None)
