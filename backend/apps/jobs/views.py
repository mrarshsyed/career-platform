"""Jobs API (docs/package-5a/API_V1.md): employer management under
``/organization/jobs`` and candidate reads under ``/jobs``."""

from __future__ import annotations

import re

from django.conf import settings
from django.http import Http404
from rest_framework import status
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.candidates import codes
from apps.candidates import services as profiles
from apps.candidates.views import IsCareerCandidate
from apps.core.errors import ApiError
from apps.core.throttles import IpThrottle, UserThrottle, scoped
from apps.identity.serializers import validated
from apps.tenancy.context import organization_body
from apps.tenancy.permissions import HasActiveOrganization, IsEmployer

from . import comparison, services
from .models import Job, JobModerationHold
from .serializers import (
    JobCreateSerializer,
    JobPatchSerializer,
    RevisionSerializer,
    employer_body,
    public_body,
)

MAX_EMPLOYER_ROWS = 200
PAGE_SIZE = 20


def _employer_response(job: Job, http_status=status.HTTP_200_OK) -> Response:
    job = Job.objects.select_related(
        "organization", "created_by", "updated_by", "published_by", "closed_by"
    ).get(id=job.id)
    hold = JobModerationHold.active.filter(job=job).first()
    body = employer_body(
        job,
        missing=sorted(services.publish_errors(job)) if job.status == Job.Status.DRAFT else [],
        visible=services.is_visible(job),
        held_at=hold.placed_at if hold else None,
    )
    return Response(body, status=http_status)


def _run(request, action, *args):
    """Run a service call; record audited refusals after its transaction has ended."""
    try:
        return action(request.membership, request.user, *args)
    except services.Refused as refused:
        if refused.audit_reason:
            record(
                "job.publish_denied",
                "denied",
                actor=request.user,
                organization=request.membership.organization,
                metadata={"reason": refused.audit_reason, "job_id": str(args[0])},
            )
        raise refused.error from None


class EmployerJobsView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer, HasActiveOrganization]


class EmployerJobListView(EmployerJobsView):
    def get(self, request):
        membership = request.membership
        organization = membership.organization
        visible_ids = set(
            Job.objects.visible()
            .filter(organization_id=organization.id)
            .values_list("id", flat=True)
        )
        jobs = list(services.scoped(membership).order_by("-created_at")[:MAX_EMPLOYER_ROWS])
        held = dict(
            JobModerationHold.active.filter(job_id__in=[job.id for job in jobs]).values_list(
                "job_id", "placed_at"
            )
        )
        return Response(
            {
                "organization": {
                    **organization_body(organization),
                    "verification_status": organization.verification_status,
                    "verified_at": organization.verified_at.isoformat()
                    if organization.verified_at
                    else None,
                },
                "role": membership.role,
                "permissions": services.permissions_for(membership),
                "jobs": [
                    employer_body(
                        job,
                        missing=sorted(services.publish_errors(job))
                        if job.status == Job.Status.DRAFT
                        else [],
                        visible=job.id in visible_ids,
                        held_at=held.get(job.id),
                    )
                    for job in jobs
                ],
            }
        )

    def post(self, request):
        data = validated(JobCreateSerializer, request)
        job = _run(request, lambda m, u: services.create(m, u, data))
        return _employer_response(job, status.HTTP_201_CREATED)


class EmployerJobOptionsView(EmployerJobsView):
    """Code lists for the job form (the same ISO lists as the candidate profile)."""

    def get(self, request):
        def rows(table):
            return [{"code": code, "name": name} for code, name in table.items()]

        return Response(
            {"countries": rows(codes.countries()), "currencies": rows(codes.currencies())}
        )


class EmployerJobDetailView(EmployerJobsView):
    def get(self, request, job_id):
        job = services.scoped(request.membership).filter(id=job_id).first()
        if job is None:
            raise Http404
        return _employer_response(job)

    def patch(self, request, job_id):
        data = dict(validated(JobPatchSerializer, request))
        return _employer_response(_run(request, services.update, job_id, data))


