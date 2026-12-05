"""The employer applicant pipeline (docs/package-5c/README.md).

Every function takes the caller's re-validated membership (``HasActiveOrganization``).
Lookups start from the active organization's jobs and then the applications of that
one job, so an application outside the caller's scope is indistinguishable from a
missing one (``404``). Only owners and admins may read or act (DEC-5C-1).

Status changes lock the application row (``FOR UPDATE``), as candidate withdrawal does
(``services.withdraw``), so the two are serialized: whichever commits first wins, and
the other re-reads the committed status. The employer must also send the revision it
saw (DEC-5C-4). The database trigger (migration 0003) rejects any other transition."""

from __future__ import annotations

from django.db import transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.permissions import permission_denied
from apps.jobs.models import Job
from apps.tenancy.models import Membership

from .models import EMPLOYER_TRANSITIONS, Application, ApplicationNote

Role = Membership.Role
# Recruiters and hiring managers wait for job assignments (DEC-5C-1).
REVIEW_ROLES = frozenset({Role.OWNER, Role.ADMIN})


def can_review(membership) -> bool:
    return membership.role in REVIEW_ROLES


def scoped_job(membership, job_id) -> Job:
    """The job in the active organization (``404`` otherwise), then the role check."""
    job = Job.objects.filter(organization_id=membership.organization_id, id=job_id).first()
    if job is None:
        raise Http404
    if not can_review(membership):
        raise permission_denied()
    return job


def applications_for(job: Job):
    return Application.objects.filter(job=job)


def get_application(membership, job_id, application_id) -> tuple[Job, Application]:
    job = scoped_job(membership, job_id)
    application = applications_for(job).filter(id=application_id).first()
    if application is None:
        raise Http404
    return job, application


def allowed_transitions(application: Application) -> list[str]:
    return sorted(EMPLOYER_TRANSITIONS.get(application.status, ()))


def invalid_transition(current: str) -> ApiError:
    if current in EMPLOYER_TRANSITIONS:
        message = "This status change is not allowed from the application's current status."
    elif current == Application.Status.WITHDRAWN:
        message = "The candidate withdrew this application, so its status can no longer change."
    else:
        message = "This application was rejected, so its status can no longer change."
    return ApiError(
        "invalid_transition", message, status.HTTP_409_CONFLICT, fields={"status": current}
    )


def change_status(membership, user, job_id, application_id, to_status: str, revision: int):
    with transaction.atomic():
        job = scoped_job(membership, job_id)
        application = (
            applications_for(job).select_for_update(of=("self",)).filter(id=application_id).first()
        )
        if application is None:
            raise Http404
        current = application.status
        # Terminal first: a withdrawn application is reported as withdrawn, whatever
        # revision the employer saw.
        if current not in EMPLOYER_TRANSITIONS:
            raise invalid_transition(current)
        if application.revision != revision:
            raise ApiError(
                "stale_revision",
                "This application changed since you loaded it. Review it again.",
                status.HTTP_409_CONFLICT,
                fields={"status": current},
            )
        if to_status not in EMPLOYER_TRANSITIONS[current]:
            raise invalid_transition(current)
        application.status = to_status
        application.revision += 1
        application.status_changed_at = timezone.now()
        application.status_changed_by = user
        application.save(
            update_fields=[
                "status",
                "revision",
                "status_changed_at",
                "status_changed_by",
                "updated_at",
            ]
        )
        record(
            "application.status_changed",
            "success",
            actor=user,
            organization=membership.organization,
            metadata={
                "application_id": str(application.id),
                "job_id": str(job.id),
                "from_status": current,
                "to_status": to_status,
            },
        )
    return job, application


def add_note(membership, user, job_id, application_id, body: str):
    with transaction.atomic():
        job, application = get_application(membership, job_id, application_id)
        ApplicationNote.objects.create(application=application, author=user, body=body)
        # The note text is never audited (DEC-5C-5).
        record(
            "application.note_added",
            "success",
            actor=user,
            organization=membership.organization,
            metadata={"application_id": str(application.id), "job_id": str(job.id)},
        )
    return job, application
