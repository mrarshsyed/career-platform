"""Checkpoint 3: the Digital Twin and generated CV versions (T1-T9). Synthetic data."""

from __future__ import annotations

import hashlib
import io
import zipfile
from xml.etree import ElementTree

import pypdf

from apps.candidates.models import CandidateProfile
from apps.core.testing import ApiClient, ApiTestCase
from apps.documents.models import CandidateDocument, CvVersion, VersionImmutable
from apps.documents.testing import PipelineMixin, run_pipeline, synthetic_pdf, upload
from apps.files.models import StoredFile
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


class VersionTestCase(PipelineMixin, ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("ada@example.test", candidate=True)
        self.client_ = signed_in(self.user)

    def profile(self, client=None):
        return (client or self.client_).get("/me/profile").json()

    def fill_manually(self):
        revision = self.profile()["revision"]
        self.client_.patch(
            "/me/profile",
            {
                "revision": revision,
                "full_name": "Ada Example",
                "headline": "Junior Analyst",
                "city": "Abu Dhabi",
                "country": "AE",
                "phone": "+971500000000",
                "summary": "Careful with numbers.",
            },
        )
        self.client_.post(
            "/me/profile/experience",
            {
                "title": "Analyst Intern",
                "company": "Example Ltd",
                "start_month": "2024-01",
                "is_current": True,
            },
        )
        self.client_.post("/me/profile/skills", {"name": "Excel", "proficiency": "advanced"})

    def preview_revision(self, client=None):
        """The revision of the preview the candidate looks at, as the UI reads it."""
        return (client or self.client_).get("/me/cv-versions/preview").json()["profile_revision"]

    def generate(self, fmt="pdf", client=None, revision=None):
        client = client or self.client_
        revision = self.preview_revision(client) if revision is None else revision
        return client.post("/me/cv-versions", {"format": fmt, "profile_revision": revision})

    def object_bytes(self, stored: StoredFile) -> bytes:
        return self.s3.get_object(Bucket=self.bucket, Key=stored.clean_key)["Body"].read()


class DigitalTwinTests(VersionTestCase):
    def test_edits_are_reflected_with_provenance(self):  # T1
        self.fill_manually()
        profile = self.profile()
        entry = profile["experience"][0]
        response = self.client_.patch(
            f"/me/profile/experience/{entry['id']}", {"title": "Data Analyst"}
        )
        self.assertEqual(response.status_code, 200, response.content)
        self.client_.patch(
            "/me/profile", {"revision": self.profile()["revision"], "headline": "Data Analyst"}
        )
        after = self.profile()
        self.assertEqual(after["experience"][0]["title"], "Data Analyst")
        self.assertEqual(after["experience"][0]["source"], "manual")
        self.assertIsNone(after["experience"][0]["source_document"])
        self.assertEqual(after["headline"], "Data Analyst")
        self.assertGreater(after["revision"], profile["revision"])


class GenerateTests(VersionTestCase):
    def test_manual_candidate_generates_pdf_and_docx_from_confirmed_facts(self):  # T2
        self.assertFalse(CandidateDocument.objects.exists())
        self.fill_manually()
        pdf = self.generate("pdf")
        self.assertEqual(pdf.status_code, 201, pdf.content)
        docx = self.generate("docx")
        self.assertEqual(docx.status_code, 201, docx.content)
        self.assertEqual((pdf.json()["number"], docx.json()["number"]), (1, 2))

        pdf_version = CvVersion.objects.get(pk=pdf.json()["id"])
        data = self.object_bytes(pdf_version.stored_file)
        self.assertEqual(hashlib.sha256(data).hexdigest(), pdf_version.sha256)
        text = pypdf.PdfReader(io.BytesIO(data)).pages[0].extract_text()
        for fact in ("Ada Example", "Junior Analyst", "Analyst Intern", "Example Ltd", "Excel"):
            self.assertIn(fact, text)
        self.assertIn("Abu Dhabi, United Arab Emirates", text)
        self.assertNotIn("+971500000000", text)  # contact details are not in basic-v1
        self.assertNotIn("ada@example.test", text)

        docx_version = CvVersion.objects.get(pk=docx.json()["id"])
        with zipfile.ZipFile(io.BytesIO(self.object_bytes(docx_version.stored_file))) as archive:
            root = ElementTree.fromstring(archive.read("word/document.xml"))  # noqa: S314 (ours)
        paragraphs = ["".join(t.text or "" for t in p.iter(f"{W}t")) for p in root.iter(f"{W}p")]
        self.assertEqual(paragraphs[0], "Ada Example")
        self.assertIn("Analyst Intern · Example Ltd", paragraphs)
        self.assertIn("Excel (Advanced)", paragraphs)
        self.assertNotIn("+971500000000", "".join(paragraphs))
        # Only snapshot facts plus template headings, month names and separators.
        template_text = {"Profile", "Experience", "Skills", "Jan 2024 \u2013 Present"}
        facts = {"Ada Example", "Junior Analyst", "Abu Dhabi, United Arab Emirates"}
        facts |= {"Careful with numbers.", "Analyst Intern · Example Ltd", "Excel (Advanced)"}
        self.assertEqual(set(paragraphs), facts | template_text)

        for version in (pdf_version, docx_version):
            stored = version.stored_file
            self.assertEqual(
                (stored.purpose, stored.state, stored.owner_user_id),
                ("candidate_generated_cv", "clean", self.user.pk),
            )

    def test_generation_needs_minimum_facts(self):
        # The account's name is prefilled at sign-up; no section entries yet.
        body = self.assertError(self.generate(), 409, "profile_insufficient")
        self.assertEqual(body["error"]["fields"]["missing"], ["experience_education_or_skills"])
        preview = self.client_.get("/me/cv-versions/preview").json()
        self.assertEqual(preview["ready"], False)
        self.assertFalse(CvVersion.objects.exists())
        self.assertFalse(StoredFile.objects.exists())
        self.assertError(self.generate("txt"), 400, "invalid_request")

    def test_preview_matches_the_snapshot_generated_next(self):  # T3
        self.fill_manually()
        preview = self.client_.get("/me/cv-versions/preview").json()
        self.assertTrue(preview["ready"])
        self.assertNotIn("phone", preview["snapshot"])
        version = self.generate().json()
        self.assertEqual(version["snapshot"], preview["snapshot"])
        self.assertEqual(version["profile_revision"], preview["profile_revision"])
        self.assertEqual(
            self.client_.get(f"/me/cv-versions/{version['id']}").json()["snapshot"],
            preview["snapshot"],
        )

    def test_unsupported_characters_refuse_pdf_but_allow_docx(self):  # T7
        self.fill_manually()
        self.client_.patch(
            "/me/profile", {"revision": self.profile()["revision"], "headline": "محلل بيانات"}
        )
        body = self.assertError(self.generate("pdf"), 409, "unsupported_characters")
        self.assertEqual(body["error"]["fields"]["field"], ["headline"])
        self.assertFalse(StoredFile.objects.exists())
        response = self.generate("docx")
        self.assertEqual(response.status_code, 201, response.content)
        self.assertEqual(response.json()["snapshot"]["headline"], "محلل بيانات")


class VersioningTests(VersionTestCase):
    def setUp(self):
        super().setUp()
        self.fill_manually()

    def test_prior_versions_stay_intact_when_the_profile_changes(self):  # T4
        first = CvVersion.objects.get(pk=self.generate().json()["id"])
        first_bytes = self.object_bytes(first.stored_file)
        first_snapshot = dict(first.snapshot)
        self.client_.patch(
            "/me/profile", {"revision": self.profile()["revision"], "headline": "Data Analyst"}
        )
        entry = self.profile()["experience"][0]
        self.client_.delete(f"/me/profile/experience/{entry['id']}")
        second = self.generate()
        self.assertEqual(second.status_code, 201)
        self.assertEqual(second.json()["number"], 2)
        self.assertEqual(second.json()["snapshot"]["headline"], "Data Analyst")
        self.assertEqual(second.json()["snapshot"]["experience"], [])

        first.refresh_from_db()
        self.assertEqual(first.snapshot, first_snapshot)
        self.assertEqual(first.snapshot["headline"], "Junior Analyst")
        again = self.object_bytes(first.stored_file)
        self.assertEqual(again, first_bytes)
        self.assertEqual(hashlib.sha256(again).hexdigest(), first.sha256)
        listing = self.client_.get("/me/cv-versions").json()["versions"]
        self.assertEqual([v["number"] for v in listing], [2, 1])

    def test_regenerating_unchanged_facts_returns_the_existing_version(self):  # T5
        first = self.generate()
        again = self.generate()
        self.assertEqual((first.status_code, again.status_code), (201, 200))
        self.assertEqual(first.json()["id"], again.json()["id"])
        self.assertEqual(CvVersion.objects.count(), 1)
        self.assertEqual(StoredFile.objects.filter(purpose="candidate_generated_cv").count(), 1)

    def test_versions_are_immutable(self):  # T8
        version = CvVersion.objects.get(pk=self.generate().json()["id"])
        version.snapshot = {"full_name": "Someone Else"}
        with self.assertRaises(VersionImmutable):
            version.save()
        version.refresh_from_db()
        self.assertEqual(version.snapshot["full_name"], "Ada Example")
        for method in ("put", "patch", "delete"):
            with self.subTest(method=method):
                path = f"/me/cv-versions/{version.pk}"
                response = (
                    self.client_.delete(path)
                    if method == "delete"
                    else getattr(self.client_, method)(path, {"format": "pdf"})
                )
                self.assertEqual(response.status_code, 405)
        self.assertEqual(CvVersion.objects.count(), 1)

    def test_download_url_for_the_owner(self):
        version = self.generate().json()
        response = self.client_.post(f"/me/cv-versions/{version['id']}/download-url")
        self.assertEqual(response.status_code, 200, response.content)
        self.assertIn("/clean/", response.json()["url"])

    def test_generated_cv_counts_as_a_usable_cv(self):
        self.assertIn("cv", self.profile()["strength"]["missing_required"])
        self.generate()
        self.assertNotIn("cv", self.profile()["strength"]["missing_required"])


class OriginalCvTests(VersionTestCase):
    def test_original_upload_is_untouched_by_review_edits_and_generation(self):  # T6
        data = synthetic_pdf()
        document_id = upload(self.client_, data).json()["id"]
        run_pipeline()
        reviewed = self.client_.get(f"/me/documents/{document_id}/draft").json()
        draft = reviewed["data"]
        confirmed = self.client_.post(
            f"/me/documents/{document_id}/draft/confirm",
            {
                "profile_revision": reviewed["profile_revision"],
                "personal": {"full_name": draft["personal"]["full_name"]},
                "experience": draft["experience"][:1],
                "skills": draft["skills"],
                "replace": ["full_name"],
            },
        )
        self.assertEqual(confirmed.status_code, 200, confirmed.content)
        entry = self.profile()["experience"][0]
        self.client_.patch(f"/me/profile/experience/{entry['id']}", {"title": "Edited title"})
        self.assertEqual(self.generate("pdf").status_code, 201)
        self.assertEqual(self.generate("docx").status_code, 201)

        document = CandidateDocument.objects.get(pk=document_id)
        stored = document.stored_file
        self.assertEqual((stored.purpose, stored.state), ("candidate_cv", "clean"))
        self.assertEqual(self.object_bytes(stored), data)
        self.assertEqual(hashlib.sha256(data).hexdigest(), document.sha256)
        self.assertEqual(stored.sha256, document.sha256)
        listing = self.client_.get("/me/documents").json()["documents"]
        self.assertEqual([d["id"] for d in listing], [document_id])
        self.assertEqual(CvVersion.objects.count(), 2)
        self.assertNotIn(stored.pk, CvVersion.objects.values_list("stored_file_id", flat=True))


class EmployerDenialTests(VersionTestCase):  # T9
    def setUp(self):
        super().setUp()
        self.fill_manually()
        self.version = self.generate().json()
        self.document_id = upload(self.client_, synthetic_pdf()).json()["id"]
        run_pipeline()

    def routes(self):
        v, d = self.version["id"], self.document_id
        return [
            ("get", "/me/profile"),
            ("get", "/me/cv-versions"),
            ("get", "/me/cv-versions/preview"),
            ("post", "/me/cv-versions"),
            ("get", f"/me/cv-versions/{v}"),
            ("post", f"/me/cv-versions/{v}/download-url"),
            ("get", "/me/documents"),
            ("get", f"/me/documents/{d}"),
            ("post", f"/me/documents/{d}/download-url"),
            ("get", f"/me/documents/{d}/draft"),
        ]

    def stored_files(self):
        return [
            CvVersion.objects.get(pk=self.version["id"]).stored_file,
            CandidateDocument.objects.get(pk=self.document_id).stored_file,
        ]

    def test_employers_and_admins_have_no_access(self):
        org = make_org("example-org")
        recruiter = make_user("rec@example.test")
        add_member(recruiter, org, role="owner")
        admin = make_user("admin@example.test", platform_admin=True)
        for who, client in {"employer": mfa_client(recruiter), "admin": mfa_client(admin)}.items():
            for method, path in self.routes():
                with self.subTest(who=who, path=path):
                    response = getattr(client, method)(path)
                    self.assertError(response, 403, "not_candidate")
            for stored in self.stored_files():
                with self.subTest(who=who, file=stored.purpose):
                    response = client.post(f"/files/{stored.pk}/download-url")
                    self.assertError(response, 404, "not_found")

    def test_another_candidate_gets_not_found(self):
        other = signed_in(make_user("omar@example.test", candidate=True))
        for method, path in self.routes():
            if not ("/cv-versions/" in path or "/documents/" in path) or path.endswith("preview"):
                continue
            with self.subTest(path=path):
                self.assertError(getattr(other, method)(path), 404, "not_found")
        self.assertEqual(other.get("/me/cv-versions").json(), {"versions": []})
        for stored in self.stored_files():
            self.assertError(other.post(f"/files/{stored.pk}/download-url"), 404, "not_found")
        self.assertEqual(CvVersion.objects.count(), 1)
        self.assertEqual(CandidateProfile.objects.get(user=self.user).cv_versions.count(), 1)

    def test_anonymous_is_refused(self):
        for method, path in self.routes():
            with self.subTest(path=path):
                self.assertError(getattr(ApiClient(), method)(path), 401, "not_authenticated")


class ReviewedPreviewTests(VersionTestCase):  # review finding 1
    def setUp(self):
        super().setUp()
        self.fill_manually()

    def test_a_change_on_another_device_refuses_generation(self):
        seen = self.client_.get("/me/cv-versions/preview").json()
        other = signed_in(self.user)
        other.patch(
            "/me/profile", {"revision": seen["profile_revision"], "headline": "Set on my phone"}
        )

        response = self.generate("pdf", revision=seen["profile_revision"])
        error = self.assertError(response, 409, "stale_revision")
        fresh = error["preview"]
        self.assertEqual(fresh["profile_revision"], seen["profile_revision"] + 1)
        self.assertEqual(fresh["snapshot"]["headline"], "Set on my phone")
        self.assertFalse(CvVersion.objects.exists())
        self.assertFalse(StoredFile.objects.filter(purpose="candidate_generated_cv").exists())
        self.assertEqual(self.profile()["headline"], "Set on my phone")  # newer data kept

        # Generating from the refreshed preview uses exactly what was shown.
        again = self.generate("pdf", revision=fresh["profile_revision"])
        self.assertEqual(again.status_code, 201, again.content)
        self.assertEqual(again.json()["snapshot"], fresh["snapshot"])

    def test_an_existing_version_is_not_returned_for_a_stale_preview(self):
        first = self.generate("pdf")
        self.assertEqual(first.status_code, 201)
        old = first.json()["profile_revision"]
        self.client_.patch("/me/profile", {"revision": old, "headline": "Changed"})
        self.assertError(self.generate("pdf", revision=old), 409, "stale_revision")
        self.assertEqual(CvVersion.objects.count(), 1)

    def test_the_preview_revision_is_required(self):
        for body in ({"format": "pdf"}, {"format": "pdf", "profile_revision": 0}):
            with self.subTest(body=body):
                error = self.assertError(
                    self.client_.post("/me/cv-versions", body), 400, "invalid_request"
                )
                self.assertIn("profile_revision", error["error"]["fields"])
        self.assertFalse(CvVersion.objects.exists())
