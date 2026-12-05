"""V1 to V4: manual employer verification by platform administrators."""

from __future__ import annotations

from apps.audit.models import AuditEvent
from apps.core.testing import ApiClient, ApiTestCase
from apps.jobs.tests.helpers import candidate_client, complete_fields, member_client
from apps.tenancy.models import Organization
from apps.tenancy.testing import (
    add_member,
    grant_verify_employers,
    make_org,
    make_user,
    mfa_client,
    signed_in,
)


class VerificationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = make_org("acme")
        self.admin_user = grant_verify_employers(
            make_user("admin@example.test", platform_admin=True)
        )
        self.admin = mfa_client(self.admin_user)

    def url(self, org=None):
        return f"/admin/organizations/{(org or self.org).id}/verification"

    def test_v1_verify_records_who_and_when(self):
        response = self.admin.post(self.url(), {"action": "verify"})
        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()
        self.assertEqual(body["verification_status"], "verified")
        self.assertEqual(body["verified_by"], {"id": str(self.admin_user.id), "full_name": "Admin"})
        self.assertIsNotNone(body["verified_at"])
        self.org.refresh_from_db()
        self.assertEqual(self.org.verified_by, self.admin_user)
        event = AuditEvent.objects.get(event_type="organization.verified")
        self.assertEqual(event.actor, self.admin_user)
        self.assertEqual(event.organization, self.org)
        listed = self.admin.get("/admin/organizations").json()["organizations"][0]
        self.assertEqual(listed["verification_status"], "verified")

    def test_v2_revoke_hides_published_jobs(self):
        self.admin.post(self.url(), {"action": "verify"})
        owner = member_client(self.org, "owner")
        job = owner.post("/organization/jobs", complete_fields()).json()
        job = owner.post(
            f"/organization/jobs/{job['id']}/publish", {"revision": job["revision"]}
        ).json()
        candidate = candidate_client()
        self.assertEqual(candidate.get(f"/jobs/{job['id']}").status_code, 200)

        response = self.admin.post(self.url(), {"action": "revoke"})
        self.assertEqual(response.json()["verification_status"], "unverified")
        self.assertIsNone(response.json()["verified_by"])
        self.assertError(candidate.get(f"/jobs/{job['id']}"), 404, "not_found")
        self.assertEqual(candidate.get("/jobs").json()["jobs"], [])
        self.assertFalse(owner.get(f"/organization/jobs/{job['id']}").json()["visible"])
        self.assertTrue(
            AuditEvent.objects.filter(event_type="organization.verification_revoked").exists()
        )

    def test_v3_invalid_transitions(self):
        self.assertError(
            self.admin.post(self.url(), {"action": "revoke"}), 409, "invalid_transition"
        )
        self.admin.post(self.url(), {"action": "verify"})
        self.assertError(
            self.admin.post(self.url(), {"action": "verify"}), 409, "invalid_transition"
        )
        self.assertError(
            self.admin.post(
                "/admin/organizations/00000000-0000-0000-0000-000000000000/verification",
                {"action": "verify"},
            ),
            404,
            "not_found",
        )
        self.assertError(self.admin.post(self.url(), {"action": "approve"}), 400, "invalid_request")

    def test_v4_only_platform_admins_with_mfa(self):
        no_mfa = signed_in(
            grant_verify_employers(make_user("admin2@example.test", platform_admin=True))
        )
        self.assertError(no_mfa.post(self.url(), {"action": "verify"}), 403, "mfa_required")
        owner = make_user("owner@example.test")
        add_member(owner, self.org, "owner")
        self.assertError(
            mfa_client(owner).post(self.url(), {"action": "verify"}), 403, "permission_denied"
        )
        self.assertError(
            candidate_client().post(self.url(), {"action": "verify"}), 403, "permission_denied"
        )
        self.assertError(
            ApiClient().post(self.url(), {"action": "verify"}), 401, "not_authenticated"
        )
        self.org.refresh_from_db()
        self.assertEqual(self.org.verification_status, Organization.Verification.UNVERIFIED)
        self.assertFalse(AuditEvent.objects.filter(event_type="organization.verified").exists())

    def test_database_requires_verifier_and_time(self):
        from django.db import IntegrityError, transaction

        with self.assertRaises(IntegrityError), transaction.atomic():
            Organization.objects.filter(id=self.org.id).update(verification_status="verified")
