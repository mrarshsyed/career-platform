"""Transactional emails. Links point at the frontend; tokens are never logged."""

from __future__ import annotations

from urllib.parse import urlencode

from django.conf import settings
from django.core.mail import send_mail

from .tokens import (
    email_verification_tokens,
    encode_uid,
    invitation_tokens,
    password_reset_tokens,
)


def _link(path: str, user, generator) -> str:
    query = urlencode({"uid": encode_uid(user), "token": generator.make_token(user)})
    return f"{settings.FRONTEND_BASE_URL}{path}?{query}"


def _send(user, subject: str, body: str) -> None:
    send_mail(
        subject=f"{settings.PLATFORM_NAME}: {subject}",
        message=body,
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def send_verification(user) -> None:
    link = _link("/verify-email", user, email_verification_tokens)
    _send(
        user,
        "verify your email address",
        f"Hello {user.full_name},\n\nConfirm your email address to finish creating your "
        f"account:\n\n{link}\n\nThe link expires in 24 hours and works once. If you did not "
        "create an account, ignore this email.\n",
    )


def send_account_exists(user) -> None:
    _send(
        user,
        "someone tried to register with your email",
        f"Hello {user.full_name},\n\nSomeone tried to create an account with this email "
        "address, which already has an account. No new account was created.\n\nIf this was "
        f"you and you forgot your password, reset it at {settings.FRONTEND_BASE_URL}"
        "/password-reset.\n",
    )


def send_password_reset(user) -> None:
    link = _link("/password-reset/confirm", user, password_reset_tokens)
    _send(
        user,
        "reset your password",
        f"Hello {user.full_name},\n\nReset your password with this link:\n\n{link}\n\nThe "
        "link expires in 1 hour and works once. Resetting signs you out everywhere. If you "
        "did not ask for this, ignore this email.\n",
    )


def send_invitation(user, context: str) -> None:
    link = _link("/password-reset/confirm", user, invitation_tokens)
    _send(
        user,
        "set up your account",
        f"Hello {user.full_name},\n\n{context}\n\nSet your password with this link:\n\n{link}"
        "\n\nThe link expires in 72 hours and works once. You will then be asked to set up "
        "two-factor authentication.\n",
    )
