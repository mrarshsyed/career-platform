"""Submitting and withdrawing applications (docs/package-5b/README.md).

Ordering against job close and verification revocation (DEC-5B-3): the submit
transaction takes FOR SHARE locks on the job and organization rows, which conflict with
the FOR UPDATE locks that closing a job and verifying or revoking an organization take
(Package 5A). It then re-runs the 5A ``visible()`` query at that moment. Whichever
commits first wins: a submission after a committed close or revocation is refused; a
close or revocation that waited behind a submission leaves the application standing."""

from __future__ import annotations

from django.db import IntegrityError, connection, transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.candidates import services as profiles
from apps.core.errors import ApiError
from apps.jobs.models import Job

from . import snapshot
from .models import ACTIVE, Application


def job_snapshot(job: Job) -> dict:
    return {
        "id": str(job.id),
        "title": job.title,
        "organization": {"name": job.organization.name},
        "location": {"city": job.location_city, "country": job.location_country},
        "employment_type": job.employment_type,
        "workplace_type": job.workplace_type,
    }


def _now():
    """The submission clock (a seam so tests can pin the expiry boundary)."""
    return timezone.now()


def visible_job(job_id, now=None) -> Job:
    job = Job.objects.visible(now).select_related("organization").filter(id=job_id).first()
    if job is None:
        raise Http404
    return job


def _share_lock(job_id) -> None:
    """FOR SHARE on the job and its organization (Django has no FOR SHARE)."""
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT o.id FROM jobs_job j JOIN tenancy_organization o ON o.id = j.organization_id"
            " WHERE j.id = %s FOR SHARE OF j, o",
            [str(job_id)],
        )


def already_applied(existing: Application) -> ApiError:
    return ApiError(
        "already_applied",
        "You have already applied to this job.",
        status.HTTP_409_CONFLICT,
        fields={"application_id": str(existing.id)},
    )


def submit(user, job_id, profile_revision: int, job_revision: int, cover_note: str) -> Application:
    """Store an application if the job is visible and unchanged since the review.

    Lock order: the job and its organization (FOR SHARE, so a close or a verification
    change waits or has already committed), then the candidate's profile (FOR UPDATE).
    The clock is read only once every lock is held, so time spent waiting for a lock
    counts against the closing date, and that same instant is ``submitted_at``."""
    existing = Application.objects.filter(job_id=job_id, candidate=user).first()
    if existing:
        raise already_applied(existing)
    try:
        with transaction.atomic():
            _share_lock(job_id)
            profile = profiles.lock_profile(user)
            now = _now()  # after every lock: waiting cannot carry a submission past expiry
            job = visible_job(job_id, now)  # re-checked under the locks, at this moment
            if job.revision != job_revision:
                raise ApiError(
                    "job_changed",
                    "The employer changed this job since you reviewed it. Review the job "
                    "and your details again.",
                    status.HTTP_409_CONFLICT,
                )
            if profile.revision != profile_revision:
                raise ApiError(
                    "stale_revision",
                    "Your profile changed since you reviewed it. Review the details again.",
                    status.HTTP_409_CONFLICT,
                )
            if not profile.full_name.strip():
                raise ApiError(
                    "profile_incomplete",
                    "Add your full name to your profile before applying.",
                    status.HTTP_400_BAD_REQUEST,
                    fields={"missing": ["full_name"]},
                )
            application = Application.objects.create(
                job=job,
                candidate=user,
                snapshot=snapshot.build(profile, user, cover_note),
                job_snapshot=job_snapshot(job),
                profile_revision=profile.revision,
                submitted_at=now,
                status_changed_at=now,
            )
            record(
                "application.submitted",
                "success",
                actor=user,
                organization=job.organization,
                metadata={
                    "application_id": str(application.id),
                    "job_id": str(job.id),
                    "profile_revision": profile.revision,
                    "status": application.status,
                },
            )
    except IntegrityError:
        # A simultaneous submission won the unique constraint.
        existing = Application.objects.filter(job_id=job_id, candidate=user).first()
        if existing is None:
            raise
        raise already_applied(existing) from None
    return application


def own(user):
    return Application.objects.select_related("job").filter(candidate=user)


def withdraw(user, application_id) -> Application:
    """Withdraw from any active stage (Package 5C), whatever the job's state.

    The row lock serializes this with employer status changes
    (``pipeline.change_status``): if an employer change commits first, the withdrawal
    sees the new status; if the withdrawal commits first, the employer change is
    refused and cannot revive the application."""
    with transaction.atomic():
        application = own(user).select_for_update(of=("self",)).filter(id=application_id).first()
        if application is None:
            raise Http404
        current = application.status
        if current not in ACTIVE:
            raise ApiError(
                "invalid_transition",
                "This application has already been withdrawn."
                if current == Application.Status.WITHDRAWN
                else "This application is closed and can no longer be withdrawn.",
                status.HTTP_409_CONFLICT,
            )
        now = timezone.now()
        application.status = Application.Status.WITHDRAWN
        application.withdrawn_at = now
        application.revision += 1
        application.status_changed_at = now
        application.status_changed_by = user
        application.save(
            update_fields=[
                "status",
                "withdrawn_at",
                "revision",
                "status_changed_at",
                "status_changed_by",
                "updated_at",
            ]
        )
        record(
            "application.withdrawn",
            "success",
            actor=user,
            organization=application.job.organization,
            metadata={
                "application_id": str(application.id),
                "job_id": str(application.job_id),
                "status": application.status,
                "from_status": current,
            },
        )
    return application
