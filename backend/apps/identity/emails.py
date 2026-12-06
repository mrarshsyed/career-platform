"""Transactional emails, queued in the outbox (docs/package-2b/EMAIL_OUTBOX.md).

The ``send_*`` functions are called from requests and commands. They apply no SMTP
I/O: each writes an outbox row in the caller's transaction, holding a SHA-256 digest
of the link token (never the token) and the token's timestamp. The worker calls the
renderers below at send time. A renderer re-checks the recipient rule and the
address, refuses links past their lifetime, regenerates the token from current
account state with the original timestamp, and sends only if it matches the digest.
A link therefore expires exactly as it would have if sent from the request, and a
message delayed past a change of account state is never sent.
"""

from __future__ import annotations

import hashlib
import uuid
from dataclasses import dataclass
from datetime import timedelta
from urllib.parse import urlencode

from django.conf import settings
from django.utils import timezone

from apps.notifications import outbox, registry
from apps.notifications.models import EmailMessage

from .access import can_activate_by_verification, can_activate_employer
from .tokens import (
    email_verification_tokens,
    employer_activation_tokens,
    encode_uid,
    invitation_tokens,
    password_reset_tokens,
)

Kind = EmailMessage.Kind
State = EmailMessage.State
# account_exists carries no link; it is not worth sending a day late.
ACCOUNT_EXISTS_MAX_AGE = timedelta(hours=24)


def _digest(token: str) -> str:
    return hashlib.sha256(token.encode()).hexdigest()


def _enqueue_link(kind: str, user, generator, context: str = "") -> None:
    timestamp = generator._num_seconds(generator._now())
    token = generator._make_token_with_timestamp(user, timestamp, generator.secret)
    outbox.enqueue(
        kind, user, context=context, token_digest=_digest(token), token_timestamp=timestamp
    )


# Context marker for the job a visitor was viewing (docs/launch/PUBLIC_JOURNEYS.md).
RETURN_JOB_PREFIX = "return-job:"


def send_verification(user, return_job=None) -> None:
    context = f"{RETURN_JOB_PREFIX}{return_job}" if return_job else ""
    _enqueue_link(Kind.VERIFICATION, user, email_verification_tokens, context=context)


def _return_path(message) -> str | None:
    """The candidate job page to continue from, rebuilt from a stored UUID only, so the
    link can never carry an arbitrary destination."""
    if not message.context.startswith(RETURN_JOB_PREFIX):
        return None
    try:
        job_id = uuid.UUID(message.context.removeprefix(RETURN_JOB_PREFIX))
    except ValueError:
        return None
    return f"/career/opportunities/{job_id}"


def send_account_exists(user) -> None:
    outbox.enqueue(Kind.ACCOUNT_EXISTS, user)


def send_password_reset(user) -> None:
    _enqueue_link(Kind.PASSWORD_RESET, user, password_reset_tokens)


def send_invitation(user, context: str) -> None:
    _enqueue_link(Kind.INVITATION, user, invitation_tokens, context=context)


def send_employer_activation(user, signup_id, context: str) -> None:
    """The token is bound to ``signup_id`` (see ``EmployerActivationTokens``)."""
    _enqueue_link(
        Kind.EMPLOYER_ACTIVATION,
        user,
        employer_activation_tokens.for_signup(signup_id),
        context=context,
    )


# Rendering (worker side).


@dataclass(frozen=True)
class _LinkEmail:
    generator: object
    path: str
    rule: object  # callable(user) -> bool: the recipient rule at send time


def _invitation_pending(user) -> bool:
    from .provisioning import invitation_pending

    return user.is_active and invitation_pending(user)


