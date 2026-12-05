"""Regression tests for the three independent review findings on PR #12
(docs/package-4/REVIEW_FIXES.md). Synthetic accounts only (example.test); the AI
test provider only.

1. Production fixture gate: no fixture-derived paths, actions or agent context where
   the fixture catalogue is not allowed; profile-only analysis is preserved.
2. Evidence-based requirement statuses: ``met`` only when saved evidence shows it;
   ``level_unconfirmed``, ``unconfirmed`` and ``not_matched`` otherwise.
3. One consistent snapshot and revision for the analysis, the agent input and its
   citation labels; the profile lock is released before the provider is called.
"""

from __future__ import annotations

import json
import threading
from unittest import mock

from django.db import OperationalError, connection, connections
from django.test import override_settings

from apps.ai.models import GatewayControl
from apps.ai.providers.testing import test_provider
from apps.ai.testing import set_budget
from apps.candidates import services
from apps.candidates.models import CandidateProfile, Experience
from apps.careers import agent, analysis, synthetic
from apps.core.testing import ApiTestCase, TruncatingTestCase
from apps.tenancy.testing import make_user, signed_in

from .test_analysis import Builder, requirement

ON = {"AI_PROVIDER": "test", "AI_GATEWAY_ENABLED": True}
NO_FIXTURES = {"CAREER_FIXTURE_CATALOGUE_ALLOWED": False}
FIXTURE_ACTION_PREFIXES = ("list-", "build-", "add-", "confirm-")


def fixture_role_titles() -> set[str]:
    return {role["title"] for role in analysis._load_catalogue()["roles"]}


# Finding 1: production fixture gate -------------------------------------------------


