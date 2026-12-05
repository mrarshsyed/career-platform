"""Synthetic catalogue test helpers (DEC-6B-11: no real catalogue content)."""

from __future__ import annotations

from apps.core.testing import ApiTestCase
from apps.tenancy.testing import grant_manage_catalogue, make_user, mfa_client

BASE = "/admin/catalogue"


class CatalogueTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.admin_user = grant_manage_catalogue(
            make_user("curator@example.test", platform_admin=True)
        )
        self.admin = mfa_client(self.admin_user)

    def create(self, kind, name, aliases=None, description="", client=None):
        body = {"name": name, "description": description}
        if aliases is not None:
            body["aliases"] = aliases
        return (client or self.admin).post(f"{BASE}/{kind}", body)

    def created(self, kind, name, aliases=None, description="") -> dict:
        response = self.create(kind, name, aliases, description)
        self.assertEqual(response.status_code, 201, response.content)
        return response.json()

    def action(self, kind, entry, action, client=None):
        return (client or self.admin).post(
            f"{BASE}/{kind}/{entry['id']}/{action}", {"revision": entry["revision"]}
        )

    def approved(self, kind, name, aliases=None) -> dict:
        entry = self.created(kind, name, aliases)
        response = self.action(kind, entry, "approve")
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def link(self, occupation, skill, basis="Synthetic basis: test fixture only.", client=None):
        return (client or self.admin).post(
            f"{BASE}/links",
            {"occupation_id": occupation["id"], "skill_id": skill["id"], "basis": basis},
        )

    def link_action(self, link, action, client=None):
        return (client or self.admin).post(
            f"{BASE}/links/{link['id']}/{action}", {"revision": link["revision"]}
        )
