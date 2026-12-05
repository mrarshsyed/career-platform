"""Package 6B L1 and R1: occupation-to-skill links and the approved read interface."""

from __future__ import annotations

from django.db import IntegrityError, transaction

from apps.audit.models import AuditEvent
from apps.catalogue import published
from apps.catalogue.models import OccupationSkillLink

from .helpers import BASE, CatalogueTestCase


class LinkTests(CatalogueTestCase):
    def setUp(self):
        super().setUp()
        self.occupation = self.approved("occupations", "Synthetic Technician")
        self.skill = self.approved("skills", "Synthetic Soldering")

    def test_l1_basis_is_required_before_approval(self):
        link = self.link(self.occupation, self.skill, basis="   ").json()
        self.assertEqual((link["status"], link["basis"]), ("draft", ""))
        body = self.assertError(self.link_action(link, "approve"), 400, "basis_required")
        self.assertIn("basis", body["error"]["fields"])
        patched = self.admin.patch(
            f"{BASE}/links/{link['id']}",
            {"revision": link["revision"], "basis": "Synthetic basis: written for this test."},
        ).json()
        approved = self.link_action(patched, "approve").json()
        self.assertEqual(approved["status"], "approved")
        self.assertEqual(approved["approved_by"]["id"], str(self.admin_user.id))
        # The basis of an approved link cannot be cleared.
        self.assertError(
            self.admin.patch(
                f"{BASE}/links/{link['id']}", {"revision": approved["revision"], "basis": " "}
            ),
            400,
            "basis_required",
        )
        events = [
            h["event"] for h in self.admin.get(f"{BASE}/links/{link['id']}").json()["history"]
        ]
        self.assertEqual(events, ["approved", "updated", "created"])
        audit = AuditEvent.objects.get(event_type="catalogue.link.approved")
        self.assertEqual(audit.metadata["occupation_id"], self.occupation["id"])
        self.assertEqual(audit.metadata["skill_id"], self.skill["id"])

    def test_l1_database_requires_basis_for_approved_links(self):
        link = OccupationSkillLink.objects.get(
            pk=self.link(self.occupation, self.skill, "").json()["id"]
        )
        link.status = "approved"
        with self.assertRaises(IntegrityError), transaction.atomic():
            link.save()

    def test_l1_ends_must_be_approved(self):
        draft_skill = self.created("skills", "Synthetic Draft Skill")
        link = self.link(self.occupation, draft_skill).json()
        self.assertError(self.link_action(link, "approve"), 409, "entry_not_approved")
        self.action("skills", draft_skill, "approve")
        self.assertEqual(self.link_action(link, "approve").json()["status"], "approved")

    def test_l1_duplicates_and_retired_entries(self):
        first = self.link(self.occupation, self.skill).json()
        self.assertError(self.link(self.occupation, self.skill), 409, "duplicate_link")
        self.link_action(first, "retire")
        # Once retired, the pair can be linked again; the retired link stays in history.
        second = self.link(self.occupation, self.skill)
        self.assertEqual(second.status_code, 201)
        retired_skill = self.approved("skills", "Synthetic Gone")
        self.action("skills", retired_skill, "retire")
        self.assertError(self.link(self.occupation, retired_skill), 409, "entry_retired")
        self.assertEqual(
            self.admin.post(
                f"{BASE}/links",
                {"occupation_id": self.occupation["id"], "skill_id": self.occupation["id"]},
            ).status_code,
            404,
        )

    def test_l1_retiring_an_entry_retires_its_open_links(self):
        other = self.approved("skills", "Synthetic Wiring")
        a = self.link(self.occupation, self.skill).json()
        a = self.link_action(a, "approve").json()
        b = self.link(self.occupation, other, basis="").json()
        occupation = self.admin.get(f"{BASE}/occupations/{self.occupation['id']}").json()
        self.action("occupations", occupation, "retire")
        statuses = {
            lk["id"]: lk["status"]
            for lk in self.admin.get(f"{BASE}/links?occupation_id={self.occupation['id']}").json()[
                "items"
            ]
        }
        self.assertEqual(statuses, {a["id"]: "retired", b["id"]: "retired"})
        cascaded = AuditEvent.objects.filter(
            event_type="catalogue.link.retired", metadata__reason="entry_retired"
        )
        self.assertEqual(cascaded.count(), 2)
        self.assertEqual(
            {(e.metadata["from_status"], e.metadata["to_status"]) for e in cascaded},
            {("approved", "retired"), ("draft", "retired")},
        )
        # Retired links are read-only.
        retired = self.admin.get(f"{BASE}/links/{a['id']}").json()
        self.assertError(
            self.admin.patch(
                f"{BASE}/links/{a['id']}", {"revision": retired["revision"], "basis": "x"}
            ),
            409,
            "invalid_transition",
        )

    def test_link_list_filters(self):
        link = self.link(self.occupation, self.skill).json()
        self.assertEqual(
            [
                i["id"]
                for i in self.admin.get(
                    f"{BASE}/links?skill_id={self.skill['id']}&status=draft"
                ).json()["items"]
            ],
            [link["id"]],
        )
        self.assertEqual(self.admin.get(f"{BASE}/links?status=approved").json()["items"], [])
        self.assertError(self.admin.get(f"{BASE}/links?skill_id=nope"), 400, "invalid_request")


