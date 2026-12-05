"""Platform administration API: organization list (2A) and manual employer
verification (Package 5A, docs/package-5a/API_V1.md), restricted to admins holding
the ``verify_employers`` grant (Package 6A, docs/package-6a/README.md)."""

from __future__ import annotations

from django.db import transaction
from django.db.models import Count, Q
from django.http import Http404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.access import has_platform_permission
from apps.identity.models import PlatformPermissionGrant, User
from apps.identity.permissions import HasPlatformPermission, IsPlatformAdmin, permission_denied
from apps.identity.serializers import StrictSerializer, validated
from apps.tenancy.models import Membership, Organization

MAX_ROWS = 200
VERIFY = PlatformPermissionGrant.Permission.VERIFY_EMPLOYERS


def _user_ref(user) -> dict | None:
    return {"id": str(user.id), "full_name": user.full_name} if user else None


def organization_row(o: Organization, member_count: int) -> dict:
    return {
        "id": str(o.id),
        "name": o.name,
        "slug": o.slug,
        "status": o.status,
        "member_count": member_count,
        "verification_status": o.verification_status,
        "verified_at": o.verified_at.isoformat() if o.verified_at else None,
        "verified_by": _user_ref(o.verified_by),
        "created_at": o.created_at.isoformat(),
    }


def _with_member_count(queryset):
    return queryset.select_related("verified_by").annotate(
        member_count=Count("memberships", filter=Q(memberships__status=Membership.Status.ACTIVE))
    )


class OrganizationListView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def get(self, request):
        organizations = _with_member_count(Organization.objects.all()).order_by("-created_at")
        return Response(
            {
                "organizations": [
                    organization_row(o, o.member_count) for o in organizations[:MAX_ROWS]
                ],
                # The screen shows verify and revoke only when this is true (6A); the
                # verification route enforces it regardless.
                "permissions": {
                    "verify_organizations": has_platform_permission(request.user, VERIFY)
                },
            }
        )


class VerificationInput(StrictSerializer):
    action = serializers.ChoiceField(choices=["verify", "revoke"])


class OrganizationVerificationView(APIView):
    """Manual verification (DEC-5A-2). Verifying records who and when; revoking clears
    both. Each change is audited with the prior and new state; the audit trail keeps
    the history. Only platform admins with MFA and the ``verify_employers`` grant
    (DEC-6A-1); a refused attempt by an admin without the grant is audited (DEC-6A-7).

    The grant is checked again inside the mutation transaction, under the same
    account-row lock (``FOR UPDATE`` on the user) that ``grant_platform_permission`` and
    ``revoke_platform_permission`` take (review fix 1). Lock order: the admin's user
    row, then the organization row. A removal that commits first is seen and the
    attempt is denied and audited without changing the organization; a removal that
    starts later waits until the verification change has committed.

    Revoking also pauses the organization's applicant review (DEC-6A-3): the FOR
    UPDATE lock taken here orders it against employer reads and writes, which hold
    FOR SHARE on the organization row (``apps.applications.pipeline``)."""

    permission_classes = [IsAuthenticated, HasPlatformPermission]
    platform_permission = VERIFY

    def permission_refused(self, request):
        """Audit a refusal by a missing grant (DEC-6A-7). Called by
        ``HasPlatformPermission`` and after a refusal under the lock in ``post``."""
        organization = Organization.objects.filter(id=self.kwargs["organization_id"]).first()
        record(
            "organization.verification_denied",
            "denied",
            actor=request.user,
            organization=organization,
            metadata={"reason": "permission"},
        )

    def post(self, request, organization_id):
        data = validated(VerificationInput, request)
        verify = data["action"] == "verify"
        with transaction.atomic():
            # Same lock as the operator grant commands; held until commit.
            actor = User.objects.select_for_update().filter(pk=request.user.pk).first()
            granted = (
                actor is not None
                and actor.is_active
                and actor.is_platform_admin
                and PlatformPermissionGrant.objects.filter(user=actor, permission=VERIFY).exists()
            )
            if granted:
                organization = self._apply(request, organization_id, verify)
        if not granted:
            # The grant (or the role) was removed and committed before this attempt
            # acquired the lock: nothing changed; audit the refusal outside the
            # (now finished) transaction.
            self.permission_refused(request)
            raise permission_denied()
        row = _with_member_count(Organization.objects.filter(id=organization.id)).get()
        return Response(organization_row(row, row.member_count))

    def _apply(self, request, organization_id, verify: bool) -> Organization:
        """The verification change; runs inside ``post``'s transaction, under the lock."""
        organization = Organization.objects.select_for_update().filter(id=organization_id).first()
        if organization is None:
            raise Http404
        if organization.is_verified == verify:
            raise ApiError(
                "invalid_transition",
                "The organization is already verified."
                if verify
                else "The organization is not verified.",
                status.HTTP_409_CONFLICT,
            )
        previous = organization.verification_status
        if verify:
            organization.verification_status = Organization.Verification.VERIFIED
            organization.verified_at = timezone.now()
            organization.verified_by = request.user
        else:
            organization.verification_status = Organization.Verification.UNVERIFIED
            organization.verified_at = None
            organization.verified_by = None
        organization.save(update_fields=["verification_status", "verified_at", "verified_by"])
        record(
            "organization.verified" if verify else "organization.verification_revoked",
            "success",
            actor=request.user,
            organization=organization,
            metadata={
                "from_status": previous,
                "to_status": organization.verification_status,
                "changes": {"verification_status": [previous, organization.verification_status]},
            },
        )
        return organization
