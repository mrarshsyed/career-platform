"""The employer applicant pipeline (docs/package-5c/README.md).

Every function takes the caller's re-validated membership (``HasActiveOrganization``).
Lookups start from the active organization's jobs and then the applications of that
one job, so an application outside the caller's scope is indistinguishable from a
missing one (``404``). Only owners and admins may read or act (DEC-5C-1).

Status changes lock the application row (``FOR UPDATE``), as candidate withdrawal does
(``services.withdraw``), so the two are serialized: whichever commits first wins, and
the other re-reads the committed status. The employer must also send the revision it
saw (DEC-5C-4). The database trigger (migration 0003) rejects any other transition.

Package 6A (docs/package-6a/README.md): every route is paused while the organization
is not verified (``403 organization_unverified``, DEC-6A-3). Verification is read from
the database on every call, so open sessions are paused at once and reverification
restores access only through the checks above (DEC-6A-5). Reads and writes hold FOR
SHARE on the organization row, which orders them against a revocation's FOR UPDATE
(DEC-6A-4; reads since review fix 2, see ``employer_views``): lock order organization,
then application."""

from __future__ import annotations

from django.db import connection, transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.permissions import permission_denied
from apps.jobs.models import Job
from apps.tenancy.models import Membership, Organization

from .models import EMPLOYER_TRANSITIONS, Application, ApplicationNote

Role = Membership.Role
# Recruiters and hiring managers wait for job assignments (DEC-5C-1).
REVIEW_ROLES = frozenset({Role.OWNER, Role.ADMIN})


def can_review(membership) -> bool:
    return membership.role in REVIEW_ROLES


def review_paused() -> ApiError:
    return ApiError(
        "organization_unverified",
        "Applicant review is paused until the platform team verifies your organization again.",
        status.HTTP_403_FORBIDDEN,
    )


def _organization_verified(organization_id, *, lock: bool) -> bool:
    """Fresh read of the verification state; with ``lock``, under FOR SHARE (Django
    has no FOR SHARE), so a concurrent verification change waits or has committed."""
    if not lock:
        return Organization.objects.filter(
            id=organization_id, verification_status=Organization.Verification.VERIFIED
        ).exists()
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT verification_status FROM tenancy_organization WHERE id = %s FOR SHARE",
            [str(organization_id)],
        )
        row = cursor.fetchone()
    return row is not None and row[0] == Organization.Verification.VERIFIED


def scoped_job(membership, job_id, *, lock_organization: bool = False) -> Job:
    """The job in the active organization (``404`` otherwise), then the role check,
    then the verification pause (6A). Writes pass ``lock_organization`` inside their
    transaction."""
    job = Job.objects.filter(organization_id=membership.organization_id, id=job_id).first()
    if job is None:
        raise Http404
    if not can_review(membership):
        raise permission_denied()
    if not _organization_verified(membership.organization_id, lock=lock_organization):
        raise review_paused()
    return job


def applications_for(job: Job):
    return Application.objects.filter(job=job)


def get_application(
    membership, job_id, application_id, *, lock_organization: bool = False
) -> tuple[Job, Application]:
    job = scoped_job(membership, job_id, lock_organization=lock_organization)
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
        job = scoped_job(membership, job_id, lock_organization=True)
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
        job, application = get_application(
            membership, job_id, application_id, lock_organization=True
        )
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
