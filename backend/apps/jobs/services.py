"""Job writes and lifecycle rules (docs/package-5a/README.md, *State transitions*).

Every function takes the caller's re-validated membership; rows are only ever read
through ``scoped(membership)``, so another organization's job is indistinguishable
from a missing one. Denials that must be audited are raised as ``Refused`` and
recorded by the view after the transaction has ended."""

from __future__ import annotations

from datetime import timedelta

from django.db import transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.permissions import permission_denied
from apps.tenancy.models import Membership, Organization

from .models import Job
from .serializers import JOB_FIELDS

Role = Membership.Role
READ_ROLES = frozenset({Role.OWNER, Role.ADMIN, Role.RECRUITER, Role.HIRING_MANAGER})
DRAFT_ROLES = frozenset({Role.OWNER, Role.ADMIN, Role.RECRUITER})  # create and edit drafts
PUBLISH_ROLES = frozenset({Role.OWNER, Role.ADMIN})  # publish, close, edit published (DEC-5A-3)

MAX_EXPIRY = timedelta(days=90)  # DEC-5A-5
MIN_DESCRIPTION = 50
MIN_TITLE = 3


class Refused(Exception):
    """An error response, plus an audit reason when the refusal must be recorded."""

    def __init__(self, error: ApiError, audit_reason: str | None = None):
        super().__init__(str(error.detail))
        self.error = error
        self.audit_reason = audit_reason


def permissions_for(membership) -> dict:
    role = membership.role
    verified = membership.organization.is_verified
    return {
        "create": role in DRAFT_ROLES,
        "edit_draft": role in DRAFT_ROLES,
        "edit_published": role in PUBLISH_ROLES,
        "publish": role in PUBLISH_ROLES,
        "close": role in PUBLISH_ROLES,
        # Package 5C (DEC-5C-1): owners and admins until job assignments exist; paused
        # while the organization is not verified (Package 6A, DEC-6A-3).
        "view_applicants": role in PUBLISH_ROLES and verified,
        "applicant_review_paused": role in PUBLISH_ROLES and not verified,
    }


def scoped(membership):
    return Job.objects.select_related(
        "organization", "created_by", "updated_by", "published_by", "closed_by"
    ).filter(organization_id=membership.organization_id)


def is_visible(job: Job) -> bool:
    return Job.objects.visible().filter(id=job.id).exists()


# Validation -------------------------------------------------------------------------


def format_errors(job: Job) -> dict:
    """Cross-field rules that hold in every state."""
    errors: dict[str, list[str]] = {}
    any_salary = (
        job.salary_min is not None
        or job.salary_max is not None
        or job.salary_currency
        or job.salary_period
    )
    if any_salary:
        if job.salary_min is None:
            errors["salary_min"] = ["Required when salary details are given."]
        for name in ("salary_currency", "salary_period"):
            if not getattr(job, name):
                errors[name] = ["Required when salary details are given."]
        if (
            job.salary_min is not None
            and job.salary_max is not None
            and job.salary_max < job.salary_min
        ):
            errors["salary_max"] = ["Must not be less than the minimum."]
    if len(job.title.strip()) < MIN_TITLE:
        errors["title"] = [f"Enter a title of at least {MIN_TITLE} characters."]
    return errors


def publish_errors(job: Job, now=None) -> dict:
    """What a job still needs before it can be published (and while it stays published)."""
    now = now or timezone.now()
    errors: dict[str, list[str]] = {}
    if len(job.title.strip()) < MIN_TITLE:
        errors["title"] = [f"Enter a title of at least {MIN_TITLE} characters."]
    if len(job.description.strip()) < MIN_DESCRIPTION:
        errors["description"] = [f"Enter a description of at least {MIN_DESCRIPTION} characters."]
    for name, label in (
        ("employment_type", "an employment type"),
        ("workplace_type", "a workplace type"),
        ("location_country", "a country"),
    ):
        if not getattr(job, name):
            errors[name] = [f"Choose {label}."]
    if job.expires_at is None:
        errors["expires_at"] = ["Set a closing date."]
    elif job.expires_at <= now:
        errors["expires_at"] = ["The closing date must be in the future."]
    elif job.expires_at > now + MAX_EXPIRY:
        errors["expires_at"] = ["The closing date must be within 90 days."]
    return errors


def _invalid(errors: dict) -> ApiError:
    return ApiError(
        "invalid_request", "The request is invalid.", status.HTTP_400_BAD_REQUEST, errors
    )


def _requirements(errors: dict) -> ApiError:
    return ApiError(
        "publish_requirements",
        "Complete the required fields before publishing.",
        status.HTTP_400_BAD_REQUEST,
        errors,
    )


def _stale() -> ApiError:
    return ApiError(
        "stale_revision",
        "This job changed elsewhere. Reload to see the latest.",
        status.HTTP_409_CONFLICT,
    )


