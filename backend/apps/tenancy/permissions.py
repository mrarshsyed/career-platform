"""Employer permissions. Every check re-reads membership state from the database."""

from __future__ import annotations

from rest_framework import permissions, status

from apps.core.errors import ApiError
from apps.identity.access import mfa_verified
from apps.identity.permissions import mfa_required, permission_denied

from .context import has_employer_membership, resolve_active_membership


class IsEmployer(permissions.BasePermission):
    """An active membership in an active organization, and MFA verified in this session."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if not has_employer_membership(request.user):
            raise permission_denied()
        if not mfa_verified(request.user):
            raise mfa_required()
        return True


class HasActiveOrganization(permissions.BasePermission):
    """Sets ``request.membership`` from the re-validated active organization."""

    def has_permission(self, request, view):
        membership = resolve_active_membership(request)
        if membership is None:
            raise ApiError(
                "no_active_organization",
                "Select an organization first.",
                status.HTTP_403_FORBIDDEN,
            )
        request.membership = membership
        return True
