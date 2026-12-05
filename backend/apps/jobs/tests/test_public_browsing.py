"""Launch preparation: anonymous job browsing and the return-to-job link
(docs/launch/PUBLIC_JOURNEYS.md, acceptance PJ1 to PJ6)."""

from __future__ import annotations

from unittest import mock
from urllib.parse import parse_qs, urlsplit

from django.core import mail
from django.test import override_settings
from django.utils import timezone
from rest_framework.throttling import SimpleRateThrottle

from apps.core.testing import ApiClient, run_email_dispatcher
from apps.identity.models import User
from apps.jobs.models import Job, JobModerationHold
from apps.tenancy.models import Organization
from apps.tenancy.testing import make_user, signed_in

from .helpers import member_client, verified_org
from .test_jobs import PUBLIC_KEYS, JobTestCase

ANONYMOUS_KEYS = PUBLIC_KEYS - {"comparison", "application"}
EMAIL = "visitor@example.test"


class AnonymousBrowsingTests(JobTestCase):
    def hidden_jobs(self) -> list[dict]:
        draft = self.draft(title="Draft role")
        closed = self.published(title="Closed role")
        self.owner.post(
            f"/organization/jobs/{closed['id']}/close", {"revision": closed["revision"]}
        )
        expired = self.published(title="Expired role")
        Job.objects.filter(id=expired["id"]).update(expires_at=timezone.now())
        held = self.published(title="Held role")
        moderator = make_user("moderator@example.test", platform_admin=True)
        JobModerationHold.objects.create(job_id=held["id"], reason="x", placed_by=moderator)
        unverified_org = verified_org("revoked")
        unverified = self.published(member_client(unverified_org, "owner"), title="Unverified")
        Organization.objects.filter(id=unverified_org.id).update(
            verification_status="unverified", verified_at=None, verified_by=None
        )
        inactive_org = verified_org("suspended")
        inactive = self.published(member_client(inactive_org, "owner"), title="Inactive")
        Organization.objects.filter(id=inactive_org.id).update(status="suspended")
        return [draft, closed, expired, held, unverified, inactive]

    def test_pj1_visitor_sees_only_visible_jobs_by_list_and_direct_link(self):
        visible = self.published(title="Visible role")
        hidden = self.hidden_jobs()
        visitor = ApiClient()
        listed = visitor.get("/jobs")
        self.assertEqual(listed.status_code, 200, listed.content)
        self.assertEqual([j["id"] for j in listed.json()["jobs"]], [visible["id"]])
        self.assertEqual(visitor.get(f"/jobs/{visible['id']}").status_code, 200)
        for job in hidden:
            with self.subTest(title=job["title"]):
                self.assertError(visitor.get(f"/jobs/{job['id']}"), 404, "not_found")

    def test_pj2_visitor_gets_public_fields_only(self):
        job = self.published()
        visitor = ApiClient()
        listed = visitor.get("/jobs").json()["jobs"][0]
        detail = visitor.get(f"/jobs/{job['id']}").json()
        for body in (listed, detail):
            self.assertEqual(set(body), ANONYMOUS_KEYS)
            self.assertEqual(set(body["organization"]), {"name"})
            text = str(body)
            for private in ("REQ-PRIVATE-001", str(self.acme.id), "revision", "verified"):
                self.assertNotIn(private, text)
        # A signed-in candidate still receives the comparison and application status.
        self.assertEqual(set(self.candidate.get(f"/jobs/{job['id']}").json()), PUBLIC_KEYS)

    def test_pj3_status_endpoint_reports_the_switch(self):
        self.assertEqual(ApiClient().get("/jobs/public-status").json(), {"open": True})
        with override_settings(PUBLIC_JOBS_ENABLED=False):
            self.assertEqual(ApiClient().get("/jobs/public-status").json(), {"open": False})

    @override_settings(PUBLIC_JOBS_ENABLED=False)
    def test_pj3_switch_off_refuses_visitors_only(self):
        job = self.published()
        self.assertError(ApiClient().get("/jobs"), 401, "not_authenticated")
        self.assertError(ApiClient().get(f"/jobs/{job['id']}"), 401, "not_authenticated")
        self.assertEqual(self.candidate.get("/jobs").status_code, 200)

    def test_pj4_other_accounts_and_writes_unchanged(self):
        job = self.published()
        self.assertError(self.owner.get("/jobs"), 403, "not_candidate")
        admin = signed_in(make_user("admin@example.test", platform_admin=True))
        self.assertError(admin.get("/jobs"), 403, "not_candidate")
        visitor = ApiClient()
        self.assertIn(visitor.post("/jobs", {}).status_code, (401, 403, 405))
        # Applying still needs a verified candidate account.
        self.assertError(
            visitor.get(f"/jobs/{job['id']}/application-preview"), 401, "not_authenticated"
        )
        self.assertError(
            visitor.post(f"/jobs/{job['id']}/applications", {}), 401, "not_authenticated"
        )

    @mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"jobs_read_anon": "2/hour"})
    def test_pj5_visitor_reads_are_rate_limited_per_client(self):
        visitor = ApiClient()
        self.assertEqual(visitor.get("/jobs").status_code, 200)
        self.assertEqual(visitor.get("/jobs").status_code, 200)
        self.assertError(visitor.get("/jobs"), 429, "throttled")


class ReturnToJobTests(JobTestCase):
    def register(self, **extra):
        response = ApiClient().post(
            "/auth/register", {"email": EMAIL, "full_name": "Visitor", **extra}
        )
        self.assertEqual(response.status_code, 202, response.content)
        run_email_dispatcher()
        return mail.outbox[-1].body

    @staticmethod
    def link_query(body: str) -> dict:
        url = next(word for word in body.split() if "/verify-email?" in word)
        return parse_qs(urlsplit(url).query)

    def test_pj6_verification_link_returns_to_the_visible_job(self):
        job = self.published()
        query = self.link_query(self.register(job=job["id"]))
        self.assertEqual(query["next"], [f"/career/opportunities/{job['id']}"])
        self.assertTrue(User.objects.filter(email=EMAIL).exists())

    def test_pj6_hidden_or_unknown_job_is_ignored_without_a_different_response(self):
        draft = self.draft()
        for job_id in (draft["id"], "00000000-0000-0000-0000-000000000000"):
            with self.subTest(job=job_id):
                User.objects.filter(email=EMAIL).delete()
                mail.outbox.clear()
                query = self.link_query(self.register(job=job_id))
                self.assertNotIn("next", query)

    def test_pj6_registration_without_a_job_is_unchanged(self):
        self.assertNotIn("next", self.link_query(self.register()))

    def test_pj6_invalid_job_value_is_a_validation_error(self):
        response = ApiClient().post(
            "/auth/register", {"email": EMAIL, "full_name": "Visitor", "job": "not-a-uuid"}
        )
        self.assertError(response, 400, "invalid_request")