class ReadInterfaceTests(CatalogueTestCase):
    def test_r1_only_approved_entries_and_links(self):
        occupation = self.approved("occupations", "Synthetic Nurse Aide", ["Synth Aide"])
        draft_occupation = self.created("occupations", "Synthetic Draft Role", ["Draft Alias"])
        retired_occupation = self.approved("occupations", "Synthetic Old Role")
        self.action("occupations", retired_occupation, "retire")

        skill = self.approved("skills", "Synthetic Triage")
        draft_skill = self.created("skills", "Synthetic Pending Skill")
        retired_skill = self.approved("skills", "Synthetic Old Skill")

        approved_link = self.link_action(self.link(occupation, skill).json(), "approve").json()
        self.link(occupation, draft_skill)  # draft link to a draft skill
        old_link = self.link_action(self.link(occupation, retired_skill).json(), "approve").json()
        self.link(draft_occupation, skill)  # draft link from a draft occupation
        current = self.admin.get(f"{BASE}/skills/{retired_skill['id']}").json()
        self.action("skills", current, "retire")

        occupations = published.approved_occupations()
        self.assertEqual([o.name for o in occupations], ["Synthetic Nurse Aide"])
        self.assertEqual(occupations[0].aliases, ("Synth Aide",))
        self.assertEqual([s.name for s in published.approved_skills()], ["Synthetic Triage"])
        links = published.approved_links()
        self.assertEqual([str(lk.id) for lk in links], [approved_link["id"]])
        self.assertEqual(links[0].basis, "Synthetic basis: test fixture only.")
        self.assertEqual(
            [str(lk.id) for lk in published.approved_links(occupation_id=occupation["id"])],
            [approved_link["id"]],
        )
        self.assertNotEqual(old_link["id"], approved_link["id"])

        self.assertEqual(str(published.resolve_occupation(" SYNTH aide ").id), occupation["id"])
        for term in ("Synthetic Draft Role", "Draft Alias", "Synthetic Old Role", "", "nothing"):
            with self.subTest(term=term):
                self.assertIsNone(published.resolve_occupation(term))
        self.assertIsNone(published.resolve_skill("Synthetic Pending Skill"))
        self.assertIsNone(published.resolve_skill("Synthetic Old Skill"))
        self.assertEqual(published.resolve_skill("synthetic triage").name, "Synthetic Triage")

        # Draft and retired records remain available to authorized admins.
        self.assertEqual(
            self.admin.get(f"{BASE}/occupations?status=draft").json()["items"][0]["id"],
            draft_occupation["id"],
        )
        self.assertEqual(
            self.admin.get(f"{BASE}/links/{old_link['id']}").json()["status"], "retired"
        )

    def test_r1_approved_link_hidden_while_an_end_is_not_approved(self):
        # Defensive: the read interface checks both ends, whatever the link's own state.
        occupation = self.approved("occupations", "Synthetic Pilot")
        skill = self.approved("skills", "Synthetic Navigation")
        link = self.link_action(self.link(occupation, skill).json(), "approve").json()
        from apps.catalogue.models import Skill

        Skill.objects.filter(pk=skill["id"]).update(status="draft")
        self.assertEqual(published.approved_links(), [])
        Skill.objects.filter(pk=skill["id"]).update(status="approved")
        self.assertEqual([str(lk.id) for lk in published.approved_links()], [link["id"]])
