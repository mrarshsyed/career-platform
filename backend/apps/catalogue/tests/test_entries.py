"""Package 6B C1 to C3 (docs/package-6b/ACCEPTANCE_TESTS.md): entries, stable IDs,
duplicate names and aliases."""

from __future__ import annotations

from apps.audit.models import AuditEvent
from apps.catalogue import published
from apps.catalogue.models import Occupation, OccupationTerm

from .helpers import BASE, CatalogueTestCase


class EntryLifecycleTests(CatalogueTestCase):
    def test_c1_create_edit_approve_retire_occupation_and_skill(self):
        for kind in ("occupations", "skills"):
            with self.subTest(kind=kind):
                entry = self.created(
                    kind, "  Synthetic   Analyst ", ["Synth Analyst"], "Synthetic."
                )
                self.assertEqual(entry["status"], "draft")
                self.assertEqual(entry["name"], "Synthetic Analyst")
                self.assertEqual(entry["aliases"], ["Synth Analyst"])
                self.assertEqual(entry["created_by"]["id"], str(self.admin_user.id))
                self.assertEqual(entry["revision"], 1)

                patched = self.admin.patch(
                    f"{BASE}/{kind}/{entry['id']}",
                    {"revision": 1, "description": "Edited synthetic description."},
                )
                self.assertEqual(patched.status_code, 200, patched.content)
                entry = patched.json()
                self.assertEqual(entry["revision"], 2)

                entry = self.action(kind, entry, "approve").json()
                self.assertEqual(entry["status"], "approved")
                self.assertEqual(entry["approved_by"]["id"], str(self.admin_user.id))
                self.assertIsNotNone(entry["approved_at"])

                entry = self.action(kind, entry, "retire").json()
                self.assertEqual(entry["status"], "retired")
                self.assertIsNotNone(entry["retired_at"])

                events = [h["event"] for h in entry["history"]]
                self.assertEqual(events, ["retired", "approved", "updated", "created"])
                kind_name = kind[:-1]
                audit = AuditEvent.objects.filter(
                    event_type__startswith=f"catalogue.{kind_name}.",
                    metadata__entry_id=entry["id"],
                ).order_by("created_at")
                self.assertEqual(
                    [
                        (e.event_type, e.metadata["from_status"], e.metadata["to_status"])
                        for e in audit
                    ],
                    [
                        (f"catalogue.{kind_name}.created", None, "draft"),
                        (f"catalogue.{kind_name}.updated", "draft", "draft"),
                        (f"catalogue.{kind_name}.approved", "draft", "approved"),
                        (f"catalogue.{kind_name}.retired", "approved", "retired"),
                    ],
                )
                for event in audit:
                    self.assertEqual(event.actor, self.admin_user)
                    self.assertEqual(event.metadata["entry_type"], kind_name)
                    self.assertIsNone(event.organization)
                    self.assertIsNone(event.target_user)

    def test_c1_transitions_and_revisions(self):
        entry = self.created("skills", "Synthetic Modelling")
        stale = self.admin.patch(f"{BASE}/skills/{entry['id']}", {"revision": 9, "name": "X"})
        self.assertError(stale, 409, "stale_revision")
        self.assertError(
            self.admin.post(f"{BASE}/skills/{entry['id']}/approve", {"revision": 9}),
            409,
            "stale_revision",
        )
        approved = self.action("skills", entry, "approve").json()
        self.assertError(self.action("skills", approved, "approve"), 409, "invalid_transition")
        retired = self.action("skills", approved, "retire").json()
        self.assertError(self.action("skills", retired, "retire"), 409, "invalid_transition")
        self.assertError(self.action("skills", retired, "approve"), 409, "invalid_transition")
        self.assertError(
            self.admin.patch(
                f"{BASE}/skills/{entry['id']}", {"revision": retired["revision"], "name": "Y"}
            ),
            409,
            "invalid_transition",
        )
        # A draft can be retired directly.
        draft = self.created("skills", "Synthetic Discard")
        self.assertEqual(self.action("skills", draft, "retire").json()["status"], "retired")
        # Unknown kind, action and ID.
        self.assertEqual(self.admin.get(f"{BASE}/industries").status_code, 404)
        self.assertEqual(self.action("skills", draft, "delete").status_code, 404)
        self.assertEqual(
            self.admin.get(f"{BASE}/skills/00000000-0000-0000-0000-000000000000").status_code, 404
        )

    def test_c1_validation(self):
        for body, field in (
            ({"name": "   "}, "name"),
            ({"name": "x" * 121}, "name"),
            ({"name": "Synthetic", "aliases": ["a"] * 21}, "aliases"),
            ({"name": "Synthetic", "aliases": ["  "]}, "aliases"),
            ({"name": "Synthetic", "description": "d" * 1001}, "description"),
            ({"name": "Synthetic", "role": "x"}, "role"),
        ):
            with self.subTest(body=body):
                response = self.admin.post(f"{BASE}/occupations", body)
                error = self.assertError(response, 400, "invalid_request")
                self.assertIn(field, error["error"]["fields"])
        self.assertFalse(Occupation.objects.exists())
        self.assertFalse(AuditEvent.objects.filter(event_type__startswith="catalogue.").exists())

    def test_list_filters_and_search(self):
        a = self.approved("occupations", "Synthetic Surveyor", ["Land Synth"])
        self.created("occupations", "Synthetic Baker")
        listing = self.admin.get(f"{BASE}/occupations").json()
        self.assertEqual(len(listing["items"]), 2)
        self.assertFalse(listing["truncated"])
        approved = self.admin.get(f"{BASE}/occupations?status=approved").json()["items"]
        self.assertEqual([i["id"] for i in approved], [a["id"]])
        found = self.admin.get(f"{BASE}/occupations?q=LAND").json()["items"]
        self.assertEqual([i["id"] for i in found], [a["id"]])
        self.assertError(self.admin.get(f"{BASE}/occupations?status=gone"), 400, "invalid_request")


