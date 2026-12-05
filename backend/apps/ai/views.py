"""AI controls and usage API (Package 6C, docs/package-6c/API_V1.md).

Every route needs an active platform admin, MFA verified in the session and the
``manage_ai`` grant, re-read on every request (``HasPlatformPermission``, DEC-6C-2).
Writes recheck the grant inside their transaction under ``FOR UPDATE`` on the admin's
own user row, the lock the operator grant commands take (6A review fix 1), so a
removal and a write cannot interleave. A write refused for a missing grant is audited
(``ai.controls_access_denied``); refused reads are not.
"""

from __future__ import annotations

from django.db import transaction
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.models import PlatformPermissionGrant, User
from apps.identity.permissions import HasPlatformPermission, permission_denied
from apps.identity.serializers import StrictSerializer, validated

from . import controls
from .gateway import current_period
from .models import Budget

MANAGE = PlatformPermissionGrant.Permission.MANAGE_AI


def invalid(field: str, message: str) -> ApiError:
    return ApiError(
        "invalid_request",
        "The request is invalid.",
        status.HTTP_400_BAD_REQUEST,
        {field: [message]},
    )


class SwitchInput(StrictSerializer):
    enabled = serializers.BooleanField()
    reason = serializers.CharField(max_length=200)


class PlatformLimitInput(StrictSerializer):
    month = serializers.CharField(max_length=7)
    limit_tokens = serializers.IntegerField(min_value=0, max_value=controls.MAX_LIMIT)


class CandidateLimitInput(StrictSerializer):
    # null: use the AI_CANDIDATE_MONTHLY_TOKENS environment value again.
    limit_tokens = serializers.IntegerField(
        min_value=0, max_value=controls.MAX_LIMIT, allow_null=True
    )


class AiControlsView(APIView):
    permission_classes = [IsAuthenticated, HasPlatformPermission]
    platform_permission = MANAGE

    def permission_refused(self, request):
        """Audit a write refused for a missing grant (DEC-6C-2); reads are not audited."""
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            record(
                "ai.controls_access_denied",
                "denied",
                actor=request.user,
                metadata={"reason": "permission"},
            )

    def write(self, request, operation):
        """Run ``operation(actor)`` in one transaction after rechecking the grant under
        the admin's user-row lock (lock order: user, then control or budget row)."""
        with transaction.atomic():
            actor = User.objects.select_for_update().filter(pk=request.user.pk).first()
            granted = (
                actor is not None
                and actor.is_active
                and actor.is_platform_admin
                and PlatformPermissionGrant.objects.filter(user=actor, permission=MANAGE).exists()
            )
            if granted:
                operation(actor)
                return
        # Removed and committed before this write took the lock: nothing changed.
        self.permission_refused(request)
        raise permission_denied()

    def overview(self, period=None) -> Response:
        return Response(controls.overview(period or current_period()))


class AiOverviewView(AiControlsView):
    def get(self, request):
        raw = request.query_params.get("month") or ""
        if not raw:
            return self.overview()
        period = controls.parse_month(raw)
        if period is None:
            raise invalid("month", "Use YYYY-MM.")
        if period > current_period():
            raise invalid("month", "Usage exists only for this month and earlier months.")
        return self.overview(period)


class AiSwitchView(AiControlsView):
    def put(self, request):
        data = validated(SwitchInput, request)
        reason = data["reason"].strip()
        if not reason:
            raise invalid("reason", "Give a reason for the change.")
        self.write(
            request,
            lambda actor: controls.set_switch(actor, enabled=data["enabled"], reason=reason),
        )
        return self.overview()


class AiPlatformLimitView(AiControlsView):
    def put(self, request):
        data = validated(PlatformLimitInput, request)
        period = controls.parse_month(data["month"])
        current = current_period()
        if period not in (current, controls.next_month(current)):
            raise invalid("month", "Set the budget for this month or next month.")
        self.write(
            request,
            lambda actor: controls.set_budget_limit(
                actor, scope=Budget.Scope.PLATFORM, period=period, limit=data["limit_tokens"]
            ),
        )
        return self.overview()


class AiCandidateLimitView(AiControlsView):
    def put(self, request):
        data = validated(CandidateLimitInput, request)
        self.write(
            request,
            lambda actor: controls.set_candidate_limit(actor, limit=data["limit_tokens"]),
        )
        return self.overview()
