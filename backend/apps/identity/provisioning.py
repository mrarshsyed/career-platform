"""Shared helpers for provisioning commands (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

from django.core.management.base import CommandError
from django.db import transaction

from . import emails, sessions
from .models import User, normalize_email


def get_or_create_provisioned_user(email: str, full_name: str) -> tuple[User, bool]:
    """Provisioned accounts are not candidates and start with an unusable password.

    The returned row is locked for the rest of the command's transaction."""
    email = normalize_email(email)
    user = User.objects.select_for_update().filter(email=email).first()
    if user is not None:
        if not user.is_active:
            raise CommandError(f"Account {user.pk} is inactive.")
        return user, False
    if not full_name.strip():
        raise CommandError("--name is required for a new account.")
    return User.objects.create_user(email=email, password=None, full_name=full_name.strip()), True


def invitation_pending(user: User) -> bool:
    """True until the mailbox owner has set their own password through a link."""
    return not user.email_verified or not user.has_usable_password()


def require_invitation(user: User, context: str) -> bool:
    """Make an account that has not proven mailbox control activate by invitation only.

    For an unverified account, any password set before verification is discarded (it
    must never become a credential), outstanding verification and invitation links
    are invalidated (both are bound to the password hash), and sessions are revoked.
    The account then cannot sign in, and so cannot reach any privileged area, until
    the invitation is completed. Sends the invitation after the transaction commits.
    Returns whether an invitation was sent.
    """
    if not invitation_pending(user):
        return False
    if not user.email_verified:
        user.set_unusable_password()
        user.save(update_fields=["password"])
        sessions.revoke(user)
    transaction.on_commit(lambda: emails.send_invitation(user, context))
    return True
