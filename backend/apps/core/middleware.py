"""Request correlation IDs (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

import uuid
from contextlib import contextmanager
from contextvars import ContextVar

_request_id: ContextVar[str] = ContextVar("request_id", default="")


def current_request_id() -> str:
    return _request_id.get()


@contextmanager
def request_id_scope(request_id: str | None = None):
    """Give non-HTTP work (management commands) its own correlation ID."""
    token = _request_id.set(request_id or str(uuid.uuid4()))
    try:
        yield _request_id.get()
    finally:
        _request_id.reset(token)


def _valid_uuid(value: str) -> bool:
    try:
        return str(uuid.UUID(value)) == value.lower()
    except (ValueError, AttributeError):
        return False


class RequestIdMiddleware:
    """Keeps a valid incoming UUID ``X-Request-ID`` (from the proxy), else generates one."""

    header = "HTTP_X_REQUEST_ID"

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        incoming = request.META.get(self.header, "")
        request_id = incoming.lower() if _valid_uuid(incoming) else str(uuid.uuid4())
        request.request_id = request_id
        token = _request_id.set(request_id)
        try:
            response = self.get_response(request)
        finally:
            _request_id.reset(token)
        response["X-Request-ID"] = request_id
        return response
