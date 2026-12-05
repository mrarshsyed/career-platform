"""DRF permission classes. Each failure maps to a documented error code."""

from __future__ import annotations

from rest_framework import permissions, status

from apps.core.errors import ApiError

from .access import has_platform_permission, is_privileged, mfa_verified


def mfa_required() -> ApiError:
    return ApiError(
        "mfa_required", "Two-factor verification is required.", status.HTTP_403_FORBIDDEN
    )


def permission_denied() -> ApiError:
    return ApiError(
        "permission_denied", "You do not have permission to do this.", status.HTTP_403_FORBIDDEN
    )


class IsPrivileged(permissions.BasePermission):
    """Authenticated platform admin or active member (MFA not yet required)."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if not is_privileged(request.user):
            raise permission_denied()
        return True


class IsPlatformAdmin(permissions.BasePermission):
    """``platform_role=platform_admin`` and MFA verified in this session."""

    def has_permission(self, request, view):
        user = request.user
        if not user.is_authenticated:
            return False
        if not user.is_platform_admin:
            raise permission_denied()
        if not mfa_verified(user):
            raise mfa_required()
        return True


class HasPlatformPermission(IsPlatformAdmin):
    """``IsPlatformAdmin`` plus an explicit grant of ``view.platform_permission``
    (Package 6A). A refusal by a missing grant calls ``view.permission_refused`` (if
    defined) so the view can audit it, then raises ``403 permission_denied``."""

    def has_permission(self, request, view):
        if not super().has_permission(request, view):
            return False
        if not has_platform_permission(request.user, view.platform_permission):
            refused = getattr(view, "permission_refused", None)
            if refused is not None:
                refused(request)
            raise permission_denied()
        return True
