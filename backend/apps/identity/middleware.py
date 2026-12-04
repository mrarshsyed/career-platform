"""Absolute session deadlines (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

from django.contrib.auth import logout
from django.utils import timezone

from . import sessions


class SessionDeadlineMiddleware:
    """Ends sessions past their absolute deadline; tightens, never extends, the expiry.

    Runs after authentication and OTP middleware, before any view, on every request.
    The deadline depends on the account's privilege read fresh from the database, so a
    candidate session that gains a membership is limited to the privileged lifetime
    from the original sign-in (and ends at once if that has already passed).
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        user = request.user
        if user.is_authenticated:
            deadline = sessions.deadline(request, user)
            if deadline is None or timezone.now() >= deadline:
                logout(request)  # flushes the session; the request continues anonymously
            elif request.session.get_expiry_date() > deadline:
                request.session.set_expiry(deadline)
        return self.get_response(request)
