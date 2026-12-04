"""Session authentication that enforces CSRF on every unsafe request.

DRF's ``SessionAuthentication`` only checks CSRF once a user is authenticated, so
anonymous POSTs (sign-in, registration) would skip it. This class checks CSRF for
every unsafe method first, which also prevents login CSRF.
"""

from __future__ import annotations

from rest_framework import exceptions
from rest_framework.authentication import SessionAuthentication

SAFE_METHODS = ("GET", "HEAD", "OPTIONS", "TRACE")


class CsrfEnforcedSessionAuthentication(SessionAuthentication):
    def authenticate(self, request):
        if request.method not in SAFE_METHODS:
            try:
                self.enforce_csrf(request)
            except exceptions.PermissionDenied as exc:
                raise exceptions.PermissionDenied("CSRF verification failed.") from exc
        user = getattr(request._request, "user", None)
        if not user or not user.is_active:
            return None
        return (user, None)

    def authenticate_header(self, request):
        # Makes DRF answer 401 (not 403) for unauthenticated requests.
        return 'Session realm="api"'
