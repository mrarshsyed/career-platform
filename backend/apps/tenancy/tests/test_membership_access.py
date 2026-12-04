"""Roles, suspension and removal take effect on the next request; candidates stay private."""

from __future__ import annotations

from apps.audit.models import AuditEvent
from apps.core.testing import ApiTestCase
from apps.tenancy.models import Membership
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in


class MembershipAccessTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = make_org("acme")
        self.owner = make_user("owner@acme.test")
        self.admin = make_user("admin@acme.test")
        self.recruiter = make_user("recruiter@acme.test")
        self.m_owner = add_member(self.owner, self.org, "owner")
        self.m_admin = add_member(self.admin, self.org, "admin")
        self.m_recruiter = add_member(self.recruiter, self.org, "recruiter")

    def test_suspended_membership_loses_access_on_next_request(self):
        recruiter = mfa_client(self.recruiter)
        self.assertEqual(recruiter.get("/organization/members").status_code, 200)
        owner = mfa_client(self.owner)
        response = owner.patch(
            f"/organization/members/{self.m_recruiter.id}", {"status": "suspended"}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "suspended")
        self.assertError(recruiter.get("/organization/members"), 403, "permission_denied")
        me = recruiter.get("/me").json()
        self.assertFalse(me["access"]["employer"])
        self.assertEqual(me["memberships"], [])
        event = AuditEvent.objects.get(event_type="membership.updated")
        self.assertEqual(event.actor, self.owner)
        self.assertEqual(event.target_user, self.recruiter)
        self.assertEqual(event.organization, self.org)
        self.assertEqual(event.metadata, {"changes": {"status": ["active", "suspended"]}})
        self.assertTrue(event.request_id)

    def test_removed_membership_loses_access_on_next_request(self):
        recruiter = mfa_client(self.recruiter)
        Membership.objects.filter(id=self.m_recruiter.id).update(status="removed")
        self.assertError(
            recruiter.get(f"/organization/members/{self.m_owner.id}"), 403, "permission_denied"
        )
        self.assertError(
            recruiter.put("/session/organization", {"organization_id": str(self.org.id)}),
            403,
            "permission_denied",
        )

    def test_suspended_organization_loses_access(self):
        recruiter = mfa_client(self.recruiter)
        self.org.status = "suspended"
        self.org.save()
        self.assertError(recruiter.get("/organization/members"), 403, "permission_denied")

    def test_stale_selection_cleared_when_other_membership_remains(self):
        other = make_org("globex")
        add_member(self.recruiter, other, "recruiter")
        recruiter = mfa_client(self.recruiter)
        recruiter.put("/session/organization", {"organization_id": str(self.org.id)})
        Membership.objects.filter(id=self.m_recruiter.id).update(status="suspended")
        self.assertError(recruiter.get("/organization/members"), 403, "no_active_organization")
        self.assertIsNone(recruiter.get("/session/organization").json()["active_organization"])

    def test_role_rules(self):
        recruiter = mfa_client(self.recruiter)
        self.assertError(
            recruiter.patch(f"/organization/members/{self.m_admin.id}", {"role": "recruiter"}),
            403,
            "permission_denied",
        )
        admin = mfa_client(self.admin)
        self.assertError(
            admin.patch(f"/organization/members/{self.m_owner.id}", {"status": "suspended"}),
            403,
            "permission_denied",
        )
        self.assertError(
            admin.patch(f"/organization/members/{self.m_recruiter.id}", {"role": "owner"}),
            403,
            "permission_denied",
        )
        self.assertError(
            admin.patch(f"/organization/members/{self.m_admin.id}", {"role": "recruiter"}),
            403,
            "permission_denied",
        )
        response = admin.patch(
            f"/organization/members/{self.m_recruiter.id}", {"role": "hiring_manager"}
        )
        self.assertEqual(response.json()["role"], "hiring_manager")

    def test_invalid_values_rejected(self):
        owner = mfa_client(self.owner)
        url = f"/organization/members/{self.m_recruiter.id}"
        self.assertError(owner.patch(url, {"role": "superuser"}), 400, "invalid_request")
        self.assertError(owner.patch(url, {}), 400, "invalid_request")
        self.assertError(owner.patch(url, {"user": str(self.owner.id)}), 400, "invalid_request")

    def test_owner_rules_and_last_owner_guard(self):
        second_owner = make_user("owner2@acme.test")
        m_second = add_member(second_owner, self.org, "owner")
        owner = mfa_client(self.owner)
        # Owners cannot change their own membership (so they cannot orphan the org).
        self.assertError(
            owner.patch(f"/organization/members/{self.m_owner.id}", {"role": "admin"}),
            403,
            "permission_denied",
        )
        # An owner may demote another owner while an active owner remains (the caller).
        response = owner.patch(f"/organization/members/{m_second.id}", {"role": "admin"})
        self.assertEqual(response.status_code, 200)

    def test_last_owner_guard_invariant(self):
        from apps.tenancy.views import MemberDetailView

        guard = MemberDetailView._removes_last_owner
        self.assertTrue(guard(self.m_owner, "admin", "active"))
        self.assertTrue(guard(self.m_owner, "owner", "removed"))
        self.assertFalse(guard(self.m_owner, "owner", "active"))
        self.assertFalse(guard(self.m_admin, "recruiter", "active"))
        add_member(make_user("owner2@acme.test"), self.org, "owner")
        self.assertFalse(guard(self.m_owner, "admin", "active"))

    def test_candidate_private_data_not_reachable_by_employer(self):
        candidate = make_user("cand@example.test", candidate=True)
        owner = mfa_client(self.owner)
        body = owner.get("/organization/members").json()
        self.assertNotIn("cand@example.test", {m["user"]["email"] for m in body["members"]})
        # No endpoint takes a user id; guessing a candidate's id as a membership id fails.
        self.assertError(owner.get(f"/organization/members/{candidate.id}"), 404, "not_found")
        # A candidate cannot use employer endpoints either.
        cand = signed_in(candidate)
        self.assertError(cand.get("/organization/members"), 403, "permission_denied")
        self.assertError(cand.get("/session/organization"), 403, "permission_denied")
