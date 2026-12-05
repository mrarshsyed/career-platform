"""Checkpoint 1 acceptance tests O1-O9 and X1 (docs/package-3/ACCEPTANCE_TESTS.md).

Synthetic accounts only (example.test)."""

from __future__ import annotations

import uuid

from apps.candidates.models import CandidateProfile, Experience, OnboardingProgress, Skill
from apps.core.testing import ApiClient, ApiTestCase
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in

EXPERIENCE = {
    "title": "Junior analyst",
    "company": "Example Trading LLC",
    "location": "Dubai",
    "start_month": "2021-03",
    "end_month": None,
    "is_current": True,
    "description": "Synthetic role.",
}
EDUCATION = {
    "institution": "Example University",
    "qualification": "BSc",
    "field_of_study": "Statistics",
    "start_month": "2017-09",
    "end_month": "2020-06",
}
PERSONAL = {
    "full_name": "Ada Example",
    "headline": "Data analyst",
    "city": "Dubai",
    "country": "ae",
    "phone": "+971 50 000 0000",
    "career_stage": "experienced",
    "summary": "A synthetic candidate.",
}


class ProfileTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("ada@example.test", candidate=True)
        self.client_ = signed_in(self.user)

    def profile(self, client=None):
        response = (client or self.client_).get("/me/profile")
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()

    def patch_profile(self, values, client=None):
        client = client or self.client_
        revision = self.profile(client)["revision"]
        return client.patch("/me/profile", {"revision": revision, **values})

    def add(self, section, body, client=None):
        return (client or self.client_).post(f"/me/profile/{section}", body)

    def step(self, current, path=None, done=None, client=None):
        body = {"current_step": current}
        if path:
            body["path"] = path
        if done:
            body["completed_step"] = done
        return (client or self.client_).put("/me/onboarding", body)


class FirstUseTests(ProfileTestCase):
    def test_first_call_creates_profile_and_progress(self):  # O1
        self.assertFalse(CandidateProfile.objects.exists())
        response = self.client_.get("/me/onboarding")
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["state"], "not_started")
        self.assertIsNone(body["path"])
        self.assertEqual(body["current_step"], "choose_path")
        self.assertEqual(body["steps"], ["choose_path"])
        profile = self.profile()
        self.assertEqual(profile["full_name"], self.user.full_name)
        self.assertEqual(profile["revision"], 1)
        self.assertEqual(profile["experience"], [])
        self.assertNotIn("email", profile)
        self.assertEqual(CandidateProfile.objects.count(), 1)
        self.assertEqual(OnboardingProgress.objects.count(), 1)


class ManualPathTests(ProfileTestCase):
    def test_sections_and_steps_are_saved_and_returned(self):  # O2
        self.assertEqual(self.step("personal", path="manual").status_code, 200)
        response = self.patch_profile(PERSONAL)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["country"], "AE")
        self.assertEqual(response.json()["revision"], 2)
        self.step("experience", done="personal")
        created = self.add("experience", EXPERIENCE)
        self.assertEqual(created.status_code, 201, created.content)
        entry = created.json()["entry"]
        self.assertEqual(entry["source"], "manual")
        self.assertEqual(entry["start_month"], "2021-03")
        self.assertEqual(created.json()["revision"], 3)
        self.step("education", done="experience")

        progress = self.client_.get("/me/onboarding").json()
        self.assertEqual(progress["state"], "in_progress")
        self.assertEqual(progress["path"], "manual")
        self.assertEqual(progress["current_step"], "education")
        self.assertEqual(progress["completed_steps"], ["personal", "experience"])
        self.assertEqual(progress["steps"][1:3], ["personal", "experience"])
        profile = self.profile()
        self.assertEqual(profile["headline"], "Data analyst")
        self.assertEqual(profile["experience"][0]["company"], "Example Trading LLC")

    def test_resume_on_another_device(self):  # O3
        self.step("skills", path="manual")
        self.patch_profile({"city": "Abu Dhabi", "country": "AE"})
        self.add("skills", {"name": "SQL"})
        other_device = signed_in(self.user)
        self.assertNotEqual(other_device.session_key, self.client_.session_key)
        progress = other_device.get("/me/onboarding").json()
        self.assertEqual((progress["path"], progress["current_step"]), ("manual", "skills"))
        profile = self.profile(other_device)
        self.assertEqual(profile["city"], "Abu Dhabi")
        self.assertEqual([s["name"] for s in profile["skills"]], ["SQL"])

    def test_entries_can_be_edited_and_deleted(self):
        entry = self.add("experience", EXPERIENCE).json()["entry"]
        response = self.client_.patch(
            f"/me/profile/experience/{entry['id']}",
            {"is_current": False, "end_month": "2023-01"},
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["entry"]["end_month"], "2023-01")
        self.assertEqual(response.json()["entry"]["source"], "manual")
        response = self.client_.delete(f"/me/profile/experience/{entry['id']}")
        self.assertEqual(response.status_code, 204)
        self.assertEqual(self.profile()["experience"], [])


