"""Platform administration API: organization list (2A) and manual employer
verification (Package 5A, docs/package-5a/API_V1.md)."""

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
from apps.identity.permissions import IsPlatformAdmin
from apps.identity.serializers import StrictSerializer, validated
from apps.tenancy.models import Membership, Organization

MAX_ROWS = 200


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
                ]
            }
        )


class VerificationInput(StrictSerializer):
    action = serializers.ChoiceField(choices=["verify", "revoke"])


class OrganizationVerificationView(APIView):
    """Manual verification (DEC-5A-1, DEC-5A-2). Verifying records who and when;
    revoking clears both. Each change is audited; the audit trail keeps the history."""

    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def post(self, request, organization_id):
        data = validated(VerificationInput, request)
        verify = data["action"] == "verify"
        with transaction.atomic():
            organization = (
                Organization.objects.select_for_update().filter(id=organization_id).first()
            )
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
                    "changes": {"verification_status": [previous, organization.verification_status]}
                },
            )
        row = _with_member_count(Organization.objects.filter(id=organization.id)).get()
        return Response(organization_row(row, row.member_count))
