"""Job moderation API (Package 6D, docs/package-6d/API_V1.md).

Every route needs an active platform admin, MFA verified in the session and the
``moderate_jobs`` grant, re-read on every request (``HasPlatformPermission``,
DEC-6D-2). Writes recheck the grant inside their transaction under ``FOR UPDATE`` on
the admin's own user row, the lock the operator grant commands take (6A review fix 1).
A write refused for a missing grant is audited (``job.moderation_denied``); refused
reads are not.
"""

from __future__ import annotations

from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.http import Http404
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.models import PlatformPermissionGrant, User
from apps.identity.permissions import HasPlatformPermission, permission_denied
from apps.identity.serializers import StrictSerializer, validated

from . import moderation
from .models import Job, JobModerationHold

MODERATE = PlatformPermissionGrant.Permission.MODERATE_JOBS
MAX_ROWS = 200
HOLD_FILTERS = ("any", "held", "not_held")


def _invalid(field: str, message: str) -> ApiError:
    return ApiError(
        "invalid_request",
        "The request is invalid.",
        status.HTTP_400_BAD_REQUEST,
        {field: [message]},
    )


def _person(user) -> dict | None:
    return {"id": str(user.id), "full_name": user.full_name} if user else None


def _when(value) -> str | None:
    return value.isoformat() if value else None


def hold_body(hold: JobModerationHold | None) -> dict | None:
    if hold is None:
        return None
    return {
        "id": str(hold.id),
        "reason": hold.reason,
        "placed_at": _when(hold.placed_at),
        "placed_by": _person(hold.placed_by),
        "lifted_at": _when(hold.lifted_at),
        "lifted_by": _person(hold.lifted_by),
    }


def job_row(job: Job, *, visible: bool, hold: JobModerationHold | None, now) -> dict:
    organization = job.organization
    return {
        "id": str(job.id),
        "title": job.title,
        "status": job.status,
        "effective_status": job.effective_status(now),
        "published_at": _when(job.published_at),
        "expires_at": _when(job.expires_at),
        "organization": {
            "id": str(organization.id),
            "name": organization.name,
            "status": organization.status,
            "verification_status": organization.verification_status,
        },
        "candidate_visible": visible,
        # What would still hide the job if no hold applied (DEC-6D-5).
        "other_visibility_blockers": moderation.other_blockers(job, now),
        "hold": hold_body(hold),
    }


def _active_holds(job_ids) -> dict:
    holds = JobModerationHold.active.filter(job_id__in=job_ids).select_related("placed_by")
    return {hold.job_id: hold for hold in holds}


def detail_body(job_id) -> dict:
    job = Job.objects.select_related("organization").filter(id=job_id).first()
    if job is None:
        raise Http404
    now = timezone.now()
    holds = list(
        JobModerationHold.objects.filter(job=job)
        .select_related("placed_by", "lifted_by")
        .order_by("-placed_at")
    )
    active = next((h for h in holds if h.lifted_at is None), None)
    return {
        **job_row(job, visible=moderation.is_visible(job.id), hold=active, now=now),
        "description": job.description,
        "employment_type": job.employment_type,
        "workplace_type": job.workplace_type,
        "location_city": job.location_city,
        "location_country": job.location_country,
        "history": [hold_body(h) for h in holds],
    }


class HoldInput(StrictSerializer):
    reason = serializers.CharField(max_length=JobModerationHold.REASON_MAX)


class LiftInput(StrictSerializer):
    # The hold the moderator reviewed in the confirmation dialog (review fix 1).
    hold_id = serializers.UUIDField()


class ModerationView(APIView):
    permission_classes = [IsAuthenticated, HasPlatformPermission]
    platform_permission = MODERATE

    def permission_refused(self, request):
        """Audit a write refused for a missing grant (DEC-6D-2); reads are not audited."""
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return
        job = (
            Job.objects.select_related("organization").filter(id=self.kwargs.get("job_id")).first()
        )
        metadata = {"reason": "permission"}
        if job is not None:
            metadata["job_id"] = str(job.id)
        record(
            "job.moderation_denied",
            "denied",
            actor=request.user,
            organization=job.organization if job else None,
            metadata=metadata,
        )

    def write(self, request, operation):
        """Run ``operation(actor)`` in one transaction after rechecking the grant under
        the admin's user-row lock (lock order: user, job, holds)."""
        with transaction.atomic():
            actor = User.objects.select_for_update().filter(pk=request.user.pk).first()
            granted = (
                actor is not None
                and actor.is_active
                and actor.is_platform_admin
                and PlatformPermissionGrant.objects.filter(user=actor, permission=MODERATE).exists()
            )
            if granted:
                return operation(actor)
        # Removed and committed before this write took the lock: nothing changed.
        self.permission_refused(request)
        raise permission_denied()


class ModerationJobListView(ModerationView):
    def get(self, request):
        hold_filter = request.query_params.get("hold") or "any"
        if hold_filter not in HOLD_FILTERS:
            raise _invalid("hold", "Use any, held or not_held.")
        query = (request.query_params.get("q") or "").strip()
        if len(query) > 150:
            raise _invalid("q", "Use at most 150 characters.")
        held = Exists(JobModerationHold.active.filter(job_id=OuterRef("pk")))
        # Published jobs, plus any job still under a hold (it may have been closed since).
        rows = Job.objects.select_related("organization").filter(
            Q(status=Job.Status.PUBLISHED) | Q(held)
        )
        if hold_filter == "held":
            rows = rows.filter(held)
        elif hold_filter == "not_held":
            rows = rows.exclude(held)
        if query:
            rows = rows.filter(Q(title__icontains=query) | Q(organization__name__icontains=query))
        rows = list(rows.order_by("-published_at", "id")[: MAX_ROWS + 1])
        jobs = rows[:MAX_ROWS]
        ids = [job.id for job in jobs]
        visible = set(Job.objects.visible().filter(id__in=ids).values_list("id", flat=True))
        holds = _active_holds(ids)
        now = timezone.now()
        return Response(
            {
                "jobs": [
                    job_row(job, visible=job.id in visible, hold=holds.get(job.id), now=now)
                    for job in jobs
                ],
                "truncated": len(rows) > MAX_ROWS,
            }
        )


class ModerationJobDetailView(ModerationView):
    def get(self, request, job_id):
        return Response(detail_body(job_id))


class ModerationHoldView(ModerationView):
    def post(self, request, job_id):
        reason = validated(HoldInput, request)["reason"].strip()
        if not reason:
            raise _invalid("reason", "Give a reason for the hold.")
        self.write(request, lambda actor: moderation.place_hold(actor, job_id, reason))
        return Response(detail_body(job_id))


class ModerationLiftView(ModerationView):
    def post(self, request, job_id):
        hold_id = validated(LiftInput, request)["hold_id"]
        self.write(request, lambda actor: moderation.lift_hold(actor, job_id, hold_id))
        return Response(detail_body(job_id))
