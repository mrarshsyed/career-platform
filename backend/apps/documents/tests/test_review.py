"""Checkpoint 2: review, confirmation and rejection of extraction drafts (U12, U13,
U16). Synthetic CVs only."""

from __future__ import annotations

from apps.candidates.models import Experience, Skill
from apps.core.testing import ApiTestCase
from apps.documents.models import ExtractionDraft
from apps.documents.testing import PipelineMixin, run_pipeline, synthetic_pdf, upload
from apps.tenancy.testing import make_user, signed_in


class ReviewTestCase(PipelineMixin, ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("layla@example.test", candidate=True)
        self.client_ = signed_in(self.user)
        self.document_id = upload(self.client_, synthetic_pdf()).json()["id"]
        run_pipeline()
        self.draft = self.client_.get(f"/me/documents/{self.document_id}/draft").json()
        self.data = self.draft["data"]

    def reviewed_revision(self, client=None):
        """The revision the candidate reviews: from the draft, as the UI reads it."""
        client = client or self.client_
        return client.get(f"/me/documents/{self.document_id}/draft").json()["profile_revision"]

    def confirm(self, body, client=None):
        if "profile_revision" not in body:
            body = {**body, "profile_revision": self.reviewed_revision(client)}
        return (client or self.client_).post(
            f"/me/documents/{self.document_id}/draft/confirm", body
        )

    def item(self, section, index=0, **changes):
        item = dict(self.data[section][index])
        item.update(changes)
        return item

    def profile(self):
        return self.client_.get("/me/profile").json()


class ConfirmTests(ReviewTestCase):
    def test_edited_values_are_applied_with_cv_provenance(self):  # U12
        revision = self.profile()["revision"]
        body = {
            "personal": {"headline": "Senior Data Analyst", "city": "Dubai", "country": "AE"},
            "experience": [self.item("experience", 0, title="Lead Data Analyst")],
            "skills": [self.item("skills", 0), self.item("skills", 1)],
            "languages": [self.item("languages", 1)],
            # Education and certifications rejected: not sent.
        }
        response = self.confirm(body)
        self.assertEqual(response.status_code, 200, response.content)
        profile = response.json()["profile"]
        self.assertEqual(profile["revision"], revision + 1)
        self.assertEqual(profile["headline"], "Senior Data Analyst")
        self.assertEqual(profile["country"], "AE")
        (role,) = profile["experience"]
        self.assertEqual(role["title"], "Lead Data Analyst")  # the candidate's edit
        self.assertEqual((role["source"], role["source_document"]), ("cv", self.document_id))
        self.assertEqual([s["name"] for s in profile["skills"]], ["SQL", "Python"])
        self.assertEqual(profile["education"], [])
        self.assertEqual(profile["certifications"], [])
        decision = response.json()["decision"]
        self.assertEqual(decision["applied"]["experience"], 1)
        self.assertEqual(decision["applied"]["education"], 0)
        draft = self.client_.get(f"/me/documents/{self.document_id}/draft").json()
        self.assertEqual(draft["state"], "confirmed")
        self.assertEqual(
            self.client_.get(f"/me/documents/{self.document_id}").json()["draft"]["state"],
            "confirmed",
        )

    def test_accepted_values_pass_manual_entry_validation(self):  # U12
        cases = [
            ({"experience": [self.item("experience", 0, start_month=None)]}, "experience"),
            (
                {"experience": [self.item("experience", 0, end_month="1999-01", is_current=False)]},
                "experience",
            ),
            ({"personal": {"country": "Atlantis"}}, "personal"),
            ({"skills": [self.item("skills", 0, name="")]}, "skills"),
            ({"skills": [{"item_id": "not-in-draft", "name": "Rust"}]}, "skills"),
            ({"skills": [self.item("skills", 0), self.item("skills", 0)]}, "skills"),
            ({"experience": [self.item("experience", 0, salary="1")]}, "experience"),
        ]
        for body, field in cases:
            with self.subTest(body=str(body)[:60]):
                body = self.assertError(self.confirm(body), 400, "invalid_request")
                self.assertIn(field, body["error"]["fields"])
        self.assertEqual(ExtractionDraft.objects.get().state, "pending_review")
        self.assertEqual(self.profile()["revision"], 1)
        self.assertError(self.confirm({"unknown": 1}), 400, "invalid_request")


class NeverOverwriteTests(ReviewTestCase):  # U13
    def setUp(self):
        super().setUp()
        revision = self.profile()["revision"]
        self.client_.patch("/me/profile", {"revision": revision, "headline": "My own headline"})
        self.client_.post("/me/profile/skills", {"name": "sql", "proficiency": "expert"})
        self.manual = self.client_.post(
            "/me/profile/experience",
            {"title": "Volunteer", "company": "Example Charity", "start_month": "2018-01"},
        ).json()["entry"]

    def test_conflicts_need_explicit_replace(self):
        draft = self.client_.get(f"/me/documents/{self.document_id}/draft").json()
        conflicts = {c["field"]: c for c in draft["conflicts"]}
        self.assertEqual(conflicts["headline"]["current"], "My own headline")
        self.assertEqual(conflicts["headline"]["extracted"], "Data Analyst")

        body = {"personal": {"headline": "Data Analyst", "city": "Dubai"}}
        response = self.assertError(self.confirm(body), 409, "confirmation_required")
        self.assertEqual(response["error"]["fields"]["conflicts"], ["headline"])
        profile = self.profile()
        self.assertEqual((profile["headline"], profile["city"]), ("My own headline", ""))
        self.assertEqual(ExtractionDraft.objects.get().state, "pending_review")

        response = self.confirm({**body, "replace": ["headline"]})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["profile"]["headline"], "Data Analyst")
        self.assertEqual(response.json()["decision"]["replaced"], ["headline"])

    def test_existing_entries_are_never_modified_and_duplicates_are_skipped(self):
        before = Experience.objects.get(pk=self.manual["id"])
        expert = Skill.objects.get(name="sql")
        response = self.confirm(
            {
                "experience": [self.item("experience", 0), self.item("experience", 1)],
                "skills": [self.item("skills", 0), self.item("skills", 1)],  # SQL, Python
            }
        )
        self.assertEqual(response.status_code, 200, response.content)
        decision = response.json()["decision"]
        self.assertEqual(decision["skipped"], {"skills": [self.data["skills"][0]["item_id"]]})
        after = Experience.objects.get(pk=self.manual["id"])
        self.assertEqual(
            (after.title, after.company, after.source, after.updated_at),
            (before.title, before.company, "manual", before.updated_at),
        )
        expert.refresh_from_db()
        self.assertEqual(
            (expert.name, expert.proficiency, expert.source), ("sql", "expert", "manual")
        )
        self.assertEqual(Experience.objects.count(), 3)
        self.assertEqual(sorted(Skill.objects.values_list("name", flat=True)), ["Python", "sql"])


