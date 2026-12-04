"""Acceptance: register, verify, sign in, access career, recover, sign out."""

from __future__ import annotations

from django.contrib.sessions.models import Session
from django.core import mail

from apps.audit.models import AuditEvent
from apps.core.testing import DEFAULT_PASSWORD, ApiClient, ApiTestCase, link_params
from apps.identity.models import User, UserSession

EMAIL = "ada@example.test"
NEW_PASSWORD = "an-entirely-new-passphrase-77"


class CandidateJourneyTests(ApiTestCase):
    def register(self, client=None, email=EMAIL, password=DEFAULT_PASSWORD):
        client = client or ApiClient()
        return client.post(
            "/auth/register", {"email": email, "password": password, "full_name": "Ada Lovelace"}
        )

    def test_full_journey(self):
        client = ApiClient()

        # Register: 202, one verification email, unverified candidate.
        response = self.register(client, email="  Ada@Example.TEST ")
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"status": "verification_sent"})
        user = User.objects.get(email=EMAIL)
        self.assertTrue(user.is_candidate)
        self.assertFalse(user.email_verified)
        self.assertEqual(user.platform_role, "")
        self.assertEqual(len(mail.outbox), 1)
        verification = link_params(mail.outbox[0])

        # Sign-in is refused until verified (only after a correct password).
        response = client.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        self.assertError(response, 403, "email_not_verified")

        # Verify.
        response = client.post("/auth/verify-email", verification)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "verified"})
        user.refresh_from_db()
        self.assertTrue(user.email_verified)

        # The verification link is single-use.
        self.assertError(client.post("/auth/verify-email", verification), 400, "invalid_token")

        # Sign in and access the career area.
        response = client.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        self.assertEqual(response.status_code, 200)
        me = response.json()["user"]
        self.assertEqual(me["access"], {"career": True, "employer": False, "admin": False})
        self.assertEqual(me["mfa"], {"required": False, "enrolled": False, "verified": False})
        self.assertEqual(me["memberships"], [])
        self.assertIsNone(me["platform_role"])
        self.assertEqual(client.get("/me").json()["email"], EMAIL)
        first_session = client.session_key
        self.assertTrue(UserSession.objects.filter(session_key=first_session).exists())

        # Recover the account from a second browser.
        other = ApiClient()
        response = other.post("/auth/password-reset/request", {"email": EMAIL})
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"status": "reset_requested"})
        reset = link_params(mail.outbox[-1])
        response = other.post(
            "/auth/password-reset/confirm", {**reset, "new_password": NEW_PASSWORD}
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"status": "password_reset"})

        # The existing session was revoked by the reset.
        self.assertFalse(Session.objects.filter(session_key=first_session).exists())
        self.assertError(client.get("/me"), 401, "not_authenticated")

        # The reset link is single-use; the old password no longer works.
        response = other.post("/auth/password-reset/confirm", {**reset, "new_password": "x" * 20})
        self.assertError(response, 400, "invalid_token")
        response = client.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        self.assertError(response, 400, "invalid_credentials")

        # Sign in with the new password, then sign out.
        response = client.post("/auth/login", {"email": EMAIL, "password": NEW_PASSWORD})
        self.assertEqual(response.status_code, 200)
        session_key = client.session_key
        self.assertEqual(client.post("/auth/logout").status_code, 204)
        self.assertFalse(Session.objects.filter(session_key=session_key).exists())
        self.assertFalse(UserSession.objects.filter(session_key=session_key).exists())
        self.assertError(client.get("/me"), 401, "not_authenticated")

        # Audit trail for the journey.
        events = list(
            AuditEvent.objects.filter(target_user=user).values_list("event_type", "outcome")
        )
        self.assertIn(("email.verified", "success"), events)
        self.assertIn(("email.verification_failed", "failure"), events)
        self.assertIn(("password.reset_completed", "success"), events)
        revoked = AuditEvent.objects.get(target_user=user, event_type="session.revoked")
        self.assertEqual(revoked.metadata, {"reason": "password_reset", "count": 1})

    def test_logout_is_idempotent_and_needs_csrf(self):
        client = ApiClient()
        self.assertEqual(client.post("/auth/logout").status_code, 204)
        self.assertError(client.post("/auth/logout", csrf=False), 403, "csrf_failed")

    def test_session_cookie_flags(self):
        self.register()
        user = User.objects.get(email=EMAIL)
        user.email_verified_at = user.date_joined
        user.save()
        client = ApiClient()
        client.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        cookie = client.http.cookies["cp_session"]
        self.assertTrue(cookie["httponly"])
        self.assertEqual(cookie["samesite"], "Lax")
        self.assertEqual(cookie["path"], "/")
        self.assertEqual(cookie["domain"], "")
        self.assertEqual(int(cookie["max-age"]), 14 * 24 * 3600)

    def test_login_rotates_session_key(self):
        self.register()
        User.objects.filter(email=EMAIL).update(email_verified_at=User.objects.get().date_joined)
        client = ApiClient()
        client.csrf()
        client.http.get("/api/v1/me")  # anonymous request
        client.http.session["probe"] = 1  # force an anonymous session to exist
        before = client.session_key
        client.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        self.assertNotEqual(before, client.session_key)


class EnumerationResistanceTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.client_ = ApiClient()
        User.objects.create_user(
            email=EMAIL, password=DEFAULT_PASSWORD, full_name="Ada", is_candidate=True
        )
        mail.outbox = []

    def test_password_reset_response_identical_for_known_and_unknown(self):
        known = self.client_.post("/auth/password-reset/request", {"email": EMAIL})
        unknown = self.client_.post(
            "/auth/password-reset/request", {"email": "nobody@example.test"}
        )
        self.assertEqual(known.status_code, unknown.status_code)
        self.assertEqual(known.json(), unknown.json())
        self.assertEqual(
            set(known.headers) - {"X-Request-ID"}, set(unknown.headers) - {"X-Request-ID"}
        )
        self.assertEqual(len(mail.outbox), 1)  # only the real account receives mail

    def test_registration_with_existing_email_is_identical_and_creates_nothing(self):
        response = self.client_.post(
            "/auth/register",
            {"email": EMAIL.upper(), "password": DEFAULT_PASSWORD, "full_name": "Impostor"},
        )
        self.assertEqual(response.status_code, 202)
        self.assertEqual(response.json(), {"status": "verification_sent"})
        self.assertEqual(User.objects.count(), 1)
        self.assertEqual(User.objects.get().full_name, "Ada")
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("already has an account", mail.outbox[0].body)
        self.assertNotIn("token=", mail.outbox[0].body)

    def test_login_errors_do_not_distinguish_unknown_email_and_wrong_password(self):
        unknown = self.client_.post(
            "/auth/login", {"email": "nobody@example.test", "password": "whatever-x"}
        )
        wrong = self.client_.post("/auth/login", {"email": EMAIL, "password": "wrong-password"})
        self.assertEqual(unknown.json()["error"]["code"], wrong.json()["error"]["code"])
        self.assertEqual(unknown.json()["error"]["message"], wrong.json()["error"]["message"])

    def test_inactive_account_gets_invalid_credentials(self):
        User.objects.filter(email=EMAIL).update(is_active=False)
        response = self.client_.post("/auth/login", {"email": EMAIL, "password": DEFAULT_PASSWORD})
        self.assertError(response, 400, "invalid_credentials")

    def test_resend_is_identical_for_known_and_unknown(self):
        known = self.client_.post("/auth/verify-email/resend", {"email": EMAIL})
        unknown = self.client_.post("/auth/verify-email/resend", {"email": "x@example.test"})
        self.assertEqual(known.json(), unknown.json())
        self.assertEqual(known.status_code, 202)
        self.assertEqual(len(mail.outbox), 1)


class RegistrationValidationTests(ApiTestCase):
    def test_password_policy_and_unknown_fields(self):
        client = ApiClient()
        body = client.post(
            "/auth/register", {"email": "a@example.test", "password": "short", "full_name": "A"}
        )
        self.assertIn("password", self.assertError(body, 400, "invalid_request")["error"]["fields"])
        response = client.post(
            "/auth/register",
            {
                "email": "a@example.test",
                "password": DEFAULT_PASSWORD,
                "full_name": "A",
                "platform_role": "platform_admin",
            },
        )
        fields = self.assertError(response, 400, "invalid_request")["error"]["fields"]
        self.assertIn("platform_role", fields)
        self.assertFalse(User.objects.exists())

    def test_register_requires_csrf(self):
        response = ApiClient().post(
            "/auth/register",
            {"email": "a@example.test", "password": DEFAULT_PASSWORD, "full_name": "A"},
            csrf=False,
        )
        self.assertError(response, 403, "csrf_failed")
        self.assertFalse(User.objects.exists())

    def test_login_requires_csrf(self):
        response = ApiClient().post("/auth/login", {"email": EMAIL, "password": "x"}, csrf=False)
        self.assertError(response, 403, "csrf_failed")
