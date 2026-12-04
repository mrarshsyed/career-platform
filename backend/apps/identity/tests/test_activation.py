"""Account activation (review finding 1) and the registration switch (owner decision).

A password chosen before email verification must never become a credential: the
mailbox owner sets the first password when completing verification. Privileged
accounts activate only by completing their invitation.
"""

from __future__ import annotations

from django.core import mail
from django.test import override_settings

from apps.audit.models import AuditEvent
from apps.core.testing import DEFAULT_PASSWORD, ApiClient, ApiTestCase, delivered, link_params
from apps.identity import emails
from apps.identity.models import User
from apps.identity.tokens import encode_uid, password_reset_tokens
from apps.tenancy.testing import add_member, make_org, make_user

EMAIL = "mailbox@example.test"
SQUATTER_PASSWORD = "chosen-before-verification-1"
OWNER_PASSWORD = "chosen-by-the-mailbox-owner-2"


def login(email, password):
    return ApiClient().post("/auth/login", {"email": email, "password": password})


class ActivationTests(ApiTestCase):
    def unverified_candidate_with_password(self) -> User:
        """An unverified account that somehow holds a password (e.g. created before this
        fix). The password must still never survive activation."""
        return User.objects.create_user(
            email=EMAIL, password=SQUATTER_PASSWORD, full_name="Someone", is_candidate=True
        )

    def test_registration_never_stores_a_password(self):
        client = ApiClient()
        refused = client.post(
            "/auth/register", {"email": EMAIL, "full_name": "S", "password": SQUATTER_PASSWORD}
        )
        self.assertError(refused, 400, "invalid_request")
        self.assertFalse(User.objects.exists())
        self.assertEqual(
            client.post("/auth/register", {"email": EMAIL, "full_name": "S"}).status_code, 202
        )
        self.assertFalse(User.objects.get(email=EMAIL).has_usable_password())

    def test_verification_replaces_any_earlier_password(self):
        user = self.unverified_candidate_with_password()
        # Before verification the earlier password cannot sign in.
        self.assertError(login(EMAIL, SQUATTER_PASSWORD), 403, "email_not_verified")
        delivered(emails.send_verification, user)
        params = link_params(mail.outbox[-1])
        response = ApiClient().post("/auth/verify-email", {**params, "password": OWNER_PASSWORD})
        self.assertEqual(response.status_code, 200, response.content)
        self.assertError(login(EMAIL, SQUATTER_PASSWORD), 400, "invalid_credentials")
        self.assertEqual(login(EMAIL, OWNER_PASSWORD).status_code, 200)
        event = AuditEvent.objects.get(event_type="email.verified")
        self.assertEqual(event.metadata, {"source": "verification"})

    def test_verification_requires_a_valid_password_and_keeps_the_link(self):
        ApiClient().post("/auth/register", {"email": EMAIL, "full_name": "S"})
        params = link_params(mail.outbox[-1])
        client = ApiClient()
        missing = client.post("/auth/verify-email", params)
        self.assertIn(
            "password", self.assertError(missing, 400, "invalid_request")["error"]["fields"]
        )
        weak = client.post("/auth/verify-email", {**params, "password": "short"})
        self.assertIn("password", self.assertError(weak, 400, "invalid_request")["error"]["fields"])
        self.assertFalse(User.objects.get(email=EMAIL).email_verified)
        ok = client.post("/auth/verify-email", {**params, "password": OWNER_PASSWORD})
        self.assertEqual(ok.status_code, 200)

    def test_policy_errors_need_a_valid_link_first(self):
        ApiClient().post("/auth/register", {"email": EMAIL, "full_name": "S"})
        params = link_params(mail.outbox[-1])
        bad = {**params, "token": "1-garbage", "password": "short"}
        self.assertError(ApiClient().post("/auth/verify-email", bad), 400, "invalid_token")

    def test_registering_an_unverified_address_sends_a_fresh_verification_link(self):
        ApiClient().post("/auth/register", {"email": EMAIL, "full_name": "S"})
        ApiClient().post("/auth/register", {"email": EMAIL, "full_name": "Other"})
        self.assertEqual(len(mail.outbox), 2)
        self.assertIn("/verify-email?uid=", mail.outbox[1].body)
        self.assertEqual(User.objects.get(email=EMAIL).full_name, "S")

    def test_a_reset_link_never_activates_an_unverified_account(self):
        user = self.unverified_candidate_with_password()
        params = {"uid": encode_uid(user), "token": password_reset_tokens.make_token(user)}
        response = ApiClient().post(
            "/auth/password-reset/confirm", {**params, "new_password": OWNER_PASSWORD}
        )
        self.assertError(response, 400, "invalid_token")
        user.refresh_from_db()
        self.assertFalse(user.email_verified)
        # Asking for a reset sends the verification link instead (same public response).
        response = ApiClient().post("/auth/password-reset/request", {"email": EMAIL})
        self.assertEqual(response.json(), {"status": "reset_requested"})
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("/verify-email?uid=", mail.outbox[0].body)

    def test_privileged_accounts_cannot_activate_by_verification(self):
        user = self.unverified_candidate_with_password()
        delivered(emails.send_verification, user)
        params = link_params(mail.outbox[-1])
        add_member(user, make_org("acme"), "owner")  # without the provisioning command
        response = ApiClient().post("/auth/verify-email", {**params, "password": OWNER_PASSWORD})
        self.assertError(response, 400, "invalid_token")
        mail.outbox = []
        for path in ("/auth/verify-email/resend", "/auth/password-reset/request"):
            self.assertEqual(ApiClient().post(path, {"email": EMAIL}).status_code, 202)
        self.assertEqual(mail.outbox, [])  # only the invitation can activate it
        user.refresh_from_db()
        self.assertFalse(user.email_verified)

    def test_platform_admin_cannot_activate_by_verification(self):
        user = self.unverified_candidate_with_password()
        delivered(emails.send_verification, user)
        params = link_params(mail.outbox[-1])
        User.objects.filter(pk=user.pk).update(platform_role="platform_admin")
        response = ApiClient().post("/auth/verify-email", {**params, "password": OWNER_PASSWORD})
        self.assertError(response, 400, "invalid_token")


@override_settings(PUBLIC_REGISTRATION_ENABLED=False)
class RegistrationClosedTests(ApiTestCase):
    def test_status_endpoint_reports_closed(self):
        response = ApiClient().get("/auth/registration")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"open": False})

    def test_register_api_is_closed(self):
        client = ApiClient()
        response = client.post("/auth/register", {"email": EMAIL, "full_name": "S"})
        self.assertError(response, 403, "registration_closed")
        # Refused before CSRF, throttling or validation, so the answer never varies.
        no_csrf = client.post("/auth/register", {"email": EMAIL}, csrf=False)
        self.assertError(no_csrf, 403, "registration_closed")
        self.assertFalse(User.objects.exists())
        self.assertEqual(mail.outbox, [])

    def test_existing_accounts_still_work(self):
        make_user("cand@example.test", candidate=True)
        self.assertEqual(login("cand@example.test", DEFAULT_PASSWORD).status_code, 200)


@override_settings(PUBLIC_REGISTRATION_ENABLED=True)
class RegistrationOpenTests(ApiTestCase):
    def test_status_endpoint_reports_open(self):
        self.assertEqual(ApiClient().get("/auth/registration").json(), {"open": True})
