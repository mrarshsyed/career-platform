"""Platform administration API: organization list (2A) and manual employer
verification (Package 5A, docs/package-5a/API_V1.md), restricted to admins holding
the ``verify_employers`` grant (Package 6A, docs/package-6a/README.md)."""

from __future__ import annotations

from django.db import transaction
from django.db.models import Count, Exists, OuterRef, Q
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
from apps.tenancy.models import Membership, Organization, VerificationRequest
from apps.tenancy.verification import request_body

MAX_ROWS = 200
VERIFY = PlatformPermissionGrant.Permission.VERIFY_EMPLOYERS


def _user_ref(user) -> dict | None:
    return {"id": str(user.id), "full_name": user.full_name} if user else None


def _request_summary(r: VerificationRequest | None, detail: bool) -> dict | None:
    """The latest verification request. Business details only for admins who can act
    on them (``verify_employers``); others see that a request exists and its state."""
    if r is None:
        return None
    if detail:
        return request_body(r)
    return {"id": str(r.id), "state": r.state, "submitted_at": r.submitted_at.isoformat()}


def _latest_requests(organization_ids) -> dict:
    rows = (
        VerificationRequest.objects.filter(organization_id__in=organization_ids)
        .order_by("organization_id", "-submitted_at")
        .distinct("organization_id")
    )
    return {r.organization_id: r for r in rows}


def organization_row(
    o: Organization,
    member_count: int,
    latest: VerificationRequest | None = None,
    detail: bool = False,
) -> dict:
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
        "verification_request": _request_summary(latest, detail),
    }


def _with_member_count(queryset):
    return queryset.select_related("verified_by").annotate(
        member_count=Count("memberships", filter=Q(memberships__status=Membership.Status.ACTIVE))
    )


class OrganizationListView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def get(self, request):
        pending = VerificationRequest.objects.filter(
            organization=OuterRef("pk"), state=VerificationRequest.State.PENDING
        )
        # Organizations waiting for review come first, so the 200-row cap never hides
        # a pending request behind newer organizations (LP-6).
        organizations = list(
            _with_member_count(Organization.objects.all())
            .annotate(has_pending=Exists(pending))
            .order_by("-has_pending", "-created_at")[:MAX_ROWS]
        )
        latest = _latest_requests([o.id for o in organizations])
        detail = has_platform_permission(request.user, VERIFY)
        return Response(
            {
                "organizations": [
                    organization_row(o, o.member_count, latest.get(o.id), detail)
                    for o in organizations
                ],
                "pending_requests": VerificationRequest.objects.filter(
                    state=VerificationRequest.State.PENDING
                ).count(),
                # The screen shows verify and revoke only when this is true (6A); the
                # verification route enforces it regardless.
                "permissions": {
                    "verify_organizations": has_platform_permission(request.user, VERIFY)
                },
            }
        )


class VerificationInput(StrictSerializer):
    # ``decline`` closes a pending verification request without changing the
    # organization (LP-6); the organization may then submit a new request.
    action = serializers.ChoiceField(choices=["verify", "revoke", "decline"])
    # The verification request the administrator reviewed (LP-6 review fix). Required
    # to decline. For verify: the pending request it approves, or omitted/null for a
    # manual verification of an organization with no pending request.
    request_id = serializers.UUIDField(required=False, allow_null=True)

    def validate(self, attrs):
        action = attrs["action"]
        if action == "decline" and not attrs.get("request_id"):
            raise serializers.ValidationError({"request_id": "Name the request to decline."})
        if action == "revoke" and attrs.get("request_id"):
            raise serializers.ValidationError(
                {"request_id": "Revoking does not answer a verification request."}
            )
        return attrs


def _stale_request() -> ApiError:
    return ApiError(
        "stale_request",
        "The verification request changed since you opened it. Review it again.",
        status.HTTP_409_CONFLICT,
    )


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
        action = data["action"]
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
                organization = self._apply(request, organization_id, action, data.get("request_id"))
        if not granted:
            # The grant (or the role) was removed and committed before this attempt
            # acquired the lock: nothing changed; audit the refusal outside the
            # (now finished) transaction.
            self.permission_refused(request)
            raise permission_denied()
        row = _with_member_count(Organization.objects.filter(id=organization.id)).get()
        latest = _latest_requests([row.id]).get(row.id)
        return Response(organization_row(row, row.member_count, latest, detail=True))

    def _apply(self, request, organization_id, action: str, request_id) -> Organization:
        """The verification change; runs inside ``post``'s transaction, under the lock.

        Verify and decline answer exactly the request the administrator reviewed: under
        the organization lock (which request submission also takes), the pending request
        must be the one named. A missing, closed or replaced request answers 409
        ``stale_request`` and changes nothing. A verify that names no request is a
        manual verification and is refused the same way if a request is now pending, so
        it can never approve a request the administrator has not seen."""
        organization = Organization.objects.select_for_update().filter(id=organization_id).first()
        if organization is None:
            raise Http404
        pending = (
            VerificationRequest.objects.select_for_update()
            .filter(organization=organization, state=VerificationRequest.State.PENDING)
            .first()
        )
        if action in ("verify", "decline") and (pending.id if pending else None) != request_id:
            raise _stale_request()
        if action == "decline":
            return self._decline(request, organization, pending)
        verify = action == "verify"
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
        metadata = {}
        if verify and pending is not None:
            # Verifying approves the request it answers (LP-6).
            self._close(request, pending, VerificationRequest.State.APPROVED)
            metadata["request_id"] = str(pending.id)
        record(
            "organization.verified" if verify else "organization.verification_revoked",
            "success",
            actor=request.user,
            organization=organization,
            metadata={
                "from_status": previous,
                "to_status": organization.verification_status,
                "changes": {"verification_status": [previous, organization.verification_status]},
                **metadata,
            },
        )
        return organization

    @staticmethod
    def _close(request, pending: VerificationRequest, state: str) -> None:
        pending.state = state
        pending.reviewed_by = request.user
        pending.reviewed_at = timezone.now()
        pending.save(update_fields=["state", "reviewed_by", "reviewed_at"])

    def _decline(self, request, organization, pending) -> Organization:
        """Close a pending request without verifying. The organization stays unverified
        and cannot publish; it may submit a new request."""
        if pending is None:
            raise ApiError(
                "invalid_transition",
                "There is no verification request waiting for review.",
                status.HTTP_409_CONFLICT,
            )
        self._close(request, pending, VerificationRequest.State.DECLINED)
        record(
            "organization.verification_request_declined",
            "success",
            actor=request.user,
            organization=organization,
            metadata={"request_id": str(pending.id), "to_status": pending.state},
        )
        return organization
