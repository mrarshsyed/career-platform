"""Package 5A acceptance tests (docs/package-5a/ACCEPTANCE_TESTS.md)."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock
from urllib.parse import urlencode

from django.test import override_settings
from django.utils import timezone

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase
from apps.jobs.models import Job
from apps.tenancy.models import Organization
from apps.tenancy.testing import add_member, make_org, make_user, signed_in

from .helpers import candidate_client, complete_fields, member_client, verified_org

PUBLIC_KEYS = {
    "id",
    "title",
    "description",
    "employment_type",
    "workplace_type",
    "location",
    "salary",
    "organization",
    "published_at",
    "expires_at",
    # Package 5B: the candidate's own comparison and application status.
    "comparison",
    "application",
}


class JobTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.acme = verified_org("acme")
        self.owner = member_client(self.acme, "owner")
        self.candidate = candidate_client()

    def draft(self, client=None, **fields) -> dict:
        response = (client or self.owner).post("/organization/jobs", complete_fields(**fields))
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()

    def publish(self, job, client=None):
        return (client or self.owner).post(
            f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}
        )

    def published(self, client=None, **fields) -> dict:
        response = self.publish(self.draft(client, **fields), client)
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def visible_ids(self, client=None) -> list[str]:
        response = (client or self.candidate).get("/jobs")
        self.assertEqual(response.status_code, 200, response.content)
        return [j["id"] for j in response.json()["jobs"]]

    def events(self, event_type):
        return AuditEvent.objects.filter(event_type=event_type)


class VerificationRuleTests(JobTestCase):
    """J1, J2: unverified organizations draft only; verified ones publish."""

    def test_j1_unverified_can_draft_but_not_publish(self):
        globex = make_org("globex")
        owner = member_client(globex, "owner")
        job = self.draft(owner)
        self.assertEqual(job["status"], "draft")
        edited = owner.patch(
            f"/organization/jobs/{job['id']}", {"revision": job["revision"], "title": "Edited"}
        )
        self.assertEqual(edited.status_code, 200, edited.content)
        job = edited.json()
        self.assertError(self.publish(job, owner), 403, "organization_unverified")
        self.assertEqual(Job.objects.get(id=job["id"]).status, "draft")
        denied = self.events("job.publish_denied").get()
        self.assertEqual(denied.outcome, "denied")
        self.assertEqual(denied.metadata["reason"], "organization_unverified")
        self.assertEqual(denied.organization, globex)
        self.assertNotIn(job["id"], self.visible_ids())
        self.assertError(self.candidate.get(f"/jobs/{job['id']}"), 404, "not_found")
        listing = owner.get("/organization/jobs").json()
        self.assertEqual(listing["organization"]["verification_status"], "unverified")

    def test_j2_verified_owner_publishes_and_job_is_visible(self):
        job = self.published()
        self.assertEqual(job["status"], "published")
        self.assertEqual(job["effective_status"], "published")
        self.assertTrue(job["visible"])
        self.assertIsNotNone(job["published_by"])
        self.assertIn(job["id"], self.visible_ids())
        detail = self.candidate.get(f"/jobs/{job['id']}")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.json()["title"], "Synthetic Data Analyst")
        self.assertEqual(detail.json()["organization"], {"name": "Acme"})
        event = self.events("job.published").get()
        self.assertEqual(event.metadata, {"job_id": job["id"], "status": "published"})
        self.assertEqual(self.events("job.created").count(), 1)

    def test_admin_member_can_publish(self):
        admin = member_client(self.acme, "admin")
        self.assertEqual(self.publish(self.draft(admin), admin).status_code, 200)

    def test_suspended_organization_cannot_publish(self):
        job = self.draft()
        Organization.objects.filter(id=self.acme.id).update(status="suspended")
        # A suspended organization no longer grants employer access at all.
        self.assertError(self.publish(job), 403, "permission_denied")


class PublishRequirementTests(JobTestCase):
    """J3."""

    def test_j3_missing_fields_listed(self):
        response = self.owner.post("/organization/jobs", {"title": "Bare draft"})
        self.assertEqual(response.status_code, 201)
        job = response.json()
        self.assertEqual(
            job["missing_for_publish"],
            ["description", "employment_type", "expires_at", "location_country", "workplace_type"],
        )
        body = self.assertError(self.publish(job), 400, "publish_requirements")
        self.assertEqual(
            sorted(body["error"]["fields"]),
            ["description", "employment_type", "expires_at", "location_country", "workplace_type"],
        )
        self.assertEqual(
            self.events("job.publish_denied").get().metadata["reason"], "publish_requirements"
        )

    def test_title_required_on_create(self):
        self.assertError(self.owner.post("/organization/jobs", {}), 400, "invalid_request")
        self.assertError(
            self.owner.post("/organization/jobs", {"title": "ab"}), 400, "invalid_request"
        )

    def test_expiry_in_past_rejected_at_publish(self):
        job = self.draft(expires_at=(timezone.now() - timedelta(minutes=1)).isoformat())
        body = self.assertError(self.publish(job), 400, "publish_requirements")
        self.assertIn("expires_at", body["error"]["fields"])

    def test_expiry_beyond_90_days_rejected(self):
        far = (timezone.now() + timedelta(days=91)).isoformat()
        body = self.assertError(
            self.owner.post("/organization/jobs", complete_fields(expires_at=far)),
            400,
            "invalid_request",
        )
        self.assertIn("expires_at", body["error"]["fields"])

    def test_salary_rules(self):
        body = self.assertError(
            self.owner.post("/organization/jobs", complete_fields(salary_min="10", salary_max="5")),
            400,
            "invalid_request",
        )
        self.assertIn("salary_max", body["error"]["fields"])
        body = self.assertError(
            self.owner.post("/organization/jobs", complete_fields(salary_currency="")),
            400,
            "invalid_request",
        )
        self.assertIn("salary_currency", body["error"]["fields"])
        no_salary = complete_fields(
            salary_min=None, salary_max=None, salary_currency="", salary_period=""
        )
        job = self.published(**no_salary)
        self.assertIsNone(self.candidate.get(f"/jobs/{job['id']}").json()["salary"])

    def test_unknown_fields_rejected(self):
        self.assertError(
            self.owner.post("/organization/jobs", complete_fields(status="published")),
            400,
            "invalid_request",
        )
        self.assertError(
            self.owner.post("/organization/jobs", complete_fields(organization="x")),
            400,
            "invalid_request",
        )

    def test_published_job_must_stay_complete(self):
        job = self.published()
        self.assertError(
            self.owner.patch(
                f"/organization/jobs/{job['id']}", {"revision": job["revision"], "description": ""}
            ),
            400,
            "publish_requirements",
        )


class RoleTests(JobTestCase):
    """J4, J5: unauthorized same-tenant roles and missing MFA."""

    def test_j4_recruiter_drafts_only(self):
        recruiter = member_client(self.acme, "recruiter")
        job = self.draft(recruiter)
        edited = recruiter.patch(
            f"/organization/jobs/{job['id']}", {"revision": job["revision"], "title": "Edited"}
        )
        self.assertEqual(edited.status_code, 200)
        job = edited.json()
        self.assertError(self.publish(job, recruiter), 403, "permission_denied")
        self.assertEqual(self.events("job.publish_denied").get().metadata["reason"], "role")
        self.assertError(
            recruiter.post(f"/organization/jobs/{job['id']}/close", {"revision": job["revision"]}),
            403,
            "permission_denied",
        )
        published = self.publish(job).json()  # the owner publishes it
        self.assertError(
            recruiter.patch(
                f"/organization/jobs/{job['id']}",
                {"revision": published["revision"], "title": "Changed"},
            ),
            403,
            "permission_denied",
        )
        listing = recruiter.get("/organization/jobs").json()
        self.assertEqual(
            listing["permissions"],
            {
                "create": True,
                "edit_draft": True,
                "edit_published": False,
                "publish": False,
                "close": False,
                "view_applicants": False,  # Package 5C, DEC-5C-1
                "applicant_review_paused": False,  # Package 6A: not an owner or admin
            },
        )

    def test_j4_hiring_manager_reads_only(self):
        manager = member_client(self.acme, "hiring_manager")
        job = self.draft()
        self.assertEqual(manager.get("/organization/jobs").status_code, 200)
        self.assertEqual(manager.get(f"/organization/jobs/{job['id']}").status_code, 200)
        self.assertError(
            manager.post("/organization/jobs", complete_fields()), 403, "permission_denied"
        )
        self.assertError(
            manager.patch(
                f"/organization/jobs/{job['id']}", {"revision": job["revision"], "title": "x" * 5}
            ),
            403,
            "permission_denied",
        )
        self.assertError(self.publish(job, manager), 403, "permission_denied")
        self.assertError(
            manager.post(f"/organization/jobs/{job['id']}/close", {"revision": job["revision"]}),
            403,
            "permission_denied",
        )
        self.assertEqual(Job.objects.get(id=job["id"]).revision, job["revision"])

    def test_j5_mfa_required_on_every_employer_route(self):
        job = self.draft()
        user = make_user("owner-nomfa@example.test")
        add_member(user, self.acme, "owner")
        client = signed_in(user)
        path = f"/organization/jobs/{job['id']}"
        for response in (
            client.get("/organization/jobs"),
            client.post("/organization/jobs", complete_fields()),
            client.get(path),
            client.patch(path, {"revision": 1, "title": "Changed"}),
            client.post(f"{path}/publish", {"revision": 1}),
            client.post(f"{path}/close", {"revision": 1}),
        ):
            self.assertError(response, 403, "mfa_required")
        self.assertEqual(Job.objects.get(id=job["id"]).status, "draft")

    def test_anonymous_and_non_members(self):
        self.assertError(ApiClient().get("/organization/jobs"), 401, "not_authenticated")
        self.assertError(self.candidate.get("/organization/jobs"), 403, "permission_denied")
        admin = signed_in(make_user("admin@example.test", platform_admin=True))
        self.assertError(admin.get("/organization/jobs"), 403, "permission_denied")

    def test_csrf_required(self):
        response = self.owner.request("post", "/organization/jobs", complete_fields(), csrf=False)
        self.assertError(response, 403, "csrf_failed")


class TenantIsolationTests(JobTestCase):
    """J6: cross-tenant reads and writes."""

    def test_j6_cross_tenant_reads_and_writes_are_not_found(self):
        globex = verified_org("globex")
        other = member_client(globex, "owner")
        mine = self.draft()
        theirs = self.draft(other, title="Globex private role")
        path = f"/organization/jobs/{mine['id']}"
        self.assertError(other.get(path), 404, "not_found")
        self.assertError(other.patch(path, {"revision": 1, "title": "Hijack"}), 404, "not_found")
        self.assertError(other.post(f"{path}/publish", {"revision": 1}), 404, "not_found")
        self.assertError(other.post(f"{path}/close", {"revision": 1}), 404, "not_found")
        self.assertEqual(Job.objects.get(id=mine["id"]).title, "Synthetic Data Analyst")
        self.assertEqual(Job.objects.get(id=mine["id"]).status, "draft")
        ids = [j["id"] for j in self.owner.get("/organization/jobs").json()["jobs"]]
        self.assertEqual(ids, [mine["id"]])
        self.assertNotIn(theirs["id"], ids)

    def test_membership_removed_loses_access(self):
        job = self.draft()
        user = make_user("leaver@example.test")
        membership = add_member(user, self.acme, "admin")
        from apps.tenancy.testing import mfa_client

        client = mfa_client(user)
        self.assertEqual(client.get(f"/organization/jobs/{job['id']}").status_code, 200)
        membership.status = "removed"
        membership.save()
        self.assertError(client.get(f"/organization/jobs/{job['id']}"), 403, "permission_denied")


class TransitionTests(JobTestCase):
    """J7, J8."""

    def test_j7_stale_revision(self):
        job = self.draft()
        path = f"/organization/jobs/{job['id']}"
        self.assertEqual(
            self.owner.patch(path, {"revision": job["revision"], "title": "First"}).status_code,
            200,
        )
        self.assertError(
            self.owner.patch(path, {"revision": job["revision"], "title": "Second"}),
            409,
            "stale_revision",
        )
        self.assertError(self.publish(job), 409, "stale_revision")

    def test_j7_invalid_transitions(self):
        job = self.published()
        self.assertError(self.publish(job), 409, "invalid_transition")
        closed = self.owner.post(
            f"/organization/jobs/{job['id']}/close", {"revision": job["revision"]}
        ).json()
        path = f"/organization/jobs/{job['id']}"
        self.assertError(
            self.owner.patch(path, {"revision": closed["revision"], "title": "Again"}),
            409,
            "invalid_transition",
        )
        self.assertError(self.publish(closed), 409, "invalid_transition")
        self.assertError(
            self.owner.post(f"{path}/close", {"revision": closed["revision"]}),
            409,
            "invalid_transition",
        )

    def test_j8_close_hides_job_everywhere(self):
        job = self.published()
        self.assertIn(job["id"], self.visible_ids())
        response = self.owner.post(
            f"/organization/jobs/{job['id']}/close", {"revision": job["revision"]}
        )
        self.assertEqual(response.status_code, 200)
        closed = response.json()
        self.assertEqual(closed["status"], "closed")
        self.assertFalse(closed["visible"])
        self.assertIsNotNone(closed["closed_by"])
        self.assertNotIn(job["id"], self.visible_ids())
        self.assertError(self.candidate.get(f"/jobs/{job['id']}"), 404, "not_found")
        event = self.events("job.closed").get()
        self.assertEqual(event.metadata["changes"], {"status": ["published", "closed"]})

    def test_draft_can_be_discarded(self):
        job = self.draft()
        response = self.owner.post(
            f"/organization/jobs/{job['id']}/close", {"revision": job["revision"]}
        )
        self.assertEqual(response.json()["status"], "closed")
        self.assertIsNone(response.json()["published_at"])

    def test_updates_are_audited_with_field_names_only(self):
        job = self.published()
        self.owner.patch(
            f"/organization/jobs/{job['id']}",
            {"revision": job["revision"], "title": "Renamed role", "location_city": "Abu Dhabi"},
        )
        event = self.events("job.updated").get()
        self.assertEqual(event.metadata["changes"], ["location_city", "title"])
        self.assertNotIn("Renamed", str(event.metadata))


class VisibilityTests(JobTestCase):
    """R1 to R5."""

    def test_r1_expiry_boundary(self):
        job = self.published(expires_at=(timezone.now() + timedelta(hours=1)).isoformat())
        expires = Job.objects.get(id=job["id"]).expires_at
        cases = [
            (expires - timedelta(seconds=1), True),
            (expires, False),
            (expires + timedelta(seconds=1), False),
        ]
        for moment, visible in cases:
            with (
                self.subTest(moment=moment),
                mock.patch("django.utils.timezone.now", return_value=moment),
            ):
                self.assertEqual(job["id"] in self.visible_ids(), visible)
                status = self.candidate.get(f"/jobs/{job['id']}").status_code
                self.assertEqual(status, 200 if visible else 404)
                employer = self.owner.get(f"/organization/jobs/{job['id']}").json()
                self.assertEqual(employer["visible"], visible)
                self.assertEqual(
                    employer["effective_status"], "published" if visible else "expired"
                )
        # The stored status never changed: expiry is evaluated on read.
        self.assertEqual(Job.objects.get(id=job["id"]).status, "published")

    def test_r2_only_visible_jobs_listed(self):
        visible = self.published(title="Visible role")
        draft = self.draft(title="Draft role")
        closed = self.published(title="Closed role")
        self.owner.post(
            f"/organization/jobs/{closed['id']}/close", {"revision": closed["revision"]}
        )
        expired = self.published(title="Expired role")
        Job.objects.filter(id=expired["id"]).update(expires_at=timezone.now())
        revoked_org = verified_org("revoked")
        revoked_job = self.published(member_client(revoked_org, "owner"), title="Revoked")
        Organization.objects.filter(id=revoked_org.id).update(
            verification_status="unverified", verified_at=None, verified_by=None
        )
        suspended_org = verified_org("suspended")
        suspended_job = self.published(member_client(suspended_org, "owner"), title="Suspended")
        Organization.objects.filter(id=suspended_org.id).update(status="suspended")

        self.assertEqual(self.visible_ids(), [visible["id"]])
        for hidden in (draft, closed, expired, revoked_job, suspended_job):
            self.assertError(self.candidate.get(f"/jobs/{hidden['id']}"), 404, "not_found")
        self.assertError(
            self.candidate.get("/jobs/00000000-0000-0000-0000-000000000000"), 404, "not_found"
        )

    def test_r3_no_private_fields(self):
        job = self.published()
        listed = self.candidate.get("/jobs").json()["jobs"][0]
        detail = self.candidate.get(f"/jobs/{job['id']}").json()
        for body in (listed, detail):
            self.assertEqual(set(body), PUBLIC_KEYS)
            self.assertEqual(set(body["organization"]), {"name"})
            text = str(body)
            for private in (
                "REQ-PRIVATE-001",
                str(self.acme.id),
                "acme",  # slug
                "owner-acme@example.test",
                "Owner-Acme",
                "revision",
                "verified",
            ):
                self.assertNotIn(private, text)

    def test_r4_read_permissions(self):
        # Anonymous reads follow PUBLIC_JOBS_ENABLED (launch preparation); with it off,
        # the Package 5A rule holds. With it on: test_public_browsing.py.
        with override_settings(PUBLIC_JOBS_ENABLED=False):
            self.assertError(ApiClient().get("/jobs"), 401, "not_authenticated")
        self.assertError(self.owner.get("/jobs"), 403, "not_candidate")
        admin = signed_in(make_user("admin@example.test", platform_admin=True))
        self.assertError(admin.get("/jobs"), 403, "not_candidate")
        self.assertError(self.candidate.get("/jobs?page=0"), 400, "invalid_request")
        self.assertError(self.candidate.get("/jobs?page=x"), 400, "invalid_request")

    def test_r4_writes_not_allowed_on_read_endpoints(self):
        job = self.published()
        self.assertEqual(self.candidate.post("/jobs", {}).status_code, 405)
        self.assertEqual(self.candidate.patch(f"/jobs/{job['id']}", {}).status_code, 405)

    def test_r5_extending_expiry_makes_expired_job_visible_again(self):
        job = self.published()
        Job.objects.filter(id=job["id"]).update(expires_at=timezone.now() - timedelta(minutes=1))
        current = self.owner.get(f"/organization/jobs/{job['id']}").json()
        self.assertEqual(current["effective_status"], "expired")
        self.assertNotIn(job["id"], self.visible_ids())
        response = self.owner.patch(
            f"/organization/jobs/{job['id']}",
            {
                "revision": current["revision"],
                "expires_at": (timezone.now() + timedelta(days=10)).isoformat(),
            },
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(response.json()["visible"])
        self.assertIn(job["id"], self.visible_ids())
        self.assertEqual(self.events("job.updated").get().metadata["changes"], ["expires_at"])

    def test_pagination(self):
        for n in range(21):
            Job.objects.create(
                organization=self.acme,
                status="published",
                title=f"Role {n}",
                published_at=timezone.now() - timedelta(minutes=n),
                expires_at=timezone.now() + timedelta(days=1),
            )
        first = self.candidate.get("/jobs").json()
        self.assertEqual(len(first["jobs"]), 20)
        self.assertTrue(first["has_next"])
        self.assertEqual(first["jobs"][0]["title"], "Role 0")
        second = self.candidate.get("/jobs?page=2").json()
        self.assertEqual([j["title"] for j in second["jobs"]], ["Role 20"])
        self.assertFalse(second["has_next"])


class OptionsTests(JobTestCase):
    def test_options_for_members_only(self):
        body = self.owner.get("/organization/jobs/options").json()
        self.assertIn({"code": "AE", "name": "United Arab Emirates"}, body["countries"])
        self.assertTrue(any(c["code"] == "AED" for c in body["currencies"]))
        self.assertError(self.candidate.get("/organization/jobs/options"), 403, "permission_denied")


class ReviewFixTests(JobTestCase):
    """Independent review of PR #13."""

    def test_failed_audit_write_leaves_no_draft(self):
        # Finding 1: the draft and its job.created event commit together or not at all.
        with (
            mock.patch("apps.jobs.services.record", side_effect=RuntimeError("audit down")),
            self.assertLogs("apps.core.errors", level="ERROR"),
        ):
            response = self.owner.post("/organization/jobs", complete_fields())
        self.assertError(response, 500, "server_error")
        self.assertFalse(Job.objects.exists())
        self.assertFalse(self.events("job.created").exists())
        # The next attempt still works and is audited.
        self.draft()
        self.assertEqual(Job.objects.count(), 1)
        self.assertEqual(self.events("job.created").count(), 1)

    def test_page_parameter_is_parsed_safely(self):
        # Finding 2: "²" passes str.isdigit() but int() rejects it.
        for raw in ("²", "١٢", "0", "1001", "-1", "+1", " 1", "1.0", "", "x", "9" * 50):
            with self.subTest(page=raw):
                body = self.assertError(
                    self.candidate.get("/jobs", QUERY_STRING=urlencode({"page": raw})),
                    400,
                    "invalid_request",
                )
                self.assertEqual(
                    body["error"]["fields"], {"page": ["Use a page number from 1 to 1000."]}
                )
        for raw, page in (("1", 1), ("1000", 1000), ("01", 1)):
            with self.subTest(page=raw):
                response = self.candidate.get("/jobs", QUERY_STRING=urlencode({"page": raw}))
                self.assertEqual(response.status_code, 200, response.content)
                self.assertEqual(response.json()["page"], page)
        self.assertEqual(self.candidate.get("/jobs").json()["page"], 1)  # default