@override_settings(**ON)
class FixtureGateTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        self.user = make_user("gate@example.test", candidate=True)
        set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.user)
        self.b = Builder(self.user)
        self.b.set(target_role="Senior Data Analyst", career_stage="experienced")
        self.b.exp("Data Analyst", "2021-01", current=True, description="SQL and Python reports")
        self.b.skill("SQL", "")
        self.b.edu("BSc", "")
        self.client_ = signed_in(self.user)

    def test_fixture_paths_are_available_outside_production(self):
        result = self.client_.get("/me/career/analysis").json()
        self.assertEqual(
            result["catalogue"],
            {
                "id": "fixture-roles-v1",
                "fixture": True,
                "available": True,
                "notice": analysis._load_catalogue()["notice"],
            },
        )
        self.assertEqual(result["paths"]["status"], "available")
        self.assertIsNone(result["paths"]["reason"])
        self.assertTrue(
            any(a["id"].startswith(FIXTURE_ACTION_PREFIXES) for a in result["action_plan"])
        )

    @override_settings(**NO_FIXTURES)
    def test_paths_are_explicitly_unavailable_and_nothing_fixture_derived_is_returned(self):
        with mock.patch.object(
            analysis, "_load_catalogue", side_effect=AssertionError("catalogue loaded")
        ):
            response = self.client_.get("/me/career/analysis")
        self.assertEqual(response.status_code, 200, response.content)
        result = response.json()
        self.assertEqual(result["catalogue"], analysis.CATALOGUE_UNAVAILABLE)
        self.assertEqual(
            result["paths"],
            {
                "status": "unavailable",
                "reason": "no_approved_catalogue",
                "unmatched_targets": [],
                "items": [],
                "missing": [],
            },
        )
        self.assertFalse(
            [a["id"] for a in result["action_plan"] if a["id"].startswith(FIXTURE_ACTION_PREFIXES)]
        )
        text = json.dumps(result)
        self.assertNotIn("fixture-roles-v1", text)
        self.assertNotIn("test catalogue", text)
        for title in fixture_role_titles() - {"Senior Data Analyst", "Data Analyst"}:
            self.assertNotIn(title, text)  # the candidate's own target and title may appear

    @override_settings(**NO_FIXTURES)
    def test_profile_only_analysis_is_preserved(self):
        result = self.client_.get("/me/career/analysis").json()
        self.assertEqual(result["level"]["status"], "estimated")
        self.assertEqual(result["level"]["level"], "mid_level")
        self.assertEqual(result["strengths"]["status"], "available")
        keys = {m["key"] for m in result["missing_information"]}
        self.assertIn("skill_levels", keys)
        self.assertIn("missing-skill_levels", [a["id"] for a in result["action_plan"]])

    @override_settings(**NO_FIXTURES)
    def test_catalogue_cannot_be_read_where_it_is_not_allowed(self):
        with self.assertRaises(analysis.CatalogueUnavailable):
            analysis.catalogue()
        with self.assertRaises(analysis.CatalogueUnavailable):
            analysis.match_role("Data Analyst")

    @override_settings(**NO_FIXTURES)
    def test_agent_context_has_no_fixture_paths(self):
        response = self.client_.post(
            "/me/career/agent/questions", {"question": "Which role should I aim for next?"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        sent = test_provider.calls[-1].messages[-1]["content"]
        context = json.loads(sent.split("<profile_data>\n", 1)[1].split("\n</profile_data>")[0])
        self.assertEqual(context["analysis"]["paths"], "unavailable: no approved role catalogue")
        self.assertNotIn("paths_source", context["analysis"])
        for title in fixture_role_titles() - {"Senior Data Analyst", "Data Analyst"}:
            self.assertNotIn(title, sent)

    def test_agent_context_labels_fixture_paths_outside_production(self):
        self.client_.post("/me/career/agent/questions", {"question": "What next?"})
        sent = test_provider.calls[-1].messages[-1]["content"]
        context = json.loads(sent.split("<profile_data>\n", 1)[1].split("\n</profile_data>")[0])
        self.assertIn("Senior Data Analyst", context["analysis"]["paths"])
        self.assertEqual(
            context["analysis"]["paths_source"], "test fixture catalogue, not market data"
        )


# Finding 2: requirement statuses need saved evidence ---------------------------------


class RequirementEvidenceTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.b = Builder(make_user("evidence@example.test", candidate=True))
        self.b.exp("Data Analyst", "2021-01", current=True, description="Weekly reports")

    def test_skill_without_a_level_is_unconfirmed_when_the_role_sets_a_minimum(self):
        self.b.set(target_role="Senior Data Analyst")
        sql = self.b.skill("SQL", "")
        result = self.b.analyse()
        req = requirement(result, "senior-data-analyst", "sql")
        self.assertEqual(req["status"], "level_unconfirmed")
        self.assertEqual(req["evidence"], [f"skill:{sql.pk}"])
        self.assertIn("without a level", req["detail"])
        confirm = next(a for a in result["action_plan"] if a["id"] == "confirm-sql")
        self.assertEqual(confirm["link"]["href"], "/career/profile#profile-skills")
        self.assertEqual(confirm["evidence"], [f"skill:{sql.pk}"])

    def test_skill_level_at_or_above_the_minimum_is_met(self):
        self.b.set(target_role="Senior Data Analyst")
        self.b.skill("SQL", "expert")
        self.assertEqual(
            requirement(self.b.analyse(), "senior-data-analyst", "sql")["status"], "met"
        )

    def test_skill_without_a_level_is_met_when_the_role_sets_no_minimum(self):
        self.b.set(target_role="Data Analyst")
        self.b.skill("Excel", "")
        req = requirement(self.b.analyse(), "data-analyst", "excel")
        self.assertEqual(req["status"], "met")

    def education_status(self, role_title, role_id, qualification, field):
        self.b.set(target_role=role_title)
        edu = self.b.edu(qualification, field)
        req = requirement(self.b.analyse(), role_id, "degree")
        return req, edu

    def test_education_matching_the_level_and_field_is_met(self):
        req, edu = self.education_status(
            "Junior Data Analyst", "junior-data-analyst", "BSc", "Statistics"
        )
        self.assertEqual(req["status"], "met")
        self.assertEqual(req["evidence"], [f"education:{edu.pk}"])

    def test_field_written_in_the_qualification_counts(self):
        req, _ = self.education_status(
            "Junior Data Analyst", "junior-data-analyst", "BSc Mathematics", ""
        )
        self.assertEqual(req["status"], "met")

    def test_a_degree_in_another_field_is_not_matched(self):
        req, edu = self.education_status(
            "Junior Data Analyst", "junior-data-analyst", "BA", "History"
        )
        self.assertEqual(req["status"], "not_matched")
        self.assertEqual(req["evidence"], [f"education:{edu.pk}"])
        self.assertIn("field differs", req["detail"])

    def test_a_qualification_below_the_stated_level_is_not_matched(self):
        req, _ = self.education_status(
            "Junior Data Analyst", "junior-data-analyst", "High school diploma", "Mathematics"
        )
        self.assertEqual(req["status"], "not_matched")

    def test_a_bootcamp_meets_a_requirement_that_accepts_one_but_not_a_degree_only_one(self):
        req, _ = self.education_status(
            "Junior Software Developer",
            "junior-software-developer",
            "Web development bootcamp",
            "",
        )
        self.assertEqual(req["status"], "met")
        self.b.set(target_role="Junior Data Analyst")
        req = requirement(self.b.analyse(), "junior-data-analyst", "degree")
        self.assertEqual(req["status"], "not_matched")

    def test_missing_detail_is_unconfirmed_not_met(self):
        cases = [
            ("BSc", ""),  # level shown, field missing
            ("", "Statistics"),  # field shown, level missing
            ("", ""),  # institution only
        ]
        for qualification, field in cases:
            with self.subTest(qualification=qualification, field=field):
                self.b.profile.education.all().delete()
                req, edu = self.education_status(
                    "Junior Data Analyst", "junior-data-analyst", qualification, field
                )
                self.assertEqual(req["status"], "unconfirmed")
                self.assertEqual(req["evidence"], [f"education:{edu.pk}"])

    def test_unconfirmed_education_gets_a_confirm_action(self):
        self.b.set(target_role="Junior Data Analyst")
        self.b.edu("BSc", "")
        plan = self.b.analyse()["action_plan"]
        action = next(a for a in plan if a["id"] == "confirm-degree")
        self.assertEqual(action["link"]["href"], "/career/profile#profile-education")
        self.assertFalse([a for a in plan if a["id"] == "build-degree"])

    def test_the_best_matching_entry_is_cited(self):
        self.b.set(target_role="Junior Data Analyst")
        self.b.edu("BA", "History")
        good = self.b.edu("MSc", "Data Science")
        req = requirement(self.b.analyse(), "junior-data-analyst", "degree")
        self.assertEqual(req["status"], "met")
        self.assertEqual(req["evidence"], [f"education:{good.pk}"])

    def test_no_education_is_not_mentioned(self):
        self.b.set(target_role="Junior Data Analyst")
        req = requirement(self.b.analyse(), "junior-data-analyst", "degree")
        self.assertEqual(req["status"], "not_mentioned")


# Finding 3: one snapshot, revision and labels -----------------------------------------


@override_settings(**ON)
class SnapshotConsistencyTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        self.user = make_user("snap@example.test", candidate=True)
        set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.user)
        self.b = Builder(self.user)
        self.exp = self.b.exp("Data Analyst", "2021-01", current=True, description="SQL")
        self.b.skill("SQL", "advanced")

    def test_a_stale_profile_object_never_supplies_the_revision(self):
        stale = services.get_profile(self.user)  # read before an edit
        services.update_entry(
            self.user, services.SECTIONS["experience"], self.exp.pk, {"title": "Lead Analyst"}
        )
        current = CandidateProfile.objects.get(pk=stale.pk).revision
        self.assertGreater(current, stale.revision)
        self.assertEqual(analysis.analyse(stale)["profile_revision"], current)
        body = agent.ask(self.user, stale, "What does my experience show?")
        self.assertEqual(body["profile_revision"], current)
        labels = {f["ref"]: f["label"] for f in body["supporting_facts"]}
        self.assertEqual(labels.get(f"experience:{self.exp.pk}"), "Lead Analyst at Example Ltd")


class ProviderRaceTests(TruncatingTestCase):
    """Real transactions: the profile row lock and a second database connection."""

    def setUp(self):
        super().setUp()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        self.addCleanup(test_provider.add_responder, agent.TASK, synthetic.respond)
        # Truncation between tests empties the emergency-switch row: recreate it.
        GatewayControl.objects.update_or_create(pk=1, defaults={"enabled": True})
        self.user = make_user("race@example.test", candidate=True)
        set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.user)
        b = Builder(self.user)
        self.exp = b.exp("Data Analyst", "2021-01", current=True, description="SQL reports")
        b.skill("SQL", "advanced")
        self.profile = b.profile
        self.revision = CandidateProfile.objects.get(pk=self.profile.pk).revision

    def edit_in_other_connection(self, values, lock_timeout="2s"):
        """Edit the experience from another connection; return the error, if any."""
        outcome = {}

        def run():
            try:
                with connection.cursor() as cursor:
                    cursor.execute(f"SET lock_timeout = '{lock_timeout}'")
                services.update_entry(
                    self.user, services.SECTIONS["experience"], self.exp.pk, values
                )
            except OperationalError as exc:
                outcome["error"] = exc
            finally:
                connections.close_all()

        thread = threading.Thread(target=run)
        thread.start()
        thread.join(30)
        return outcome.get("error")

    @override_settings(**ON)
    def test_editing_a_cited_fact_while_the_provider_answers(self):
        ref = f"experience:{self.exp.pk}"
        seen = {}

        def responder(request):
            seen["sent"] = request.messages[-1]["content"]
            # The lock is free: the edit commits without waiting.
            seen["error"] = self.edit_in_other_connection({"title": "Head of Analytics"})
            return json.dumps(
                {
                    "answer": "Simulated answer: your analyst role is relevant.",
                    "evidence_status": "supported",
                    "supporting_refs": [ref],
                    "limitations": "",
                }
            )

        test_provider.add_responder(agent.TASK, responder)
        body = agent.ask(self.user, self.profile, "What does my experience show?")

        self.assertIsNone(seen["error"], "the profile lock was held during the provider call")
        self.assertIn('"title": "Data Analyst"', seen["sent"])
        self.assertNotIn("Head of Analytics", seen["sent"])
        # Labels and revision describe what the provider saw, not the newer edit.
        self.assertEqual(body["profile_revision"], self.revision)
        self.assertEqual(
            body["supporting_facts"],
            [
                {
                    "ref": ref,
                    "kind": "experience",
                    "label": "Data Analyst at Example Ltd",
                    "source": "manual",
                }
            ],
        )
        # The edit is saved and newer than the answer, so the UI marks the answer stale.
        self.assertEqual(Experience.objects.get(pk=self.exp.pk).title, "Head of Analytics")
        newer = CandidateProfile.objects.get(pk=self.profile.pk).revision
        self.assertEqual(newer, self.revision + 1)
        self.assertGreater(newer, body["profile_revision"])

    def test_no_edit_can_land_inside_a_snapshot(self):
        original = analysis.snapshot
        seen = {}

        def interleave(profile, today=None):
            # While the snapshot is being read, an edit must wait for the lock.
            seen["error"] = self.edit_in_other_connection(
                {"title": "Lead Analyst"}, lock_timeout="300ms"
            )
            return original(profile, today)

        with mock.patch.object(analysis, "snapshot", side_effect=interleave):
            snap = analysis.capture(self.profile)
        self.assertIsNotNone(seen["error"], "an edit committed in the middle of the snapshot")
        self.assertEqual(snap.profile.revision, self.revision)
        self.assertEqual(
            snap.facts[f"experience:{self.exp.pk}"]["label"], "Data Analyst at Example Ltd"
        )
        # Once the snapshot is taken the lock is released and edits go through.
        self.assertIsNone(self.edit_in_other_connection({"title": "Lead Analyst"}))
        self.assertEqual(
            CandidateProfile.objects.get(pk=self.profile.pk).revision, self.revision + 1
        )