class ConcurrencyTests(ProfileTestCase):
    def test_stale_revision_is_refused_with_the_current_profile(self):  # O4
        phone, laptop = self.client_, signed_in(self.user)
        base = self.profile(phone)["revision"]
        first = phone.patch("/me/profile", {"revision": base, "headline": "From the phone"})
        self.assertEqual(first.status_code, 200)
        stale = laptop.patch("/me/profile", {"revision": base, "headline": "From the laptop"})
        body = self.assertError(stale, 409, "stale_revision")
        self.assertEqual(body["profile"]["headline"], "From the phone")
        self.assertEqual(body["profile"]["revision"], base + 1)
        self.assertEqual(self.profile()["headline"], "From the phone")

    def test_section_changes_advance_the_revision(self):
        base = self.profile()["revision"]
        self.add("skills", {"name": "Excel"})
        stale = self.client_.patch("/me/profile", {"revision": base, "headline": "x"})
        self.assertError(stale, 409, "stale_revision")

    def test_unchanged_values_do_not_advance_the_revision(self):
        revision = self.profile()["revision"]
        name = self.profile()["full_name"]
        response = self.client_.patch("/me/profile", {"revision": revision, "full_name": name})
        self.assertEqual(response.json()["revision"], revision)


class ValidationTests(ProfileTestCase):
    def assert_fields(self, response, *names):
        body = self.assertError(response, 400, "invalid_request")
        self.assertEqual(set(body["error"]["fields"]), set(names), body)

    def test_scalar_validation(self):  # O5
        cases = [
            ({"country": "ZZ"}, "country"),
            ({"career_stage": "student"}, "career_stage"),
            ({"phone": "call me"}, "phone"),
            ({"full_name": "x" * 151}, "full_name"),
            ({"work_arrangements": ["moon"]}, "work_arrangements"),
            ({"desired_roles": ["r"] * 11}, "desired_roles"),
            ({"salary_min": "-1"}, "salary_min"),
            ({"salary_currency": "XXZ"}, "salary_currency"),
            ({"email": "other@example.test"}, "email"),
            ({"user": str(uuid.uuid4())}, "user"),
            ({"revision_x": 1}, "revision_x"),
        ]
        for values, field in cases:
            with self.subTest(field=field):
                self.assert_fields(self.patch_profile(values), field)
        self.assert_fields(self.client_.patch("/me/profile", {"headline": "x"}), "revision")

    def test_salary_needs_currency_and_period(self):
        self.assert_fields(
            self.patch_profile({"salary_min": "5000"}), "salary_currency", "salary_period"
        )
        ok = self.patch_profile(
            {"salary_min": "5000", "salary_currency": "aed", "salary_period": "monthly"}
        )
        self.assertEqual(ok.status_code, 200, ok.content)
        self.assertEqual(ok.json()["salary_currency"], "AED")
        self.assertEqual(ok.json()["salary_min"], "5000.00")

    def test_section_validation(self):  # O5
        cases = [
            ("experience", {**EXPERIENCE, "start_month": "2021-13"}, ["start_month"]),
            ("experience", {**EXPERIENCE, "end_month": "2022-01"}, ["end_month"]),
            (
                "experience",
                {**EXPERIENCE, "is_current": False, "end_month": "2020-01"},
                ["end_month"],
            ),
            ("experience", {**EXPERIENCE, "title": ""}, ["title"]),
            ("experience", {**EXPERIENCE, "source": "cv"}, ["source"]),
            ("education", {**EDUCATION, "end_month": "2016-01"}, ["end_month"]),
            ("skills", {"name": "SQL", "proficiency": "god"}, ["proficiency"]),
            ("languages", {"name": "x" * 61}, ["name"]),
            (
                "certifications",
                {"name": "Cert", "issued_month": "2022-05", "expires_month": "2021-01"},
                ["expires_month"],
            ),
        ]
        for section, body, fields in cases:
            with self.subTest(section=section, fields=fields):
                self.assert_fields(self.add(section, body), *fields)
        self.assertEqual(self.profile()["revision"], 1)

    def test_partial_edit_is_checked_against_the_stored_entry(self):
        entry = self.add("experience", {**EXPERIENCE, "is_current": False}).json()["entry"]
        response = self.client_.patch(
            f"/me/profile/experience/{entry['id']}", {"end_month": "2019-01"}
        )
        self.assert_fields(response, "end_month")

    def test_duplicate_names_are_rejected_case_insensitively(self):
        self.assertEqual(self.add("skills", {"name": "Python"}).status_code, 201)
        body = self.assertError(self.add("skills", {"name": " python "}), 400, "invalid_request")
        self.assertEqual(body["error"]["fields"], {"name": ["duplicate"]})
        java = self.add("skills", {"name": "Java"}).json()["entry"]
        renamed = self.client_.patch(f"/me/profile/skills/{java['id']}", {"name": "PYTHON"})
        self.assertError(renamed, 400, "invalid_request")
        self.assertEqual(self.add("languages", {"name": "Arabic"}).status_code, 201)
        self.assertError(self.add("languages", {"name": "arabic"}), 400, "invalid_request")

    def test_entry_limits(self):
        profile = CandidateProfile.objects.get(pk=self.profile()["id"])
        Skill.objects.bulk_create(Skill(profile=profile, name=f"Skill {i}") for i in range(100))
        self.assertError(self.add("skills", {"name": "One more"}), 409, "limit_reached")

    def test_options_match_the_validation(self):
        options = self.client_.get("/me/profile/options").json()
        codes = {row["code"] for row in options["countries"]}
        self.assertIn("AE", codes)
        self.assertNotIn("ZZ", codes)
        self.assertEqual(len(codes), 249)
        self.assertIn("AED", {row["code"] for row in options["currencies"]})

    def test_unknown_section_is_not_found(self):
        self.assertError(self.add("hobbies", {"name": "x"}), 404, "not_found")


