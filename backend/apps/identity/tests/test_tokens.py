"""Expired, reused, tampered and cross-purpose tokens fail."""

from __future__ import annotations

from datetime import datetime, timedelta
from unittest import mock

from django.core import mail

from apps.core.testing import DEFAULT_PASSWORD, ApiClient, ApiTestCase, delivered, link_params
from apps.identity import emails
from apps.identity.models import User
from apps.identity.tokens import (
    email_verification_tokens,
    encode_uid,
    invitation_tokens,
    password_reset_tokens,
)

NEW_PASSWORD = "another-strong-passphrase-19"


def later(hours: float):
    return datetime.now() + timedelta(hours=hours)


class TokenTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.client_ = ApiClient()
        self.user = User.objects.create_user(
            email="grace@example.test",
            password=DEFAULT_PASSWORD,
            full_name="Grace",
            is_candidate=True,
        )
        self.user.email_verified_at = self.user.date_joined
        self.user.save()

    def unverify(self):
        self.user.email_verified_at = None
        self.user.set_unusable_password()
        self.user.save()

    def verify(self, params, password=NEW_PASSWORD):
        return self.client_.post("/auth/verify-email", {**params, "password": password})

    def reset(self, params, password=NEW_PASSWORD):
        return self.client_.post(
            "/auth/password-reset/confirm", {**params, "new_password": password}
        )

    def test_verification_token_expires_after_24_hours(self):
        self.unverify()
        delivered(emails.send_verification, self.user)
        params = link_params(mail.outbox[-1])
        with mock.patch.object(email_verification_tokens, "_now", return_value=later(24.1)):
            self.assertError(self.verify(params), 400, "invalid_token")
        with mock.patch.object(email_verification_tokens, "_now", return_value=later(23.9)):
            self.assertEqual(self.verify(params).status_code, 200)

    def test_reset_token_expires_after_1_hour(self):
        delivered(emails.send_password_reset, self.user)
        params = link_params(mail.outbox[-1])
        with mock.patch.object(password_reset_tokens, "_now", return_value=later(1.1)):
            self.assertError(self.reset(params), 400, "invalid_token")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(DEFAULT_PASSWORD))

    def test_invitation_token_lasts_72_hours_and_is_single_use(self):
        self.user.set_unusable_password()
        self.user.save()
        delivered(emails.send_invitation, self.user, "Welcome.")
        params = link_params(mail.outbox[-1])
        with mock.patch.object(invitation_tokens, "_now", return_value=later(72.1)):
            self.assertError(self.reset(params), 400, "invalid_token")
        with mock.patch.object(invitation_tokens, "_now", return_value=later(71)):
            self.assertEqual(self.reset(params).status_code, 200)
        self.assertError(self.reset(params, "yet-another-passphrase-55"), 400, "invalid_token")
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password(NEW_PASSWORD))
        self.assertTrue(self.user.email_verified)

    def test_reset_token_reused_fails(self):
        delivered(emails.send_password_reset, self.user)
        params = link_params(mail.outbox[-1])
        self.assertEqual(self.reset(params).status_code, 200)
        self.assertError(self.reset(params, "different-passphrase-88"), 400, "invalid_token")

    def test_reset_token_invalidated_by_later_login(self):
        delivered(emails.send_password_reset, self.user)
        params = link_params(mail.outbox[-1])
        self.user.email_verified_at = self.user.date_joined
        self.user.save()
        self.client_.post("/auth/login", {"email": self.user.email, "password": DEFAULT_PASSWORD})
        self.assertError(self.reset(params), 400, "invalid_token")

    def test_tokens_are_not_interchangeable(self):
        uid = encode_uid(self.user)
        verification = {"uid": uid, "token": email_verification_tokens.make_token(self.user)}
        reset = {"uid": uid, "token": password_reset_tokens.make_token(self.user)}
        self.assertError(self.reset(verification), 400, "invalid_token")
        self.assertError(self.verify(reset), 400, "invalid_token")

    def test_token_for_another_user_fails(self):
        other = User.objects.create_user(
            email="other@example.test", password=DEFAULT_PASSWORD, full_name="Other"
        )
        params = {"uid": encode_uid(other), "token": password_reset_tokens.make_token(self.user)}
        self.assertError(self.reset(params), 400, "invalid_token")

    def test_tampered_and_malformed_tokens_fail(self):
        uid = encode_uid(self.user)
        good = password_reset_tokens.make_token(self.user)
        for params in (
            {"uid": uid, "token": good[:-1] + ("a" if good[-1] != "a" else "b")},
            {"uid": uid, "token": "garbage"},
            {"uid": "not-base64!", "token": good},
            {"uid": encode_uid(type("U", (), {"pk": "nope"})()), "token": good},
        ):
            self.assertError(self.reset(params), 400, "invalid_token")

    def test_password_policy_checked_only_after_valid_token(self):
        delivered(emails.send_password_reset, self.user)
        params = link_params(mail.outbox[-1])
        body = self.assertError(self.reset(params, "short"), 400, "invalid_request")
        self.assertIn("new_password", body["error"]["fields"])
        # The token was not consumed by the failed attempt.
        self.assertEqual(self.reset(params).status_code, 200)

    def test_inactive_user_cannot_reset(self):
        delivered(emails.send_password_reset, self.user)
        params = link_params(mail.outbox[-1])
        User.objects.filter(pk=self.user.pk).update(is_active=False)
        self.assertError(self.reset(params), 400, "invalid_token")
        mail.outbox = []
        self.client_.post("/auth/password-reset/request", {"email": self.user.email})
        self.assertEqual(mail.outbox, [])
