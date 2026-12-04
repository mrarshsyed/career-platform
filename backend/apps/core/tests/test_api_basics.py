"""Health, request IDs, the error envelope and security headers."""

from __future__ import annotations

import uuid

from apps.core.testing import ApiClient, ApiTestCase


class ApiBasicsTests(ApiTestCase):
    def test_health(self):
        response = ApiClient().get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "ok"})

    def test_request_id_generated_or_kept(self):
        generated = ApiClient().get("/health")["X-Request-ID"]
        self.assertEqual(str(uuid.UUID(generated)), generated)
        incoming = str(uuid.uuid4())
        self.assertEqual(
            ApiClient().get("/health", HTTP_X_REQUEST_ID=incoming)["X-Request-ID"], incoming
        )
        bogus = ApiClient().get("/health", HTTP_X_REQUEST_ID="<script>")["X-Request-ID"]
        self.assertNotEqual(bogus, "<script>")

    def test_unknown_route_returns_json_404(self):
        self.assertError(ApiClient().get("/does-not-exist"), 404, "not_found")
        self.assertError(ApiClient().get("/organization/members/not-a-uuid"), 404, "not_found")

    def test_method_not_allowed(self):
        self.assertError(ApiClient().get("/auth/login"), 405, "method_not_allowed")

    def test_malformed_json(self):
        response = ApiClient().post("/auth/login", raw="{not json")
        self.assertError(response, 400, "invalid_request")

    def test_non_object_json(self):
        response = ApiClient().post("/auth/login", raw="[1, 2]")
        self.assertError(response, 400, "invalid_request")

    def test_csrf_cookie_issued(self):
        client = ApiClient()
        response = client.get("/auth/csrf")
        self.assertEqual(response.json(), {"csrf": "issued"})
        cookie = client.http.cookies["cp_csrftoken"]
        self.assertEqual(cookie["samesite"], "Lax")
        self.assertFalse(cookie["httponly"])

    def test_security_headers(self):
        response = ApiClient().get("/health")
        self.assertEqual(response["X-Frame-Options"], "DENY")
        self.assertEqual(response["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response["Referrer-Policy"], "same-origin")

    def test_django_admin_not_mounted(self):
        self.assertEqual(ApiClient().http.get("/admin/").status_code, 404)