class CompletionTests(ProfileTestCase):
    def complete(self):
        return self.client_.post("/me/onboarding/complete")

    def test_missing_fields_per_stage_then_completion(self):  # O6
        self.step("personal", path="manual")
        body = self.assertError(self.complete(), 409, "profile_incomplete")
        self.assertEqual(body["error"]["fields"]["missing"], ["location", "career_stage", "skills"])

        self.patch_profile({"career_stage": "career_changer", "city": "Dubai", "country": "AE"})
        body = self.assertError(self.complete(), 409, "profile_incomplete")
        self.assertEqual(
            body["error"]["fields"]["missing"], ["experience", "skills", "target_role"]
        )

        self.patch_profile({"career_stage": "graduate"})
        body = self.assertError(self.complete(), 409, "profile_incomplete")
        self.assertEqual(body["error"]["fields"]["missing"], ["education", "skills"])

        self.add("education", EDUCATION)
        self.add("skills", {"name": "Statistics"})
        response = self.complete()
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["state"], "completed")
        # No CV yet: required for completeness, but it did not block completion.
        self.assertEqual(response.json()["strength"]["missing_required"], ["cv"])

        skill = self.profile()["skills"][0]
        self.client_.delete(f"/me/profile/skills/{skill['id']}")
        progress = self.client_.get("/me/onboarding").json()
        self.assertEqual(progress["state"], "completed")
        self.assertIn("skills", progress["strength"]["missing_required"])
        self.assertEqual(self.complete().status_code, 200)  # idempotent

    def test_strength_endpoint_matches_profile(self):  # O7
        self.patch_profile(PERSONAL)
        self.add("experience", EXPERIENCE)
        strength = self.client_.get("/me/profile/strength").json()
        self.assertEqual(strength, self.profile()["strength"])
        self.assertEqual(strength["version"], "profile-strength-v1")
        # Experienced: 7 required, 6 met except skills and cv -> 5/7; recommended:
        # summary only of 6 -> floor(70*5/7 + 30*1/6) = floor(50 + 5) = 55.
        self.assertEqual(strength["missing_required"], ["skills", "cv"])
        self.assertEqual(strength["score"], 55)


class StepTests(ProfileTestCase):
    def test_invalid_steps_are_refused(self):  # O8
        self.assertError(self.step("personal"), 400, "invalid_step")  # no path yet
        self.assertError(self.step("upload", path="manual"), 400, "invalid_step")
        self.assertError(self.step("nowhere", path="cv"), 400, "invalid_step")
        self.assertEqual(self.step("upload", path="cv").status_code, 200)
        self.assertError(self.step("personal", done="nowhere"), 400, "invalid_step")
        self.assertError(
            self.client_.put("/me/onboarding", {"current_step": "upload", "path": "fax"}),
            400,
            "invalid_request",
        )

    def test_switching_path_keeps_data(self):  # O8
        self.step("upload", path="cv")
        self.add("skills", {"name": "SQL"})
        self.patch_profile({"headline": "Kept"})
        response = self.step("personal", path="manual")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["path"], "manual")
        self.assertEqual(response.json()["state"], "in_progress")
        profile = self.profile()
        self.assertEqual(profile["headline"], "Kept")
        self.assertEqual(len(profile["skills"]), 1)

    def test_completed_state_survives_step_changes(self):
        self.patch_profile({"city": "Dubai", "country": "AE", "career_stage": "returner"})
        self.add("experience", EXPERIENCE)
        self.add("skills", {"name": "SQL"})
        self.assertEqual(self.client_.post("/me/onboarding/complete").status_code, 200)
        self.assertEqual(self.step("personal", path="manual").json()["state"], "completed")


