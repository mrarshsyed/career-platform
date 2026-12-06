"""Organization verification requests (LP-6, DEC-L-8; docs/launch/EMPLOYER_SIGNUP.md).

An owner or admin of an unverified organization submits business details for manual
review: company website, trade licence number and a business contact. A platform
admin with ``verify_employers`` reviews them in ``/admin/organizations``. Nothing here
changes the organization's verification status or the publish gate: only the
existing admin verification action does. Document upload is not part of this
contract (separate owner decision).
"""

from __future__ import annotations

import re

from django.db import transaction
from rest_framework import serializers, status
from rest_framework.response import Response

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.permissions import permission_denied
from apps.identity.serializers import StrictSerializer, validated

from .models import Membership, Organization, VerificationRequest
from .signup import _plain_text
from .views import MANAGER_ROLES, OrganizationScopedView

_PHONE = re.compile(r"^\+?[0-9][0-9 ()\-]{5,30}$")
_LICENCE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 ./\-]{0,63}$")


class VerificationRequestInput(StrictSerializer):
    website = serializers.URLField(max_length=200)
    trade_licence_number = serializers.CharField(max_length=64)
    contact_name = serializers.CharField(min_length=1, max_length=150)
    contact_email = serializers.EmailField(max_length=254)
    contact_phone = serializers.CharField(max_length=32)

    def validate_website(self, value):
        if not value.lower().startswith(("https://", "http://")):
            raise serializers.ValidationError("Enter a web address starting with https://.")
        return value

    def validate_trade_licence_number(self, value):
        value = value.strip()
        if not _LICENCE.match(value):
            raise serializers.ValidationError(
                "Use letters, numbers, spaces, dots, slashes or hyphens."
            )
        return value

    def validate_contact_name(self, value):
        return _plain_text(value)

    def validate_contact_email(self, value):
        return value.strip().lower()

    def validate_contact_phone(self, value):
        value = value.strip()
        if not _PHONE.match(value):
            raise serializers.ValidationError("Enter a phone number, for example +971 4 000 0000.")
        return value


def request_body(r: VerificationRequest | None) -> dict | None:
    if r is None:
        return None
    return {
        "id": str(r.id),
        "state": r.state,
        "website": r.website,
        "trade_licence_number": r.trade_licence_number,
        "contact_name": r.contact_name,
        "contact_email": r.contact_email,
        "contact_phone": r.contact_phone,
        "submitted_at": r.submitted_at.isoformat(),
        "reviewed_at": r.reviewed_at.isoformat() if r.reviewed_at else None,
    }


def latest_request(organization_id) -> VerificationRequest | None:
    return (
        VerificationRequest.objects.filter(organization_id=organization_id)
        .order_by("-submitted_at")
        .first()
    )


class OrganizationVerificationRequestView(OrganizationScopedView):
    """``GET`` and ``POST /organization/verification``: any member reads the state;
    owners and admins submit. One pending request per organization."""

    def _body(self, organization: Organization, role: str) -> dict:
        latest = latest_request(organization.id)
        pending = latest is not None and latest.state == VerificationRequest.State.PENDING
        return {
            "verification_status": organization.verification_status,
            "verified_at": organization.verified_at.isoformat()
            if organization.verified_at
            else None,
            "request": request_body(latest),
            "permissions": {
                "submit": role in MANAGER_ROLES and not organization.is_verified and not pending
            },
        }

    def get(self, request):
        membership = request.membership
        return Response(self._body(membership.organization, membership.role))

    def post(self, request):
        data = validated(VerificationRequestInput, request)
        with transaction.atomic():
            # Serializes submissions per organization and orders them against the
            # admin's verify and decline, which lock the same row.
            organization = Organization.objects.select_for_update().get(
                id=request.membership.organization_id
            )
            caller = Membership.objects.filter(
                id=request.membership.id, status=Membership.Status.ACTIVE
            ).first()
            if caller is None or caller.role not in MANAGER_ROLES:
                raise permission_denied()
            if organization.is_verified:
                raise ApiError(
                    "invalid_transition",
                    "The organization is already verified.",
                    status.HTTP_409_CONFLICT,
                )
            if VerificationRequest.objects.filter(
                organization=organization, state=VerificationRequest.State.PENDING
            ).exists():
                raise ApiError(
                    "conflict",
                    "A verification request is already waiting for review.",
                    status.HTTP_409_CONFLICT,
                )
            created = VerificationRequest.objects.create(
                organization=organization, submitted_by=request.user, **data
            )
            record(
                "organization.verification_requested",
                "success",
                actor=request.user,
                organization=organization,
                metadata={"request_id": str(created.id)},
            )
        return Response(self._body(organization, caller.role), status.HTTP_201_CREATED)