def _transition(message: str) -> ApiError:
    return ApiError("invalid_transition", message, status.HTTP_409_CONFLICT)


def _expiry_window_errors(job: Job, now) -> dict:
    """A newly set closing date is checked against the 90-day window in any state."""
    if job.expires_at and job.expires_at > now + MAX_EXPIRY:
        return {"expires_at": ["The closing date must be within 90 days."]}
    return {}


# Writes -----------------------------------------------------------------------------


def _locked(membership, job_id) -> Job:
    job = scoped(membership).select_for_update(of=("self",)).filter(id=job_id).first()
    if job is None:
        raise Http404
    return job


def create(membership, user, values: dict) -> Job:
    if membership.role not in DRAFT_ROLES:
        raise Refused(permission_denied())
    job = Job(organization_id=membership.organization_id, created_by=user, updated_by=user)
    for name in JOB_FIELDS:
        if name in values:
            setattr(job, name, values[name])
    errors = {**format_errors(job), **_expiry_window_errors(job, timezone.now())}
    if errors:
        raise Refused(_invalid(errors))
    # The draft and its audit event commit together, or neither does.
    with transaction.atomic():
        job.save()
        record(
            "job.created",
            "success",
            actor=user,
            organization=membership.organization,
            metadata={"job_id": str(job.id), "status": job.status},
        )
    return job


def update(membership, user, job_id, values: dict) -> Job:
    revision = values.pop("revision")
    with transaction.atomic():
        job = _locked(membership, job_id)
        if membership.role not in DRAFT_ROLES:
            raise Refused(permission_denied())
        if job.status == Job.Status.CLOSED:
            raise Refused(_transition("A closed job cannot be edited."))
        if job.status == Job.Status.PUBLISHED and membership.role not in PUBLISH_ROLES:
            raise Refused(permission_denied())
        if job.revision != revision:
            raise Refused(_stale())
        changed = [n for n in JOB_FIELDS if n in values and getattr(job, n) != values[n]]
        for name in changed:
            setattr(job, name, values[name])
        now = timezone.now()
        errors = format_errors(job)
        if "expires_at" in changed:
            errors.update(_expiry_window_errors(job, now))
        if errors:
            raise Refused(_invalid(errors))
        if job.status == Job.Status.PUBLISHED:
            requirements = publish_errors(job, now)
            # An expired job may keep its past date unless the edit changes it.
            if "expires_at" not in changed:
                requirements.pop("expires_at", None)
            if requirements:
                raise Refused(_requirements(requirements))
        if not changed:
            return job
        job.revision += 1
        job.updated_by = user
        job.save()
        record(
            "job.updated",
            "success",
            actor=user,
            organization=membership.organization,
            metadata={"job_id": str(job.id), "status": job.status, "changes": sorted(changed)},
        )
    return job


def publish(membership, user, job_id, revision: int) -> Job:
    with transaction.atomic():
        job = _locked(membership, job_id)
        if membership.role not in PUBLISH_ROLES:
            raise Refused(permission_denied(), "role")
        if job.status != Job.Status.DRAFT:
            raise Refused(_transition("Only a draft can be published."))
        if job.revision != revision:
            raise Refused(_stale())
        # Read verification fresh, under a share lock, so a concurrent revoke is ordered.
        organization = Organization.objects.select_for_update().filter(id=job.organization_id).get()
        if not organization.is_verified or organization.status != Organization.Status.ACTIVE:
            raise Refused(
                ApiError(
                    "organization_unverified",
                    "Your organization must be verified before it can publish jobs. "
                    "You can keep working on drafts.",
                    status.HTTP_403_FORBIDDEN,
                ),
                "organization_unverified",
            )
        now = timezone.now()
        requirements = publish_errors(job, now)
        if requirements:
            raise Refused(_requirements(requirements), "publish_requirements")
        job.status = Job.Status.PUBLISHED
        job.published_at = now
        job.published_by = user
        job.updated_by = user
        job.revision += 1
        job.save()
        record(
            "job.published",
            "success",
            actor=user,
            organization=organization,
            metadata={"job_id": str(job.id), "status": job.status},
        )
    return job


def close(membership, user, job_id, revision: int) -> Job:
    with transaction.atomic():
        job = _locked(membership, job_id)
        if membership.role not in PUBLISH_ROLES:
            raise Refused(permission_denied())
        if job.status == Job.Status.CLOSED:
            raise Refused(_transition("The job is already closed."))
        if job.revision != revision:
            raise Refused(_stale())
        previous = job.status
        job.status = Job.Status.CLOSED
        job.closed_at = timezone.now()
        job.closed_by = user
        job.updated_by = user
        job.revision += 1
        job.save()
        record(
            "job.closed",
            "success",
            actor=user,
            organization=membership.organization,
            metadata={"job_id": str(job.id), "changes": {"status": [previous, job.status]}},
        )
    return job