class GettingStartedTests(ProfileTestCase):
    def test_career_area_is_open_in_every_onboarding_state(self):  # O9 (API side)
        for state in OnboardingProgress.State.values:
            with self.subTest(state=state):
                profile = CandidateProfile.objects.get(pk=self.profile()["id"])
                OnboardingProgress.objects.filter(profile=profile).update(state=state)
                me = self.client_.get("/me").json()
                self.assertTrue(me["access"]["career"])
                self.assertEqual(self.client_.get("/me/onboarding").json()["state"], state)
                self.assertEqual(self.client_.get("/me/profile/strength").status_code, 200)


class OwnershipTests(ProfileTestCase):  # X1
    def setUp(self):
        super().setUp()
        self.other = make_user("grace@example.test", candidate=True)
        self.other_client = signed_in(self.other)
        self.foreign = self.add("experience", EXPERIENCE, client=self.other_client).json()["entry"]

    def test_foreign_entries_are_not_found(self):
        path = f"/me/profile/experience/{self.foreign['id']}"
        self.assertError(self.client_.patch(path, {"title": "Mine now"}), 404, "not_found")
        self.assertError(self.client_.delete(path), 404, "not_found")
        # Same ID under another section name, and an unknown ID: identical answers.
        self.assertError(
            self.client_.delete(f"/me/profile/skills/{self.foreign['id']}"), 404, "not_found"
        )
        self.assertError(
            self.client_.delete(f"/me/profile/experience/{uuid.uuid4()}"), 404, "not_found"
        )
        self.assertEqual(Experience.objects.get(pk=self.foreign["id"]).title, "Junior analyst")
        self.assertEqual(self.profile()["experience"], [])
        self.assertEqual(len(self.profile(self.other_client)["experience"]), 1)

    def test_each_session_sees_only_its_own_profile(self):
        self.patch_profile({"headline": "Ada's"})
        self.assertEqual(self.profile(self.other_client)["headline"], "")
        self.assertNotEqual(self.profile()["id"], self.profile(self.other_client)["id"])

    def routes(self):
        entry = f"/me/profile/experience/{self.foreign['id']}"
        return [
            ("get", "/me/profile", None),
            ("patch", "/me/profile", {"revision": 1, "headline": "x"}),
            ("get", "/me/profile/strength", None),
            ("get", "/me/profile/options", None),
            ("post", "/me/profile/skills", {"name": "x"}),
            ("patch", entry, {"title": "x"}),
            ("delete", entry, None),
            ("get", "/me/onboarding", None),
            ("put", "/me/onboarding", {"current_step": "choose_path"}),
            ("post", "/me/onboarding/complete", None),
        ]

    def call(self, client, method, path, body):
        if method in ("get", "delete"):
            return getattr(client, method)(path)
        return getattr(client, method)(path, body)

    def test_non_candidates_are_refused(self):
        org = make_org("example-org")
        recruiter = make_user("rec@example.test")
        add_member(recruiter, org, role="owner")
        admin = make_user("admin@example.test", platform_admin=True)
        clients = {"employer": mfa_client(recruiter), "admin": mfa_client(admin)}
        for who, client in clients.items():
            for method, path, body in self.routes():
                with self.subTest(who=who, method=method, path=path):
                    self.assertError(self.call(client, method, path, body), 403, "not_candidate")
        self.assertFalse(CandidateProfile.objects.filter(user__in=[recruiter, admin]).exists())
        self.assertEqual(Experience.objects.get(pk=self.foreign["id"]).title, "Junior analyst")

    def test_anonymous_is_refused(self):
        anonymous = ApiClient()
        for method, path, body in self.routes():
            with self.subTest(method=method, path=path):
                self.assertError(self.call(anonymous, method, path, body), 401, "not_authenticated")

    def test_dual_account_reaches_only_its_own_candidate_data(self):
        org = make_org("dual-org")
        add_member(self.user, org, role="recruiter")
        client = mfa_client(self.user)
        self.assertError(
            client.patch(f"/me/profile/experience/{self.foreign['id']}", {"title": "x"}),
            404,
            "not_found",
        )
        self.assertEqual(self.profile(client)["experience"], [])
