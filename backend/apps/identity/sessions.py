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
from django.contrib.auth import logout
from django.contrib.sessions.models import Session
from django.db import transaction
from django.utils import timezone

from .access import is_privileged
from .models import User, UserSession

AUTHENTICATED_AT_KEY = "cp_authenticated_at"


class SessionRevoked(Exception):
    """The session was revoked or ended before it could be rotated."""


def lock_account(user: User) -> None:
    """Take the account row lock. Revocation and MFA rotation both hold it, so they
    are serialized per user. Must be called inside a transaction."""
    User.objects.select_for_update().filter(pk=user.pk).first()


def discard_current(request) -> None:
    """End whatever session the request carries before a password sign-in, so the new
    sign-in never inherits its data (MFA verification, active organization, deadline).
    """
    if request.user.is_authenticated:
        logout(request)  # flushes the session and removes its registry entry
    else:
        request.session.flush()


def register(user: User, session_key: str | None, *, lineage=None) -> None:
    """Record a session key for the user. Without ``lineage`` (a sign-in) the key
    starts a new logical session; rotation passes the lineage it carries over."""
    if session_key:
        defaults = {"user": user, "replaced_at": None}
        if lineage is not None:
            defaults["lineage"] = lineage
        UserSession.objects.update_or_create(session_key=session_key, defaults=defaults)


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


def _is_live(session_key: str | None, user: User) -> bool:
    if not session_key:
        return False
    return (
        UserSession.objects.filter(
            session_key=session_key, user_id=user.pk, replaced_at__isnull=True
        ).exists()
        and Session.objects.filter(session_key=session_key, expire_date__gt=timezone.now()).exists()
    )


def rotate(request) -> None:
    """Issue a new session key (after MFA) and move the registry entry with it.

    Holds the account row lock (the same lock ``revoke`` takes) and re-checks, under
    it, that the original session still exists and is registered, immediately before
    creating the replacement. A session revoked while the MFA request was in flight
    therefore raises ``SessionRevoked`` instead of being recreated under a new key;
    and a revocation that starts after this point waits for the lock and then also
    finds (and deletes) the replacement. When called inside a larger transaction, the
    lock is held until that transaction ends.

    ``cycle_key`` keeps the session data, including the sign-in time and the fixed
    expiry datetime, so rotation never extends the deadline.

    The replacement joins the original's lineage and the original key stays recorded
    as replaced, so a sign-out still carrying the original key ends the replacement
    too (see ``end``)."""
    with transaction.atomic():
        lock_account(request.user)
        old_key = request.session.session_key
        if not _is_live(old_key, request.user):
            raise SessionRevoked
        lineage = UserSession.objects.get(session_key=old_key).lineage
        request.session.cycle_key()
        new_key = request.session.session_key
        UserSession.objects.filter(session_key=old_key).update(replaced_at=timezone.now())
        register(request.user, new_key, lineage=lineage)


def end(request) -> None:
    """Sign out: end the request's logical session under every key it has had.

    Takes the account row lock that ``rotate`` holds, then finds the lineage of the
    key the request carries (live or already replaced) and deletes every session in
    that lineage. If sign-out commits first, a rotation in flight finds its original
    session gone and raises ``SessionRevoked``; if rotation commits first, its
    replacement belongs to the same lineage and is deleted here. Other sessions of the
    account (other lineages) are untouched."""
    # The key the request carried. ``request.session.session_key`` is reset to None
    # when that key's row is already gone (replaced by a rotation that committed first),
    # but the replaced key is still recorded in the registry with its lineage.
    key = request.COOKIES.get(settings.SESSION_COOKIE_NAME) or request.session.session_key
    owner = (
        UserSession.objects.filter(session_key=key).values_list("user_id", flat=True).first()
        if key
        else None
    )
    if owner is not None:
        with transaction.atomic():
            User.objects.select_for_update().filter(pk=owner).first()
            lineage = (
                UserSession.objects.filter(session_key=key, user_id=owner)
                .values_list("lineage", flat=True)
                .first()
            )
            if lineage is not None:
                entries = UserSession.objects.filter(user_id=owner, lineage=lineage)
                Session.objects.filter(
                    session_key__in=list(entries.values_list("session_key", flat=True))
                ).delete()
                entries.delete()
    logout(request)  # flushes the request's session and clears the cookie


def revoke(user: User, *, except_key: str | None = None) -> int:
    """Delete the user's sessions (optionally keeping one). Returns how many were revoked.

    Holds the account row lock, so it is serialized with MFA rotation (see ``rotate``)."""
    with transaction.atomic():
        lock_account(user)
        entries = UserSession.objects.filter(user=user)
        if except_key:
            kept = UserSession.objects.filter(session_key=except_key, user=user)
            entries = entries.exclude(lineage__in=kept.values("lineage"))
        keys = list(entries.values_list("session_key", flat=True))
        revoked = entries.filter(replaced_at__isnull=True).count()
        Session.objects.filter(session_key__in=keys).delete()
        entries.delete()
    return revoked
