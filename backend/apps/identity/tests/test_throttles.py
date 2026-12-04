"""Authentication endpoints are rate-limited per IP and per email."""

from __future__ import annotations

from apps.core.testing import ApiClient, ApiTestCase
from apps.core.throttles import _Throttle


class ThrottleTests(ApiTestCase):
    def test_login_limited_per_email(self):
        client = ApiClient()
        body = {"email": "victim@example.test", "password": "wrong-password"}
        for _ in range(10):
            self.assertEqual(client.post("/auth/login", body).status_code, 400)
        response = client.post("/auth/login", body)
        self.assertError(response, 429, "throttled")
        self.assertIn("Retry-After", response.headers)
        # The same IP can still try another account (per-email limit, not yet per-IP).
        other = client.post("/auth/login", {"email": "x@example.test", "password": "y"})
        self.assertEqual(other.status_code, 400)

    def test_email_key_is_normalized(self):
        client = ApiClient()
        for i in range(3):
            email = "Victim@Example.test" if i % 2 else " victim@example.test"
            self.assertEqual(
                client.post("/auth/password-reset/request", {"email": email}).status_code, 202
            )
        self.assertError(
            client.post("/auth/password-reset/request", {"email": "VICTIM@example.test"}),
            429,
            "throttled",
        )

    def test_login_limited_per_ip(self):
        client = ApiClient()
        for i in range(30):
            client.post("/auth/login", {"email": f"u{i}@example.test", "password": "x"})
        self.assertError(
            client.post("/auth/login", {"email": "new@example.test", "password": "x"}),
            429,
            "throttled",
        )

    def test_register_limited(self):
        client = ApiClient()
        body = {
            "email": "a@example.test",
            "password": "a-very-strong-passphrase-1",
            "full_name": "A",
        }
        for _ in range(3):
            self.assertEqual(client.post("/auth/register", body).status_code, 202)
        self.assertError(client.post("/auth/register", body), 429, "throttled")

    def test_multi_unit_rates_parse(self):
        throttle = _Throttle.__new__(_Throttle)
        self.assertEqual(throttle.parse_rate("10/15m"), (10, 900))
        self.assertEqual(throttle.parse_rate("30/hour"), (30, 3600))
        self.assertEqual(throttle.parse_rate("5/d"), (5, 86400))
