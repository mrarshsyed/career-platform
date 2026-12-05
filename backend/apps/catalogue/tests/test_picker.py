"""Review fix (PR #17): the link picker searches skills on the server. Status filters
and search run before the row limit, so an older active skill behind 500 newer skills
(active or retired) can still be found by name or alias and linked."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.catalogue.models import Skill, SkillTerm
from apps.catalogue.terms import normalize

from .helpers import BASE, CatalogueTestCase


def bulk_skills(prefix: str, count: int, status: str, start) -> None:
    """``count`` synthetic skills, each newer than ``start``, with their name terms."""
    skills = Skill.objects.bulk_create(
        Skill(
            name=f"{prefix} {i:03d}",
            status=status,
            created_at=start + timedelta(seconds=i + 1),
            updated_at=start + timedelta(seconds=i + 1),
        )
        for i in range(count)
    )
    SkillTerm.objects.bulk_create(
        SkillTerm(
            entry=s,
            label=s.name,
            normalized=normalize(s.name),
            is_primary=True,
            live=status != "retired",
        )
        for s in skills
    )


class SkillPickerTests(CatalogueTestCase):
    def setUp(self):
        super().setUp()
        self.occupation = self.approved("occupations", "Synthetic Archivist")
        # The older active skill, last updated a day ago.
        self.old = self.approved("skills", "Synthetic Palaeography", ["Old Script Synth"])
        Skill.objects.filter(pk=self.old["id"]).update(
            updated_at=timezone.now() - timedelta(days=1)
        )
        self.start = timezone.now() - timedelta(hours=1)

    def ids(self, path) -> tuple[list[str], bool]:
        response = self.admin.get(path)
        self.assertEqual(response.status_code, 200, response.content)
        body = response.json()
        return [i["id"] for i in body["items"]], body["truncated"]

    def test_older_active_skill_beyond_the_first_500_is_found_and_linked(self):
        bulk_skills("Synthetic Newer Skill", 500, "approved", self.start)
        # The default listing (the old picker's source) cuts it off.
        first, truncated = self.ids(f"{BASE}/skills")
        self.assertEqual(len(first), 500)
        self.assertTrue(truncated)
        self.assertNotIn(self.old["id"], first)
        # Server-side search by name and by alias finds it.
        for term in ("palaeo", "OLD SCRIPT"):
            with self.subTest(term=term):
                found, truncated = self.ids(
                    f"{BASE}/skills?status=draft,approved&order=name&limit=50&q={term}"
                )
                self.assertEqual((found, truncated), ([self.old["id"]], False))
        # And it can be linked and the link approved.
        link = self.link(self.occupation, self.old)
        self.assertEqual(link.status_code, 201, link.content)
        self.assertEqual(self.link_action(link.json(), "approve").json()["status"], "approved")

    def test_retired_skills_are_excluded_before_the_limit(self):
        bulk_skills("Synthetic Retired Skill", 500, "retired", self.start)
        everything, truncated = self.ids(f"{BASE}/skills?limit=500")
        self.assertTrue(truncated)
        self.assertNotIn(self.old["id"], everything)
        active, truncated = self.ids(f"{BASE}/skills?status=draft,approved&limit=50")
        self.assertEqual((active, truncated), ([self.old["id"]], False))
        # Searching a term shared by retired skills still returns only active ones.
        found, _ = self.ids(f"{BASE}/skills?status=draft,approved&q=synthetic&limit=50")
        self.assertEqual(found, [self.old["id"]])

    def test_truncation_is_reported_with_a_small_limit(self):
        bulk_skills("Synthetic Many", 60, "draft", self.start)
        found, truncated = self.ids(f"{BASE}/skills?status=draft,approved&q=many&limit=50")
        self.assertEqual(len(found), 50)
        self.assertTrue(truncated)
        names = [
            i["name"]
            for i in self.admin.get(f"{BASE}/skills?status=draft&q=many&order=name&limit=3").json()[
                "items"
            ]
        ]
        self.assertEqual(names, ["Synthetic Many 000", "Synthetic Many 001", "Synthetic Many 002"])

    def test_parameter_validation(self):
        for query in ("limit=0", "limit=501", "limit=x", "order=random", "status=draft,gone"):
            with self.subTest(query=query):
                self.assertError(self.admin.get(f"{BASE}/skills?{query}"), 400, "invalid_request")
