"""Active-organization context, re-validated against the database on every request.

The organization is never taken from the client except through
``PUT /session/organization``, which checks for an active membership first. The
stored selection is a hint only: every protected request re-reads the membership
and organization, and clears the selection if either is no longer active.
"""

from __future__ import annotations

from apps.identity.access import mfa_verified
from apps.identity.extensions import AccessProvider

from .models import Membership, Organization

SESSION_KEY = "cp_active_organization"


def active_memberships(user):
    """Active memberships in active organizations, read fresh from the database."""
    if not (user and user.is_authenticated and user.is_active):
        return Membership.objects.none()
    return Membership.objects.select_related("organization").filter(
        user=user,
        status=Membership.Status.ACTIVE,
        organization__status=Organization.Status.ACTIVE,
    )


def has_employer_membership(user) -> bool:
    return active_memberships(user).exists()


def resolve_active_membership(request) -> Membership | None:
    session = request._request.session if hasattr(request, "_request") else request.session
    selected = session.get(SESSION_KEY)
    if not selected:
        return None
    membership = active_memberships(request.user).filter(organization_id=selected).first()
    if membership is None:
        session.pop(SESSION_KEY, None)
    return membership


def select(request, organization_id) -> Membership | None:
    membership = active_memberships(request.user).filter(organization_id=organization_id).first()
    if membership is not None:
        session = request._request.session if hasattr(request, "_request") else request.session
        session[SESSION_KEY] = str(membership.organization_id)
    return membership


def clear(request) -> None:
    session = request._request.session if hasattr(request, "_request") else request.session
    session.pop(SESSION_KEY, None)


def organization_body(organization: Organization) -> dict:
    return {"id": str(organization.id), "name": organization.name, "slug": organization.slug}


# Identity extension ----------------------------------------------------------------------


def _is_privileged(user) -> bool:
    # Any active membership makes a user privileged (MFA required), even if the
    # organization is suspended: the account still holds employer authority.
    return Membership.objects.filter(user=user, status=Membership.Status.ACTIVE).exists()


def _me_fields(request) -> dict:
    memberships = [
        {
            "id": str(m.id),
            "organization": organization_body(m.organization),
            "role": m.role,
            "status": m.status,
        }
        for m in active_memberships(request.user).order_by("organization__name")
    ]
    active = resolve_active_membership(request) if mfa_verified(request.user) else None
    return {
        "memberships": memberships,
        "active_organization": organization_body(active.organization) if active else None,
    }


def _access_flags(request) -> dict:
    return {"employer": mfa_verified(request.user) and has_employer_membership(request.user)}


def _on_mfa_verified(request) -> None:
    memberships = list(active_memberships(request.user)[:2])
    if len(memberships) == 1:
        select(request, memberships[0].organization_id)


PROVIDER = AccessProvider(
    is_privileged=_is_privileged,
    me_fields=_me_fields,
    access_flags=_access_flags,
    on_mfa_verified=_on_mfa_verified,
)