class EmployerJobPublishView(EmployerJobsView):
    def post(self, request, job_id):
        data = validated(RevisionSerializer, request)
        return _employer_response(_run(request, services.publish, job_id, data["revision"]))


class EmployerJobCloseView(EmployerJobsView):
    def post(self, request, job_id):
        data = validated(RevisionSerializer, request)
        return _employer_response(_run(request, services.close, job_id, data["revision"]))


# Candidate reads ------------------------------------------------------------------


def _with_comparison(user, jobs) -> list[dict]:
    """Public job bodies plus, for the caller only, the comparison with their own saved
    profile (Package 5B, ``comparison-v1``) and their application to each job. An
    anonymous visitor gets the public body alone: no comparison, no application."""
    from apps.applications.models import Application

    if not user.is_authenticated:
        return [public_body(job) for job in jobs]

    profile = profiles.get_profile(user)
    countries = codes.countries()
    applied = {
        a.job_id: a
        for a in Application.objects.filter(candidate=user, job_id__in=[j.id for j in jobs])
    }
    out = []
    for job in jobs:
        application = applied.get(job.id)
        out.append(
            {
                **public_body(job),
                "comparison": comparison.compare(job, profile, countries),
                "application": {"id": str(application.id), "status": application.status}
                if application
                else None,
            }
        )
    return out


class CanReadPublicJobs(BasePermission):
    """Signed-in candidates as before (Package 5A). Anonymous visitors only while
    ``PUBLIC_JOBS_ENABLED`` is on (off by default when deployed); otherwise ``401``.
    Other signed-in accounts keep ``403 not_candidate``."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return settings.PUBLIC_JOBS_ENABLED
        return IsCareerCandidate().has_permission(request, view)


class PublicJobsStatusView(APIView):
    """Lets the frontend gate the public job pages with the same server-side switch
    (like ``auth/registration``). Anonymous, no data."""

    permission_classes = [AllowAny]

    def get(self, request):
        return Response({"open": bool(settings.PUBLIC_JOBS_ENABLED)})


class PublicJobsView(APIView):
    permission_classes = [CanReadPublicJobs]

    def get_throttles(self):
        if self.request.user.is_authenticated:
            return [scoped(UserThrottle, "jobs_read")()]
        return [scoped(IpThrottle, "jobs_read_anon")()]


# ASCII digits only: str.isdigit() also accepts characters such as "²" that int()
# rejects, and int() accepts Arabic-Indic and other non-ASCII digits. Four digits bound the
# conversion before the range check.
_PAGE = re.compile(r"[0-9]{1,4}")
MAX_PAGE = 1000


def _page_number(raw: str) -> int:
    page = int(raw) if _PAGE.fullmatch(raw) else 0
    if not 1 <= page <= MAX_PAGE:
        raise ApiError(
            "invalid_request",
            "The request is invalid.",
            status.HTTP_400_BAD_REQUEST,
            {"page": [f"Use a page number from 1 to {MAX_PAGE}."]},
        )
    return page


class PublicJobListView(PublicJobsView):
    def get(self, request):
        page = _page_number(request.query_params.get("page", "1"))
        start = (page - 1) * PAGE_SIZE
        rows = list(
            Job.objects.visible()
            .select_related("organization")
            .order_by("-published_at", "id")[start : start + PAGE_SIZE + 1]
        )
        return Response(
            {
                "jobs": _with_comparison(request.user, rows[:PAGE_SIZE]),
                "page": page,
                "page_size": PAGE_SIZE,
                "has_next": len(rows) > PAGE_SIZE,
            }
        )


class PublicJobDetailView(PublicJobsView):
    def get(self, request, job_id):
        # Same query as the list: a job that is not visible is simply not found.
        job = Job.objects.visible().select_related("organization").filter(id=job_id).first()
        if job is None:
            raise Http404
        return Response(_with_comparison(request.user, [job])[0])