class StableIdTests(CatalogueTestCase):
    def test_c2_rename_keeps_id_links_and_history(self):
        occupation = self.approved("occupations", "Synthetic Clerk", ["Records Synth"])
        skill = self.approved("skills", "Synthetic Filing")
        link = self.link(occupation, skill).json()
        renamed = self.admin.patch(
            f"{BASE}/occupations/{occupation['id']}",
            {"revision": occupation["revision"], "name": "Synthetic Records Officer"},
        ).json()
        self.assertEqual(renamed["id"], occupation["id"])
        self.assertEqual(renamed["status"], "approved")  # DEC-6B-7
        self.assertEqual(renamed["aliases"], ["Records Synth"])
        self.assertEqual([lk["id"] for lk in renamed["links"]], [link["id"]])
        self.assertEqual(renamed["links"][0]["occupation"]["name"], "Synthetic Records Officer")
        update = renamed["history"][0]
        self.assertEqual(update["event"], "updated")
        self.assertEqual(
            update["changes"], {"name": ["Synthetic Clerk", "Synthetic Records Officer"]}
        )
        self.assertEqual(Occupation.objects.count(), 1)
        # The new name resolves to the same ID; the old one is released.
        self.assertEqual(
            str(published.resolve_occupation("synthetic records officer").id), occupation["id"]
        )
        self.assertIsNone(published.resolve_occupation("Synthetic Clerk"))
        self.assertEqual(self.created("occupations", "Synthetic Clerk")["status"], "draft")

    def test_unchanged_edit_is_not_a_revision(self):
        entry = self.created("skills", "Synthetic Kiln", ["Kiln Synth"])
        same = self.admin.patch(
            f"{BASE}/skills/{entry['id']}",
            {"revision": 1, "name": "Synthetic  Kiln", "aliases": ["Kiln Synth"]},
        ).json()
        self.assertEqual(same["revision"], 1)
        self.assertEqual(AuditEvent.objects.filter(event_type="catalogue.skill.updated").count(), 0)


class DuplicateTests(CatalogueTestCase):
    def test_c3_same_normalized_name_refused(self):
        original = self.created("skills", "Synthetic Welding")
        full_width = "\uff33\uff59\uff4e\uff54\uff48\uff45\uff54\uff49\uff43 Welding"
        for name in ("synthetic welding", "  SYNTHETIC   WELDING ", full_width):
            with self.subTest(name=name):
                body = self.assertError(self.create("skills", name), 409, "duplicate_name")
                conflict = body["error"]["fields"]["conflicts"][0]
                self.assertEqual(conflict["id"], original["id"])
                self.assertEqual(conflict["status"], "draft")
        # Punctuation is significant.
        self.created("skills", "C++")
        self.created("skills", "C#")

    def test_c3_aliases_cannot_be_ambiguous(self):
        a = self.created("occupations", "Synthetic Courier", ["Synth Messenger"])
        self.assertError(
            self.create("occupations", "Synthetic Runner", ["synth messenger"]),
            409,
            "duplicate_name",
        )
        self.assertError(self.create("occupations", "Synth Messenger"), 409, "duplicate_name")
        self.assertError(
            self.create("occupations", "Synthetic Runner", ["Synthetic Courier"]),
            409,
            "duplicate_name",
        )
        b = self.created("occupations", "Synthetic Runner")
        # Adding a colliding alias by edit is refused, and nothing changes.
        self.assertError(
            self.admin.patch(
                f"{BASE}/occupations/{b['id']}", {"revision": 1, "aliases": ["SYNTH MESSENGER"]}
            ),
            409,
            "duplicate_name",
        )
        self.assertEqual(OccupationTerm.objects.filter(entry_id=b["id"]).count(), 1)
        # An alias repeating the entry's own terms is a validation error.
        for aliases in (["Synthetic Runner"], ["Fast Synth", "fast  synth"]):
            with self.subTest(aliases=aliases):
                self.assertError(
                    self.admin.patch(
                        f"{BASE}/occupations/{b['id']}", {"revision": 1, "aliases": aliases}
                    ),
                    400,
                    "invalid_request",
                )
        # Each live term resolves to exactly one entry.
        self.assertEqual(
            OccupationTerm.objects.filter(live=True, normalized="synth messenger").get().entry_id,
            Occupation.objects.get(pk=a["id"]).pk,
        )

    def test_c3_kinds_are_separate_namespaces(self):
        self.created("occupations", "Synthetic Analysis")
        self.assertEqual(self.created("skills", "Synthetic Analysis")["kind"], "skill")

    def test_c3_retired_terms_can_be_reused_and_history_kept(self):
        old = self.approved("skills", "Synthetic Drafting", ["Synth CAD"])
        self.assertError(self.create("skills", "Synth CAD"), 409, "duplicate_name")
        retired = self.action("skills", old, "retire").json()
        self.assertEqual(retired["name"], "Synthetic Drafting")
        self.assertEqual(retired["aliases"], ["Synth CAD"])
        new = self.created("skills", "Synth CAD", ["Synthetic Drafting"])
        self.assertNotEqual(new["id"], old["id"])
        listing = self.admin.get(f"{BASE}/skills?status=retired").json()["items"]
        self.assertEqual([i["id"] for i in listing], [old["id"]])
