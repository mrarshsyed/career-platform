"""Expiring, single-use tokens built on Django's PasswordResetTokenGenerator.

Each generator has its own salt (tokens are not interchangeable) and lifetime.
Tokens are stateless HMACs over user state that changes when the token is used,
which makes them single-use. ``check_token`` is reimplemented only to apply the
per-generator lifetime instead of the global ``PASSWORD_RESET_TIMEOUT``.
"""

from __future__ import annotations

from django.conf import settings
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.utils.crypto import constant_time_compare
from django.utils.encoding import force_bytes, force_str
from django.utils.http import base36_to_int, urlsafe_base64_decode, urlsafe_base64_encode


class _TimedTokenGenerator(PasswordResetTokenGenerator):
    timeout_setting = "PASSWORD_RESET_TIMEOUT"

    @property
    def timeout(self) -> int:
        return int(getattr(settings, self.timeout_setting))

    def check_token(self, user, token) -> bool:
        if not (user and isinstance(token, str) and token):
            return False
        try:
            ts_b36, _ = token.split("-")
            ts = base36_to_int(ts_b36)
        except ValueError:
            return False
        for secret in [self.secret, *self.secret_fallbacks]:
            if constant_time_compare(self._make_token_with_timestamp(user, ts, secret), token):
                break
        else:
            return False
        return (self._num_seconds(self._now()) - ts) <= self.timeout


class EmailVerificationTokenGenerator(_TimedTokenGenerator):
    key_salt = "career_platform.identity.email_verification"
    timeout_setting = "EMAIL_VERIFICATION_TIMEOUT"

    def _make_hash_value(self, user, timestamp):
        # Using the token sets email_verified_at and the password, so the same token can
        # never verify twice. The password hash is included so that provisioning, which
        # replaces the unusable password of an unverified account, invalidates every
        # verification link sent before it (privileged accounts activate by invitation).
        verified = "" if user.email_verified_at is None else user.email_verified_at.isoformat()
        return f"{user.pk}{user.email}{user.password}{verified}{user.is_active}{timestamp}"


class PasswordResetTokens(_TimedTokenGenerator):
    """Signed state includes the password hash and last login (Django's default)."""

    key_salt = "career_platform.identity.password_reset"
    timeout_setting = "PASSWORD_RESET_TIMEOUT"


class InvitationTokens(_TimedTokenGenerator):
    """Set-password links for provisioned accounts; single-use like password reset."""

    key_salt = "career_platform.identity.invitation"
    timeout_setting = "INVITATION_TIMEOUT"


class EmployerActivationTokens(EmailVerificationTokenGenerator):
    """Employer self-signup activation links (LP-6). Same signed state as email
    verification, so completing either sets the password and verification time and
    retires both; a separate salt keeps the two kinds of link from being swapped.

    Each token is also bound to one signup: the signed value includes the signup ID,
    so a link issued for one signup can never activate another, even one requested for
    the same account in the same second (when the account state is identical). Use
    ``for_signup``; the unbound generator refuses to make or check a token."""

    key_salt = "career_platform.tenancy.employer_activation"
    timeout_setting = "EMAIL_VERIFICATION_TIMEOUT"

    def __init__(self, signup_id=None):
        super().__init__()
        self.signup_id = None if signup_id is None else str(signup_id)

    def for_signup(self, signup_id) -> EmployerActivationTokens:
        return type(self)(signup_id)

    def _make_hash_value(self, user, timestamp):
        if self.signup_id is None:
            raise RuntimeError("Employer activation tokens must be bound to a signup.")
        return f"{super()._make_hash_value(user, timestamp)}signup:{self.signup_id}"


email_verification_tokens = EmailVerificationTokenGenerator()
employer_activation_tokens = EmployerActivationTokens()
password_reset_tokens = PasswordResetTokens()
invitation_tokens = InvitationTokens()


def encode_uid(user) -> str:
    return urlsafe_base64_encode(force_bytes(user.pk))


def decode_uid(uid: str) -> str | None:
    try:
        return force_str(urlsafe_base64_decode(uid))
    except (ValueError, TypeError, UnicodeDecodeError):
        return None
