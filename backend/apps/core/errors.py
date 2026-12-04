"""Uniform error envelope for every API error (docs/package-2a/API_V1.md)."""

from __future__ import annotations

import logging

from django.http import Http404, JsonResponse
from rest_framework import exceptions, status
from rest_framework.response import Response

from .middleware import current_request_id

logger = logging.getLogger(__name__)


class ApiError(exceptions.APIException):
    """An API error with an explicit machine-readable code."""

    def __init__(self, code: str, message: str, http_status: int, fields=None):
        super().__init__(detail=message, code=code)
        self.status_code = http_status
        self.error_code = code
        self.fields = fields


def error_body(code: str, message: str, fields=None) -> dict:
    body = {"error": {"code": code, "message": message, "request_id": current_request_id()}}
    if fields:
        body["error"]["fields"] = fields
    return body


_DRF_CODES = {
    exceptions.NotAuthenticated: ("not_authenticated", "Authentication is required."),
    exceptions.AuthenticationFailed: ("not_authenticated", "Authentication is required."),
    exceptions.PermissionDenied: (
        "permission_denied",
        "You do not have permission to do this.",
    ),
    exceptions.NotFound: ("not_found", "Not found."),
    exceptions.MethodNotAllowed: ("method_not_allowed", "Method not allowed."),
    exceptions.UnsupportedMediaType: ("invalid_request", "Unsupported media type."),
    exceptions.ParseError: ("invalid_request", "Malformed request body."),
    exceptions.NotAcceptable: ("invalid_request", "Not acceptable."),
}


def exception_handler(exc, context):
    if isinstance(exc, ApiError):
        return Response(error_body(exc.error_code, str(exc.detail), exc.fields), exc.status_code)
    if isinstance(exc, Http404):
        exc = exceptions.NotFound()
    if isinstance(exc, exceptions.Throttled):
        response = Response(
            error_body("throttled", "Too many requests. Try again later."),
            status.HTTP_429_TOO_MANY_REQUESTS,
        )
        if exc.wait is not None:
            response["Retry-After"] = str(int(exc.wait) + 1)
        return response
    if isinstance(exc, exceptions.ValidationError):
        fields = exc.detail if isinstance(exc.detail, dict) else {"non_field_errors": exc.detail}
        return Response(
            error_body("invalid_request", "The request is invalid.", fields),
            status.HTTP_400_BAD_REQUEST,
        )
    for exc_type, (code, message) in _DRF_CODES.items():
        if isinstance(exc, exc_type):
            # CSRF failures from DRF arrive as PermissionDenied with a CSRF message.
            if exc_type is exceptions.PermissionDenied and "CSRF" in str(exc.detail):
                code, message = "csrf_failed", "CSRF verification failed."
            return Response(error_body(code, message), exc.status_code)
    logger.exception("Unhandled API exception")
    return Response(
        error_body("server_error", "An unexpected error occurred."),
        status.HTTP_500_INTERNAL_SERVER_ERROR,
    )


def csrf_failure(request, reason=""):
    """Django's CSRF failure view, returning the JSON envelope instead of HTML."""
    return JsonResponse(error_body("csrf_failed", "CSRF verification failed."), status=403)


def json_404(request, exception=None):
    return JsonResponse(error_body("not_found", "Not found."), status=404)


def json_500(request):
    return JsonResponse(error_body("server_error", "An unexpected error occurred."), status=500)
