"""Session registry, rotation and revocation."""

from __future__ import annotations

from django.contrib.sessions.models import Session

from .models import User, UserSession


def register(user: User, session_key: str | None) -> None:
    if session_key:
        UserSession.objects.update_or_create(session_key=session_key, defaults={"user": user})


def rotate(request) -> None:
    """Issue a new session key (after MFA) and move the registry entry with it."""
    old_key = request.session.session_key
    request.session.cycle_key()
    new_key = request.session.session_key
    UserSession.objects.filter(session_key=old_key).delete()
    register(request.user, new_key)


def revoke(user: User, *, except_key: str | None = None) -> int:
    """Delete the user's sessions (optionally keeping one). Returns how many were revoked."""
    entries = UserSession.objects.filter(user=user)
    if except_key:
        entries = entries.exclude(session_key=except_key)
    keys = list(entries.values_list("session_key", flat=True))
    Session.objects.filter(session_key__in=keys).delete()
    entries.delete()
    return len(keys)
