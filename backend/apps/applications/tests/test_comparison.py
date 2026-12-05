"""C1 to C3: comparison-v1 on /jobs (docs/package-5b/ACCEPTANCE_TESTS.md)."""

from __future__ import annotations

from decimal import Decimal
from unittest import mock

from apps.candidates import services as profiles
from apps.core.testing import ApiTestCase
from apps.jobs.tests.helpers import candidate_client, verified_org
from apps.tenancy.testing import make_user, signed_in

from .helpers import fill_profile, publish_job


def aspects(body) -> dict:
    return {a["aspect"]: a for a in body["comparison"]["aspects"]}


class ComparisonTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.org = verified_org("acme")
        self.user = make_user("cand@example.test", candidate=True)
        self.client_ = signed_in(self.user)

    def detail(self, job):
        response = self.client_.get(f"/jobs/{job.id}")
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def test_c1_matching_preferences_with_facts(self):
        fill_profile(self.user)
        body = self.detail(publish_job(self.org))
        a = aspects(body)
        self.assertEqual(body["comparison"]["rules"], "comparison-v1")
        self.assertEqual(a["employment_type"]["status"], "matches_preference")
        self.assertEqual(
            a["employment_type"]["facts"],
            [
                {
                    "field": "employment_types",
                    "label": "Preferred employment types",
                    "value": ["full_time"],
                }
            ],
        )
        self.assertEqual(a["workplace_type"]["status"], "matches_preference")
        self.assertEqual(a["location"]["status"], "in_preferred_locations")
        self.assertEqual(a["salary"]["status"], "meets_expectation")
        self.assertEqual(a["title"]["status"], "among_your_targets")
        self.assertEqual(a["requirements"]["status"], "not_stated")
        self.assertEqual(body["comparison"]["missing_information"], [])
        self.assertIsNone(body["application"])

    def test_c1_differences(self):
        fill_profile(self.user, preferred_locations=[], employment_types=["contract"])
        job = publish_job(
            self.org,
            title="Platform Engineer",
            workplace_type="onsite",
            location_city="London",
            location_country="GB",
            salary_min=Decimal("5000"),
            salary_max=None,
        )
        a = aspects(self.detail(job))
        self.assertEqual(a["employment_type"]["status"], "differs_from_preference")
        self.assertEqual(a["workplace_type"]["status"], "differs_from_preference")
        self.assertEqual(a["location"]["status"], "different_country")
        self.assertIn("willing to relocate", a["location"]["text"])
        self.assertEqual(a["salary"]["status"], "below_expectation")
        self.assertEqual(a["title"]["status"], "not_among_your_targets")

    def test_c1_location_and_salary_variants(self):
        fill_profile(self.user, preferred_locations=[], salary_currency="USD")
        a = aspects(self.detail(publish_job(self.org)))
        self.assertEqual(a["location"]["status"], "same_country")
        self.assertEqual(a["salary"]["status"], "not_comparable")
        a = aspects(
            self.detail(
                publish_job(
                    self.org,
                    workplace_type="remote",
                    salary_min=None,
                    salary_max=None,
                    salary_currency="",
                    salary_period="",
                )
            )
        )
        self.assertEqual(a["location"]["status"], "remote_eligibility_unspecified")
        self.assertEqual(a["salary"]["status"], "not_stated")

    def test_remote_shows_listed_location_and_unspecified_eligibility(self):
        """Review fix 3: a remote job's listed location is shown, and nothing is
        claimed about whether the candidate may work from where they are."""
        # A candidate in another country who will not relocate.
        fill_profile(self.user, country="GB", city="London", willing_to_relocate=False)
        location = aspects(self.detail(publish_job(self.org, workplace_type="remote")))["location"]
        self.assertEqual(location["status"], "remote_eligibility_unspecified")
        self.assertEqual(location["job_value"], {"city": "Dubai", "country": "AE"})
        self.assertEqual(
            location["text"],
            "This job is remote. The employer lists its location as Dubai, United Arab "
            "Emirates and has not stated where candidates may work from, so whether your "
            "location is eligible is unspecified.",
        )
        self.assertNotIn("no move", location["text"].lower())
        self.assertNotIn("relocat", location["text"].lower())

    def test_c2_missing_information_and_no_scores(self):
        profiles.get_profile(self.user)  # empty profile
        body = self.detail(publish_job(self.org))
        a = aspects(body)
        self.assertEqual(a["employment_type"]["status"], "no_preference_saved")
        self.assertEqual(a["workplace_type"]["status"], "no_preference_saved")
        self.assertEqual(a["location"]["status"], "no_location_saved")
        self.assertEqual(a["salary"]["status"], "no_expectation_saved")
        self.assertEqual(a["title"]["status"], "no_targets_saved")
        self.assertEqual(
            [m["field"] for m in body["comparison"]["missing_information"]],
            ["employment_types", "work_arrangements", "location", "salary_min", "desired_roles"],
        )
        text = str(body).lower()
        for forbidden in ("score", "percent", "probability", "rank", "match_"):
            self.assertNotIn(forbidden, text)

    def test_c3_own_profile_only_and_no_ai(self):
        fill_profile(self.user)
        other = make_user("other@example.test", candidate=True)
        fill_profile(other, employment_types=["internship"], full_name="Other Person")
        job = publish_job(self.org)
        with mock.patch("apps.ai.gateway.run", side_effect=AssertionError("no AI")) as call:
            body = self.detail(job)
            listed = self.client_.get("/jobs").json()["jobs"][0]
        call.assert_not_called()
        self.assertEqual(aspects(body)["employment_type"]["status"], "matches_preference")
        self.assertEqual(listed["comparison"], body["comparison"])
        self.assertNotIn("internship", str(body))
        self.assertNotIn("Other Person", str(body))

    def test_list_still_ordered_by_publication(self):
        fill_profile(self.user)
        from datetime import timedelta

        from django.utils import timezone

        older_match = publish_job(self.org, published_at=timezone.now() - timedelta(days=1))
        newer_mismatch = publish_job(self.org, title="Other", employment_type="contract")
        ids = [j["id"] for j in candidate_client("c2@example.test").get("/jobs").json()["jobs"]]
        self.assertEqual(ids, [str(newer_mismatch.id), str(older_match.id)])