_LINKS = {
    Kind.VERIFICATION: _LinkEmail(
        email_verification_tokens, "/verify-email", can_activate_by_verification
    ),
    Kind.PASSWORD_RESET: _LinkEmail(
        password_reset_tokens,
        "/password-reset/confirm",
        lambda user: user.is_active and user.email_verified,
    ),
    Kind.INVITATION: _LinkEmail(invitation_tokens, "/password-reset/confirm", _invitation_pending),
    # Employer self-signup (LP-6); rendered by apps.tenancy.signup, which passes the
    # generator bound to the signup. The unbound one here refuses to make a token.
    Kind.EMPLOYER_ACTIVATION: _LinkEmail(
        employer_activation_tokens, "/employer/activate", can_activate_employer
    ),
}


def _current_user(message):
    user = type(message.user).objects.filter(pk=message.user_id).first()
    if user is None or user.email != message.recipient:
        raise registry.Skip(State.SUPERSEDED, "address_changed")
    return user


def _link(
    message,
    user,
    next_path: str | None = None,
    extra: dict | None = None,
    generator=None,
) -> str:
    """``generator`` replaces the kind's generator when the token is bound to more than
    the account (employer activation: the signup)."""
    spec = _LINKS[message.kind]
    if not spec.rule(user):
        raise registry.Skip(State.SUPERSEDED, "recipient_rule")
    generator = generator or spec.generator
    if generator._num_seconds(generator._now()) - message.token_timestamp > generator.timeout:
        raise registry.Skip(State.EXPIRED, "link_expired")
    token = generator._make_token_with_timestamp(user, message.token_timestamp, generator.secret)
    if _digest(token) != message.token_digest:
        raise registry.Skip(State.SUPERSEDED, "state_changed")
    params = {"uid": encode_uid(user), "token": token, **(extra or {})}
    if next_path:
        params["next"] = next_path
    query = urlencode(params)
    return f"{settings.FRONTEND_BASE_URL}{spec.path}?{query}"


def _subject(text: str) -> str:
    return f"{settings.PLATFORM_NAME}: {text}"


def render_verification(message) -> registry.Rendered:
    user = _current_user(message)
    link = _link(message, user, _return_path(message))
    return registry.Rendered(
        _subject("verify your email address"),
        f"Hello {user.full_name},\n\nConfirm your email address to finish creating your "
        f"account:\n\n{link}\n\nThe link expires in 24 hours and works once. If you did not "
        "create an account, ignore this email.\n",
    )


def render_account_exists(message) -> registry.Rendered:
    user = _current_user(message)
    if timezone.now() - message.created_at > ACCOUNT_EXISTS_MAX_AGE:
        raise registry.Skip(State.EXPIRED, "too_old")
    return registry.Rendered(
        _subject("someone tried to register with your email"),
        f"Hello {user.full_name},\n\nSomeone tried to create an account with this email "
        "address, which already has an account. No new account was created.\n\nIf this was "
        f"you and you forgot your password, reset it at {settings.FRONTEND_BASE_URL}"
        "/password-reset.\n",
    )


def render_password_reset(message) -> registry.Rendered:
    user = _current_user(message)
    link = _link(message, user)
    return registry.Rendered(
        _subject("reset your password"),
        f"Hello {user.full_name},\n\nReset your password with this link:\n\n{link}\n\nThe "
        "link expires in 1 hour and works once. Resetting signs you out everywhere. If you "
        "did not ask for this, ignore this email.\n",
    )


def render_invitation(message) -> registry.Rendered:
    user = _current_user(message)
    link = _link(message, user)
    return registry.Rendered(
        _subject("set up your account"),
        f"Hello {user.full_name},\n\n{message.context}\n\nSet your password with this link:"
        f"\n\n{link}\n\nThe link expires in 72 hours and works once. You will then be asked "
        "to set up two-factor authentication.\n",
    )


def register_renderers() -> None:
    registry.register(Kind.VERIFICATION, render_verification)
    registry.register(Kind.ACCOUNT_EXISTS, render_account_exists)
    registry.register(Kind.PASSWORD_RESET, render_password_reset)
    registry.register(Kind.INVITATION, render_invitation)
