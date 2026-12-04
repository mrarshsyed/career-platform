"""Only an explicit platform_admin with MFA reaches platform administration."""

from __future__ import annotations

from apps.core.testing import ApiClient, ApiTestCase
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in


class PlatformAdminAccessTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.acme = make_org("acme")
        make_org("globex", status="suspended")
        self.owner = make_user("owner@acme.test")
        add_member(self.owner, self.acme, "owner")

    def test_anonymous(self):
        self.assertError(ApiClient().get("/admin/organizations"), 401, "not_authenticated")

    def test_candidate_denied(self):
        client = signed_in(make_user("cand@example.test", candidate=True))
        self.assertError(client.get("/admin/organizations"), 403, "permission_denied")
        self.assertFalse(client.get("/me").json()["access"]["admin"])

    def test_employer_owner_with_mfa_denied(self):
        client = mfa_client(self.owner)
        self.assertError(client.get("/admin/organizations"), 403, "permission_denied")
        self.assertFalse(client.get("/me").json()["access"]["admin"])

    def test_platform_admin_needs_mfa(self):
        admin = make_user("admin@platform.test", platform_admin=True)
        client = signed_in(admin)
        me = client.get("/me").json()
        self.assertEqual(me["platform_role"], "platform_admin")
        self.assertEqual(me["mfa"]["required"], True)
        self.assertFalse(me["access"]["admin"])
        self.assertError(client.get("/admin/organizations"), 403, "mfa_required")

    def test_platform_admin_with_mfa_allowed(self):
        admin = make_user("admin@platform.test", platform_admin=True)
        client = mfa_client(admin)
        me = client.get("/me").json()
        self.assertTrue(me["access"]["admin"])
        self.assertFalse(me["access"]["employer"])  # platform role grants no tenant access
        body = client.get("/admin/organizations").json()
        self.assertEqual([o["slug"] for o in body["organizations"]], ["globex", "acme"])
        acme = body["organizations"][1]
        self.assertEqual(acme["member_count"], 1)
        self.assertEqual(acme["status"], "active")
        # ...and no organization data through the employer API.
        self.assertError(client.get("/organization/members"), 403, "permission_denied")

    def test_revoked_platform_role_denied_next_request(self):
        admin = make_user("admin@platform.test", platform_admin=True)
        client = mfa_client(admin)
        admin.platform_role = ""
        admin.save()
        self.assertError(client.get("/admin/organizations"), 403, "permission_denied")
