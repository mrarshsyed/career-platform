"""Job moderation holds (Package 6D, docs/package-6d/README.md).

Writes run inside the caller's transaction, after the caller has rechecked the
admin's ``moderate_jobs`` grant under ``FOR UPDATE`` on the admin's user row
(DEC-6D-2). Lock order: admin user row, then the job row (``FOR UPDATE``), then the
job's hold rows. The job row lock is the one application submission holds ``FOR
SHARE`` while it re-runs ``visible()`` (DEC-5B-3), so a hold and a submission
serialize: whichever commits first wins (DEC-6D-6).

A hold never changes the job's status or revision (DEC-6D-3); visibility follows only
from ``Job.objects.visible()``, which excludes jobs with an active hold (DEC-6D-4).
"""

from __future__ import annotations

from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.tenancy.models import Organization

from .models import Job, JobModerationHold


def _transition(message: str) -> ApiError:
    return ApiError("invalid_transition", message, status.HTTP_409_CONFLICT)


def _locked_job(job_id) -> Job:
    job = (
        Job.objects.select_for_update(of=("self",))
        .select_related("organization")
        .filter(id=job_id)
        .first()
    )
    if job is None:
        raise Http404
    return job


def is_visible(job_id) -> bool:
    return Job.objects.visible().filter(id=job_id).exists()


def other_blockers(job: Job, now=None) -> list[str]:
    """The existing visibility rules (5A) a job fails, apart from any hold: what would
    still hide it after a lift (DEC-6D-5)."""
    now = now or timezone.now()
    blockers = []
    if job.status != Job.Status.PUBLISHED:
        blockers.append(f"job_{job.status}")
    elif job.expires_at is None or job.expires_at <= now:
        blockers.append("job_expired")
    if job.organization.verification_status != Organization.Verification.VERIFIED:
        blockers.append("organization_unverified")
    if job.organization.status != Organization.Status.ACTIVE:
        blockers.append("organization_inactive")
    return blockers


def place_hold(actor, job_id, reason: str) -> JobModerationHold:
    """Hold a published job (expired included). Refused for drafts, closed jobs and
    jobs already held (DEC-6D-5)."""
    job = _locked_job(job_id)
    if job.status != Job.Status.PUBLISHED:
        raise _transition("Only published jobs can be placed on hold.")
    if JobModerationHold.active.filter(job=job).exists():
        raise _transition("This job is already on hold.")
    hold = JobModerationHold.objects.create(job=job, reason=reason, placed_by=actor)
    record(
        "job.moderation_hold_placed",
        "success",
        actor=actor,
        organization=job.organization,
        metadata={"job_id": str(job.id), "hold_id": str(hold.id), "reason": reason},
    )
    return hold


def lift_hold(actor, job_id, hold_id) -> JobModerationHold:
    """Lift the active hold the moderator reviewed (``hold_id``), in any job state.

    Under the job row lock: if the active hold is no longer the reviewed one (it was
    lifted and another placed meanwhile), nothing changes and nothing is audited as a
    success; the moderator reviews the current hold and confirms again (review fix 1).
    The job becomes visible again only if it meets every other visibility rule at this
    moment (DEC-6D-5)."""
    job = _locked_job(job_id)
    hold = JobModerationHold.active.select_for_update().filter(job=job).first()
    if hold is None:
        raise _transition("This job is not on hold.")
    if hold.id != hold_id:
        raise ApiError(
            "hold_changed",
            "The hold on this job has changed since you reviewed it. Review the current "
            "hold and confirm again.",
            status.HTTP_409_CONFLICT,
        )
    hold.lifted_at = timezone.now()
    hold.lifted_by = actor
    hold.save(update_fields=["lifted_at", "lifted_by"])
    record(
        "job.moderation_hold_lifted",
        "success",
        actor=actor,
        organization=job.organization,
        metadata={
            "job_id": str(job.id),
            "hold_id": str(hold.id),
            "reason": hold.reason,
            "visible": is_visible(job.id),
        },
    )
    return hold
