"""Acceptance: one tenant cannot list, read or modify another tenant's records."""

from __future__ import annotations

import uuid

from apps.audit.models import AuditEvent
from apps.core.testing import ApiTestCase
from apps.tenancy.models import Membership
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client


class TwoTenantIsolationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.acme = make_org("acme")
        self.globex = make_org("globex")
        self.acme_owner = make_user("owner@acme.test")
        self.acme_recruiter = make_user("recruiter@acme.test")
        self.globex_owner = make_user("owner@globex.test")
        self.globex_recruiter = make_user("recruiter@globex.test")
        self.m_acme_owner = add_member(self.acme_owner, self.acme, "owner")
        self.m_acme_recruiter = add_member(self.acme_recruiter, self.acme, "recruiter")
        self.m_globex_owner = add_member(self.globex_owner, self.globex, "owner")
        self.m_globex_recruiter = add_member(self.globex_recruiter, self.globex, "recruiter")
        self.client_ = mfa_client(self.acme_owner)

    def test_list_contains_only_own_tenant(self):
        body = self.client_.get("/organization/members").json()
        self.assertEqual(body["organization"]["slug"], "acme")
        ids = {m["id"] for m in body["members"]}
        self.assertEqual(ids, {str(self.m_acme_owner.id), str(self.m_acme_recruiter.id)})
        emails = {m["user"]["email"] for m in body["members"]}
        self.assertNotIn("owner@globex.test", emails)

    def test_query_parameters_cannot_switch_tenant(self):
        for query in (f"?organization_id={self.globex.id}", f"?organization={self.globex.slug}"):
            body = self.client_.get(f"/organization/members{query}").json()
            self.assertEqual(body["organization"]["slug"], "acme")

    def test_cannot_read_other_tenant_record(self):
        response = self.client_.get(f"/organization/members/{self.m_globex_recruiter.id}")
        body = self.assertError(response, 404, "not_found")
        unknown = self.client_.get(f"/organization/members/{uuid.uuid4()}").json()
        # Indistinguishable from a record that does not exist.
        self.assertEqual(body["error"]["message"], unknown["error"]["message"])

    def test_cannot_modify_other_tenant_record(self):
        response = self.client_.patch(
            f"/organization/members/{self.m_globex_recruiter.id}", {"status": "removed"}
        )
        self.assertError(response, 404, "not_found")
        self.m_globex_recruiter.refresh_from_db()
        self.assertEqual(self.m_globex_recruiter.status, "active")

    def test_organization_id_in_body_is_rejected(self):
        response = self.client_.patch(
            f"/organization/members/{self.m_acme_recruiter.id}",
            {"status": "suspended", "organization_id": str(self.globex.id)},
        )
        body = self.assertError(response, 400, "invalid_request")
        self.assertIn("organization_id", body["error"]["fields"])
        self.m_acme_recruiter.refresh_from_db()
        self.assertEqual(self.m_acme_recruiter.status, "active")

    def test_cannot_select_other_tenant_as_active_organization(self):
        response = self.client_.put(
            "/session/organization", {"organization_id": str(self.globex.id)}
        )
        not_member = self.assertError(response, 404, "not_found")
        unknown = self.client_.put("/session/organization", {"organization_id": str(uuid.uuid4())})
        self.assertEqual(not_member["error"]["message"], unknown.json()["error"]["message"])
        # The active organization is unchanged.
        context = self.client_.get("/session/organization").json()
        self.assertEqual(context["active_organization"]["slug"], "acme")

    def test_tampered_session_value_does_not_grant_access(self):
        # Even if the stored selection pointed at another tenant, it is re-validated.
        session = self.client_.http.session
        session["cp_active_organization"] = str(self.globex.id)
        session.save()
        self.assertError(self.client_.get("/organization/members"), 403, "no_active_organization")
        self.assertIsNone(self.client_.get("/session/organization").json()["active_organization"])

    def test_both_tenants_isolated_symmetrically(self):
        globex = mfa_client(self.globex_owner)
        self.assertError(
            globex.get(f"/organization/members/{self.m_acme_recruiter.id}"), 404, "not_found"
        )
        self.assertError(
            globex.patch(f"/organization/members/{self.m_acme_recruiter.id}", {"role": "admin"}),
            404,
            "not_found",
        )
        own = globex.get(f"/organization/members/{self.m_globex_recruiter.id}")
        self.assertEqual(own.status_code, 200)

    def test_user_in_two_orgs_sees_only_the_active_one(self):
        add_member(self.acme_recruiter, self.globex, "recruiter")
        client = mfa_client(self.acme_recruiter)
        # Two memberships: nothing is selected automatically.
        self.assertError(client.get("/organization/members"), 403, "no_active_organization")
        client.put("/session/organization", {"organization_id": str(self.globex.id)})
        body = client.get("/organization/members").json()
        self.assertEqual(body["organization"]["slug"], "globex")
        self.assertNotIn(str(self.m_acme_owner.id), {m["id"] for m in body["members"]})
        self.assertError(
            client.get(f"/organization/members/{self.m_acme_owner.id}"), 404, "not_found"
        )

    def test_no_audit_or_change_on_rejected_cross_tenant_writes(self):
        self.client_.patch(f"/organization/members/{self.m_globex_owner.id}", {"role": "admin"})
        self.assertFalse(AuditEvent.objects.filter(event_type="membership.updated").exists())
        self.assertEqual(Membership.objects.get(id=self.m_globex_owner.id).role, "owner")
