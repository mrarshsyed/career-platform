"""Session registry, absolute deadlines, rotation and revocation.

Every authenticated session has an absolute deadline counted from sign-in:
14 days for candidates and 12 hours while the account is privileged (any
active membership or the platform-admin role). The deadline is stored as a
fixed expiry datetime, so later session writes (MFA rotation, organization
switching) never extend it. ``SessionDeadlineMiddleware`` re-evaluates the
deadline on every request against the account's current privilege, so a
session that becomes privileged after a role or membership change keeps at
most the privileged lifetime measured from the original sign-in.
"""

from __future__ import annotations

from datetime import UTC, datetime, timedelta

from django.conf import settings
from django.contrib.sessions.models import Session
from django.utils import timezone

from .access import is_privileged
from .models import User, UserSession

AUTHENTICATED_AT_KEY = "cp_authenticated_at"


def register(user: User, session_key: str | None) -> None:
    if session_key:
        UserSession.objects.update_or_create(session_key=session_key, defaults={"user": user})


def start(request, user: User) -> None:
    """Record the sign-in time and set the absolute expiry. Call right after ``login``."""
    now = timezone.now()
    request.session[AUTHENTICATED_AT_KEY] = now.timestamp()
    request.session.set_expiry(_deadline_from(now, user))


def _deadline_from(started: datetime, user: User) -> datetime:
    age = settings.PRIVILEGED_SESSION_AGE if is_privileged(user) else settings.CANDIDATE_SESSION_AGE
    return started + timedelta(seconds=age)


def deadline(request, user: User) -> datetime | None:
    """The session's absolute deadline for the account's current privilege, or ``None``
    when the session has no recorded sign-in time (treated as expired)."""
    raw = request.session.get(AUTHENTICATED_AT_KEY)
    if not isinstance(raw, int | float) or isinstance(raw, bool):
        return None
    return _deadline_from(datetime.fromtimestamp(raw, tz=UTC), user)


def rotate(request) -> None:
    """Issue a new session key (after MFA) and move the registry entry with it.

    ``cycle_key`` keeps the session data, including the sign-in time and the fixed
    expiry datetime, so rotation never extends the deadline."""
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
