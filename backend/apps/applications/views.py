"""Applications API (docs/package-5b/API_V1.md). Candidates only; every read and
write is scoped to the caller's own applications."""

from __future__ import annotations

from django.http import Http404
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.candidates import services as profiles
from apps.candidates.views import IsCareerCandidate
from apps.core.throttles import UserThrottle, scoped
from apps.identity.serializers import StrictSerializer, validated
from apps.jobs.models import Job
from apps.jobs.serializers import public_body

from . import services, snapshot
from .models import Application

MAX_ROWS = 200


class SubmitInput(StrictSerializer):
    profile_revision = serializers.IntegerField(min_value=1)
    job_revision = serializers.IntegerField(min_value=1)
    confirm = serializers.BooleanField()
    cover_note = serializers.CharField(
        max_length=snapshot.COVER_NOTE_MAX, allow_blank=True, required=False, trim_whitespace=True
    )

    def validate_confirm(self, value):
        if value is not True:
            raise serializers.ValidationError("Confirm that you have reviewed what will be shared.")
        return value


def summary_body(application: Application, visible_ids: set) -> dict:
    return {
        "id": str(application.id),
        "status": application.status,
        "submitted_at": application.submitted_at.isoformat(),
        "withdrawn_at": application.withdrawn_at.isoformat() if application.withdrawn_at else None,
        # Package 5C: never the revision, who changed the status, or employer notes.
        "status_changed_at": application.status_changed_at.isoformat(),
        "profile_revision": application.profile_revision,
        "job": application.job_snapshot,
        "job_available": application.job_id in visible_ids,
    }


def detail_body(application: Application) -> dict:
    visible = set(Job.objects.visible().filter(id=application.job_id).values_list("id", flat=True))
    return {**summary_body(application, visible), "shared": application.snapshot}


def ref(application: Application | None) -> dict | None:
    return {"id": str(application.id), "status": application.status} if application else None


class CandidateApplicationsView(APIView):
    permission_classes = [IsCareerCandidate]

    def get_throttles(self):
        if self.request.method == "POST":
            return [scoped(UserThrottle, "application_write")()]
        return []


class ApplicationPreviewView(CandidateApplicationsView):
    def get(self, request, job_id):
        job = services.visible_job(job_id)
        profile = profiles.get_profile(request.user)
        existing = Application.objects.filter(job=job, candidate=request.user).first()
        return Response(
            {
                "job": public_body(job),
                "job_revision": job.revision,
                "profile_revision": profile.revision,
                "shared": snapshot.build(profile, request.user),
                "missing": snapshot.missing(profile),
                "existing_application": ref(existing),
            }
        )


class ApplicationSubmitView(CandidateApplicationsView):
    def post(self, request, job_id):
        data = validated(SubmitInput, request)
        application = services.submit(
            request.user,
            job_id,
            data["profile_revision"],
            data["job_revision"],
            data.get("cover_note", ""),
        )
        return Response(detail_body(application), status=status.HTTP_201_CREATED)


class MyApplicationListView(CandidateApplicationsView):
    def get(self, request):
        rows = list(services.own(request.user).order_by("-submitted_at")[:MAX_ROWS])
        visible = set(
            Job.objects.visible()
            .filter(id__in=[a.job_id for a in rows])
            .values_list("id", flat=True)
        )
        return Response({"applications": [summary_body(a, visible) for a in rows]})


class MyApplicationDetailView(CandidateApplicationsView):
    def get(self, request, application_id):
        application = services.own(request.user).filter(id=application_id).first()
        if application is None:
            raise Http404
        return Response(detail_body(application))


class MyApplicationWithdrawView(CandidateApplicationsView):
    def post(self, request, application_id):
        return Response(detail_body(services.withdraw(request.user, application_id)))
