"""Checkpoint 1: career analysis A1-A14 and permissions P1-P3
(docs/package-4/ACCEPTANCE_TESTS.md). Synthetic accounts only (example.test)."""

from __future__ import annotations

from datetime import date

from apps.candidates import services
from apps.candidates.models import Certification, Education, Experience, Language, Skill
from apps.careers import analysis
from apps.core.testing import ApiClient, ApiTestCase
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in

TODAY = date(2026, 12, 5)


def d(text: str) -> date:
    year, month = text.split("-")
    return date(int(year), int(month), 1)


class Builder:
    """Writes confirmed Digital Twin facts directly (the Package 3 API is tested there)."""

    def __init__(self, user):
        self.profile = services.get_profile(user)

    def set(self, **fields):
        for key, value in fields.items():
            setattr(self.profile, key, value)
        self.profile.save()
        return self

    def exp(self, title, start, end=None, current=False, description="", source="manual"):
        return Experience.objects.create(
            profile=self.profile,
            title=title,
            company="Example Ltd",
            start_month=d(start),
            end_month=d(end) if end else None,
            is_current=current,
            description=description,
            source=source,
        )

    def skill(self, name, proficiency="", source="manual"):
        return Skill.objects.create(
            profile=self.profile, name=name, proficiency=proficiency, source=source
        )

    def edu(self, qualification="BSc", field="Statistics"):
        return Education.objects.create(
            profile=self.profile,
            institution="Example University",
            qualification=qualification,
            field_of_study=field,
        )

    def cert(self, name, issued="2020-01", expires=None):
        return Certification.objects.create(
            profile=self.profile,
            name=name,
            issued_month=d(issued),
            expires_month=d(expires) if expires else None,
        )

    def lang(self, name, proficiency):
        return Language.objects.create(profile=self.profile, name=name, proficiency=proficiency)

    def analyse(self):
        self.profile.refresh_from_db()
        return analysis.analyse(self.profile, today=TODAY)


def requirement(result, role_id, req_id):
    path = next(p for p in result["paths"]["items"] if p["role"]["id"] == role_id)
    return next(r for r in path["requirements"] if r["id"] == req_id)


class AnalysisRulesTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("ada@example.test", candidate=True)
        self.b = Builder(self.user)

    def test_a1_empty_profile_is_insufficient_everywhere(self):
        result = self.b.analyse()
        self.assertEqual(result["level"]["status"], "insufficient_information")
        self.assertIsNone(result["level"]["level"])
        self.assertEqual(result["strengths"]["status"], "insufficient_information")
        self.assertEqual(result["paths"]["status"], "insufficient_information")
        self.assertEqual(result["paths"]["items"], [])
        self.assertEqual(result["action_plan"][0]["id"], "complete-setup")
        self.assertLessEqual(len(result["action_plan"]), 5)
        self.assertEqual(result["facts"], {})

    def test_a2_graduate_with_education_is_entry_level(self):
        self.b.set(career_stage="graduate")
        edu = self.b.edu()
        level = self.b.analyse()["level"]
        self.assertEqual((level["status"], level["level"]), ("estimated", "entry"))
        self.assertIn("profile:career_stage", level["evidence"])
        self.assertIn(f"education:{edu.pk}", level["evidence"])

    def test_a2_graduate_without_education_is_insufficient(self):
        self.b.set(career_stage="graduate")
        self.assertEqual(self.b.analyse()["level"]["status"], "insufficient_information")

    def test_a3_month_bands_count_overlaps_once_and_ignore_the_future(self):
        # 2022-01..2023-12 (24) overlapping 2023-01..2024-06 (adds 6) = 30 months
        self.b.exp("Analyst", "2022-01", "2023-12")
        self.b.exp("Reporting analyst", "2023-01", "2024-06")
        level = self.b.analyse()["level"]
        self.assertEqual(level["level"], "early_career")
        self.assertIn("2 years 6 months", level["basis"][0])

    def test_a3_current_role_runs_to_this_month(self):
        self.b.exp("Analyst", "2020-12", current=True)  # 2020-12..2026-12 = 73 months
        self.assertEqual(self.b.analyse()["level"]["level"], "mid_level")

    def test_a3_future_months_are_not_counted(self):
        self.b.exp("Analyst", "2026-06", "2030-01")  # counted only to 2026-12: 7 months
        self.assertIn("7 months", self.b.analyse()["level"]["basis"][0])

    def test_a3_bands(self):
        for start, expected in (
            ("2026-03", "entry"),
            ("2024-06", "early_career"),
            ("2022-01", "mid_level"),
            ("2015-01", "senior"),
        ):
            with self.subTest(start=start):
                Experience.objects.filter(profile=self.b.profile).delete()
                self.b.exp("Analyst", start, current=True)
                self.assertEqual(self.b.analyse()["level"]["level"], expected)

    def test_a4_title_signals_move_at_most_one_band(self):
        cases = [
            ("Analytics Manager", "2020-06", "senior"),  # 79 months mid -> senior
            ("Head of Analytics", "2015-01", "lead"),  # senior -> lead
            ("Senior Analyst", "2020-06", "senior"),  # mid -> senior
            ("Senior Analyst", "2023-01", "mid_level"),  # under 60 months: no raise
            ("Data Analyst Intern", "2025-06", "entry"),  # 19 months early -> entry
        ]
        for title, start, expected in cases:
            with self.subTest(title=title, start=start):
                Experience.objects.filter(profile=self.b.profile).delete()
                self.b.exp(title, start, current=True)
                self.assertEqual(self.b.analyse()["level"]["level"], expected)

    def test_a4_career_changer_note(self):
        self.b.set(career_stage="career_changer")
        self.b.exp("Teacher", "2018-01", "2024-01")
        basis = " ".join(self.b.analyse()["level"]["basis"])
        self.assertIn("a move to a new field can start at a different level", basis)

    def test_a5_strengths_cite_their_facts(self):
        exp = self.b.exp(
            "Data Analyst",
            "2021-01",
            current=True,
            description="Built SQL reports and Python scripts.",
        )
        sql = self.b.skill("SQL", "intermediate")
        self.b.skill("Tableau", "expert")
        self.b.cert("Old Certificate", expires="2024-01")
        current_cert = self.b.cert("Valid Certificate", expires="2030-01")
        result = self.b.analyse()
        kinds = {item["kind"]: item for item in result["strengths"]["items"]}
        practice = kinds["skill_in_practice"]
        self.assertEqual(set(practice["evidence"]), {f"skill:{sql.pk}", f"experience:{exp.pk}"})
        self.assertIn("(your own assessment)", kinds["advanced_skill"]["text"])
        self.assertEqual(kinds["credential"]["evidence"], [f"certification:{current_cert.pk}"])
        self.assertNotIn("Old Certificate", str(result["strengths"]))
        self.assertIn("sustained_experience", kinds)

    def test_a5_languages_and_education(self):
        self.b.lang("English", "native")
        self.b.lang("Arabic", "professional_working")
        self.b.edu()
        kinds = [i["kind"] for i in self.b.analyse()["strengths"]["items"]]
        self.assertIn("languages", kinds)
        self.assertIn("education", kinds)

    def test_a6_missing_information_links_to_existing_screens(self):
        self.b.exp("Data Analyst", "2021-01", current=True)  # no description
        self.b.skill("SQL")  # no level
        keys = {m["key"]: m for m in self.b.analyse()["missing_information"]}
        self.assertEqual(
            set(keys), {"experience_detail", "skill_levels", "target_role", "career_stage"}
        )
        for item in keys.values():
            self.assertRegex(item["link"]["href"], r"^/career/(profile#profile-|onboarding\?step=)")

    def test_a6_profile_strength_is_unchanged(self):
        before = self.signed().get("/me/profile/strength").json()
        self.signed().get("/me/career/analysis")
        self.assertEqual(self.signed().get("/me/profile/strength").json(), before)

    def test_a7_stated_target_comes_first_and_unmatched_targets_are_reported(self):
        self.b.set(target_role="Data Analyst", desired_roles=["Marine Biologist"])
        result = self.b.analyse()
        first = result["paths"]["items"][0]
        self.assertEqual(first["role"]["id"], "data-analyst")
        self.assertEqual(first["fit"][0]["text"], "You named this as a target.")
        self.assertEqual(first["fit"][0]["evidence"], ["profile:target_role"])
        self.assertEqual(result["paths"]["unmatched_targets"], ["Marine Biologist"])

    def test_a8_progression_and_skill_overlap_merge_duplicates(self):
        exp = self.b.exp("Data Analyst", "2021-01", current=True, description="SQL work")
        self.b.skill("Python", "intermediate")
        self.b.skill("Machine learning")
        self.b.skill("Statistics")
        result = self.b.analyse()
        ids = [p["role"]["id"] for p in result["paths"]["items"]]
        self.assertIn("senior-data-analyst", ids)  # progression from data-analyst
        self.assertEqual(len(ids), len(set(ids)))
        self.assertLessEqual(len(ids), 4)
        scientist = next(p for p in result["paths"]["items"] if p["role"]["id"] == "data-scientist")
        texts = [f["text"] for f in scientist["fit"]]
        self.assertIn("A common next step from your role as Data Analyst.", texts)
        self.assertTrue(any("core skills" in t for t in texts))
        progression = next(f for f in scientist["fit"] if "next step" in f["text"])
        self.assertEqual(progression["evidence"], [f"experience:{exp.pk}"])

    def test_a8_evidence_refs_are_unique(self):
        # Two skills evidenced by the same experience: that experience is cited once.
        self.b.exp("Data Analyst", "2022-06", current=True, description="SQL and Python reports")
        self.b.skill("SQL", "intermediate")
        self.b.skill("Python", "advanced")
        result = self.b.analyse()
        for path in result["paths"]["items"]:
            for item in [*path["fit"], *path["requirements"]]:
                self.assertEqual(len(item["evidence"]), len(set(item["evidence"])), item)
        for item in [*result["strengths"]["items"], *result["action_plan"]]:
            self.assertEqual(len(item["evidence"]), len(set(item["evidence"])), item)

    def test_a9_requirement_statuses_with_evidence_and_basis(self):
        self.b.set(target_role="Senior Software Developer")
        exp = self.b.exp(
            "Software Developer",
            "2023-01",
            current=True,
            description="Wrote unit testing suites and reviewed system design.",
        )
        js = self.b.skill("JavaScript", "intermediate")
        self.b.cert("AWS Certified Developer", issued="2021-01", expires="2024-01")
        result = self.b.analyse()

        below = requirement(result, "senior-software-developer", "javascript")
        self.assertEqual(below["status"], "below_level")
        self.assertEqual(below["evidence"], [f"skill:{js.pk}"])
        mentioned = requirement(result, "senior-software-developer", "testing")
        self.assertEqual(mentioned["status"], "mentioned_not_listed")
        self.assertEqual(mentioned["evidence"], [f"experience:{exp.pk}"])
        shortfall = requirement(result, "senior-software-developer", "software-experience")
        self.assertEqual(shortfall["status"], "insufficient_experience")
        self.assertIn("4 years", shortfall["detail"])  # 2023-01..2026-12 = 48 months
        expired = requirement(result, "senior-software-developer", "cloud-cert")
        self.assertEqual(expired["status"], "expired")
        silent = requirement(result, "senior-software-developer", "mentoring")
        self.assertEqual(silent["status"], "not_mentioned")
        self.assertEqual(silent["evidence"], [])
        for path in result["paths"]["items"]:
            for req in path["requirements"]:
                self.assertIn("fixture-roles-v1", req["basis"])
                self.assertIn(
                    req["status"],
                    {
                        "met",
                        "mentioned_not_listed",
                        "below_level",
                        "insufficient_experience",
                        "expired",
                        "not_mentioned",
                    },
                )

    def test_a9_unmentioned_skill_is_never_called_missing(self):
        self.b.set(target_role="Data Analyst")
        self.b.exp("Data Analyst", "2020-01", current=True, description="Reporting.")
        req = requirement(self.b.analyse(), "data-analyst", "python")
        self.assertEqual(req["status"], "not_mentioned")
        self.assertNotIn("missing", req["detail"].lower())

    def test_a9_met_and_experience_in_family(self):
        self.b.set(target_role="Data Analyst")
        self.b.exp("BI Analyst", "2020-01", current=True, description="Dashboards")
        self.b.skill("SQL", "advanced")
        result = self.b.analyse()
        self.assertEqual(requirement(result, "data-analyst", "sql")["status"], "met")
        self.assertEqual(requirement(result, "data-analyst", "data-experience")["status"], "met")

    def test_a10_action_plan_order_and_links(self):
        self.b.set(target_role="Senior Software Developer", career_stage="experienced")
        self.b.exp(
            "Software Developer", "2023-01", current=True, description="Wrote unit testing suites."
        )
        self.b.skill("JavaScript", "intermediate")
        plan = self.b.analyse()["action_plan"]
        self.assertLessEqual(len(plan), 5)
        self.assertEqual([a["priority"] for a in plan], list(range(1, len(plan) + 1)))
        self.assertEqual(plan[0]["id"], "list-testing")  # mentioned but not listed, core
        ids = [a["id"] for a in plan]
        self.assertLess(ids.index("build-javascript"), ids.index("add-system-design"))
        for action in plan:
            if action["link"]:
                self.assertRegex(
                    action["link"]["href"],
                    r"^/career/(profile#profile-[a-z]+|onboarding(\?step=[a-z]+)?|grow)$",
                )

    def test_a11_confirmed_cv_entries_are_used_and_labelled(self):
        skill = self.b.skill("SQL", "advanced", source="cv")
        result = self.b.analyse()
        self.assertEqual(result["facts"][f"skill:{skill.pk}"]["source"], "cv_confirmed")

    def test_a11_unconfirmed_extraction_draft_has_no_effect(self):
        from apps.documents.models import CandidateDocument, ExtractionDraft, ExtractionJob
        from apps.files.models import StoredFile

        before = self.b.analyse()
        stored = StoredFile.objects.create(
            owner_user=self.user,
            purpose="candidate_cv",
            original_name="cv.pdf",
            content_type="application/pdf",
            size=10,
            sha256="0" * 64,
        )
        document = CandidateDocument.objects.create(
            owner=self.user,
            stored_file=stored,
            original_name="cv.pdf",
            content_type="application/pdf",
            sha256="0" * 64,
            size=10,
        )
        job = ExtractionJob.objects.create(document=document, state="succeeded")
        ExtractionDraft.objects.create(
            job=job,
            profile=self.b.profile,
            provider="test",
            prompt_version="1",
            data={
                "skills": [{"item_id": "x", "name": "Kubernetes"}],
                "experience": [{"item_id": "y", "title": "Head of Platform"}],
            },
        )
        after = self.b.analyse()
        for key in ("level", "strengths", "paths", "action_plan", "facts"):
            self.assertEqual(after[key], before[key], key)

    def test_a12_profile_edit_is_reflected_with_the_new_revision(self):
        client = self.signed()
        first = client.get("/me/career/analysis").json()
        added = client.post("/me/profile/skills", {"name": "SQL", "proficiency": "advanced"})
        self.assertEqual(added.status_code, 201, added.content)
        second = client.get("/me/career/analysis").json()
        self.assertGreater(second["profile_revision"], first["profile_revision"])
        self.assertEqual(second["profile_revision"], added.json()["revision"])
        self.assertNotIn("skills", [m["key"] for m in second["missing_information"]])
        self.assertIn("skills", [m["key"] for m in first["missing_information"]])

    def test_a13_deterministic_and_fixture_labelled(self):
        self.b.set(target_role="Data Analyst")
        self.b.skill("SQL")
        first, second = self.b.analyse(), self.b.analyse()
        first.pop("computed_at"), second.pop("computed_at")
        self.assertEqual(first, second)
        self.assertTrue(first["catalogue"]["fixture"])
        self.assertIn("Test fixture data", first["catalogue"]["notice"])
        self.assertEqual(first["version"], "career-analysis-v1")

    def test_a14_every_reference_resolves_and_belongs_to_the_caller(self):
        self.b.set(target_role="Data Analyst", career_stage="experienced")
        self.b.exp("Data Analyst", "2021-01", current=True, description="SQL and Excel")
        self.b.skill("SQL", "advanced")
        result = self.b.analyse()
        refs = set()

        def collect(node):
            if isinstance(node, dict):
                for key, value in node.items():
                    if key == "evidence":
                        refs.update(value)
                    else:
                        collect(value)
            elif isinstance(node, list):
                for value in node:
                    collect(value)

        collect({k: v for k, v in result.items() if k != "facts"})
        self.assertTrue(refs)
        self.assertEqual(refs, set(result["facts"]))
        own = (
            {f"experience:{e.pk}" for e in self.b.profile.experience.all()}
            | {f"skill:{s.pk}" for s in self.b.profile.skills.all()}
            | {"profile:target_role", "profile:career_stage"}
        )
        self.assertTrue(refs <= own)

    def signed(self):
        if not hasattr(self, "_client"):
            self._client = signed_in(self.user)
        return self._client


class AnalysisPermissionTests(ApiTestCase):
    def test_p1_anonymous_is_refused(self):
        self.assertError(ApiClient().get("/me/career/analysis"), 401, "not_authenticated")

    def test_p2_employer_and_admin_are_refused(self):
        org = make_org("example-org")
        employer = make_user("recruiter@example.test")
        add_member(employer, org, role="owner")
        admin = make_user("admin@example.test", platform_admin=True)
        for user in (employer, admin):
            with self.subTest(user=user.email):
                self.assertError(mfa_client(user).get("/me/career/analysis"), 403, "not_candidate")

    def test_p3_each_candidate_sees_only_their_own_facts(self):
        ada = make_user("ada@example.test", candidate=True)
        bob = make_user("bob@example.test", candidate=True)
        Builder(ada).skill("SQL", "advanced")
        bob_skill = Builder(bob).skill("Welding", "expert")
        body = signed_in(ada).get("/me/career/analysis").json()
        self.assertNotIn(f"skill:{bob_skill.pk}", body["facts"])
        self.assertNotIn("Welding", str(body))