class DecisionOnceTests(ReviewTestCase):
    def test_reject_applies_nothing_and_a_second_decision_is_refused(self):  # U16
        revision = self.profile()["revision"]
        response = self.client_.post(f"/me/documents/{self.document_id}/draft/reject")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.json()["state"], "rejected")
        self.assertEqual(self.profile()["revision"], revision)
        self.assertEqual(self.profile()["skills"], [])
        self.assertError(
            self.client_.post(f"/me/documents/{self.document_id}/draft/reject"),
            409,
            "draft_already_decided",
        )
        self.assertError(
            self.confirm({"skills": [self.item("skills", 0)]}), 409, "draft_already_decided"
        )
        self.assertEqual(self.profile()["skills"], [])

    def test_a_second_confirmation_applies_nothing(self):  # U14 (sequential)
        body = {"skills": [self.item("skills", 0)]}
        self.assertEqual(self.confirm(body).status_code, 200)
        other_device = signed_in(self.user)
        self.assertError(self.confirm(body, other_device), 409, "draft_already_decided")
        self.assertEqual(Skill.objects.count(), 1)


class ReviewedRevisionTests(ReviewTestCase):  # review finding 1
    def test_a_change_on_another_device_refuses_the_confirmation(self):
        reviewed = self.reviewed_revision()
        body = {
            "profile_revision": reviewed,
            "personal": {"headline": "Data Analyst", "city": "Dubai"},
            "skills": [self.item("skills", 0)],
        }
        # Another device changes the profile after the review was loaded.
        other = signed_in(self.user)
        other.patch("/me/profile", {"revision": reviewed, "headline": "Set on my phone"})
        other.post("/me/profile/skills", {"name": "Tableau"})

        response = self.confirm(body)
        error = self.assertError(response, 409, "stale_revision")
        # The newer data comes back, with a refreshed review to compare against.
        self.assertEqual(error["profile"]["headline"], "Set on my phone")
        self.assertEqual(error["profile"]["revision"], reviewed + 2)
        self.assertEqual(error["draft"]["profile_revision"], reviewed + 2)
        self.assertIn("headline", [c["field"] for c in error["draft"]["conflicts"]])
        self.assertEqual(error["draft"]["state"], "pending_review")
        # Nothing was applied, and the newer data is preserved.
        profile = self.profile()
        self.assertEqual((profile["headline"], profile["city"]), ("Set on my phone", ""))
        self.assertEqual([s["name"] for s in profile["skills"]], ["Tableau"])
        self.assertEqual(ExtractionDraft.objects.get().state, "pending_review")

        # The candidate reviews again against the new revision and confirms.
        retry = self.confirm({**body, "profile_revision": reviewed + 2, "replace": ["headline"]})
        self.assertEqual(retry.status_code, 200, retry.content)
        profile = retry.json()["profile"]
        self.assertEqual(profile["headline"], "Data Analyst")
        self.assertEqual(sorted(s["name"] for s in profile["skills"]), ["SQL", "Tableau"])

    def test_without_the_reviewed_revision_nothing_is_applied(self):
        body = {"skills": [self.item("skills", 0)]}
        for value in (None, 0, "one"):
            with self.subTest(value=value):
                payload = body if value is None else {**body, "profile_revision": value}
                response = self.client_.post(
                    f"/me/documents/{self.document_id}/draft/confirm", payload
                )
                error = self.assertError(response, 400, "invalid_request")
                self.assertIn("profile_revision", error["error"]["fields"])
        self.assertEqual(Skill.objects.count(), 0)

    def test_a_revision_ahead_of_the_profile_is_also_refused(self):
        response = self.confirm(
            {"profile_revision": self.reviewed_revision() + 5, "skills": [self.item("skills", 0)]}
        )
        self.assertError(response, 409, "stale_revision")
        self.assertEqual(Skill.objects.count(), 0)
