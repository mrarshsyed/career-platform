"""Employer applicant routes (docs/package-5c/API_V1.md).

Permission stack as for employer jobs (Package 5A): authenticated, active membership
with MFA, re-validated active organization. ``pipeline`` then scopes every lookup to a
job of that organization and the applications of that job, and allows owners and
admins only (DEC-5C-1).

Review fix 2 (Package 6A): every route checks verification and builds its whole
response (list rows, or the detail with its snapshot and notes) in one transaction
that holds FOR SHARE on the organization row. A revocation (FOR UPDATE) that commits
first makes the request return ``403 organization_unverified`` with no applicant
data; a revocation that starts later waits until the response has been built."""

from __future__ import annotations

from django.db import transaction
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.throttles import UserThrottle, scoped
from apps.identity.serializers import StrictSerializer, validated
from apps.tenancy.permissions import HasActiveOrganization, IsEmployer

from . import pipeline
from .models import Application, ApplicationNote

MAX_ROWS = 200
MAX_NOTES = 200


class StatusInput(StrictSerializer):
    status = serializers.ChoiceField(
        choices=[
            Application.Status.IN_REVIEW,
            Application.Status.SHORTLISTED,
            Application.Status.REJECTED,
        ]
    )
    revision = serializers.IntegerField(min_value=1)


class NoteInput(StrictSerializer):
    body = serializers.CharField(max_length=ApplicationNote.BODY_MAX, trim_whitespace=True)


def _iso(value):
    return value.isoformat() if value else None


def summary_body(application: Application) -> dict:
    contact = application.snapshot.get("contact", {})
    return {
        "id": str(application.id),
        "status": application.status,
        "revision": application.revision,
        "submitted_at": _iso(application.submitted_at),
        "withdrawn_at": _iso(application.withdrawn_at),
        "status_changed_at": _iso(application.status_changed_at),
        "candidate": {
            "full_name": contact.get("full_name", ""),
            "headline": application.snapshot.get("headline", ""),
        },
    }


def job_ref(job) -> dict:
    return {
        "id": str(job.id),
        "title": job.title,
        "status": job.status,
        "effective_status": job.effective_status(),
    }


def detail_body(job, application: Application) -> dict:
    # The newest MAX_NOTES notes, shown oldest to newest, so a note just added is always
    # returned; older ones are counted, not silently dropped (review fix 1).
    all_notes = ApplicationNote.objects.filter(application=application)
    total = all_notes.count()
    notes = list(all_notes.select_related("author").order_by("-created_at", "-id")[:MAX_NOTES])
    notes.reverse()
    return {
        **summary_body(application),
        "job": job_ref(job),
        "shared": application.snapshot,
        "allowed_transitions": pipeline.allowed_transitions(application),
        "notes": [
            {
                "id": str(note.id),
                "body": note.body,
                "author": {"id": str(note.author_id), "full_name": note.author.full_name},
                "created_at": _iso(note.created_at),
            }
            for note in notes
        ],
        "older_notes_omitted": total - len(notes),
    }


class EmployerApplicationsView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer, HasActiveOrganization]

    def get_throttles(self):
        if self.request.method == "POST":
            return [scoped(UserThrottle, "application_review")()]
        return []


class EmployerApplicationListView(EmployerApplicationsView):
    def get(self, request, job_id):
        with transaction.atomic():
            job = pipeline.scoped_job(request.membership, job_id, lock_organization=True)
            rows = pipeline.applications_for(job).order_by("-submitted_at", "id")[:MAX_ROWS]
            body = {"job": job_ref(job), "applications": [summary_body(a) for a in rows]}
        return Response(body)


class EmployerApplicationDetailView(EmployerApplicationsView):
    def get(self, request, job_id, application_id):
        with transaction.atomic():
            job, application = pipeline.get_application(
                request.membership, job_id, application_id, lock_organization=True
            )
            body = detail_body(job, application)
        return Response(body)


class EmployerApplicationStatusView(EmployerApplicationsView):
    def post(self, request, job_id, application_id):
        # Scope, role and verification first, so an out-of-scope or paused request is
        # 404 or 403, never 400. The response is built under the same organization lock
        # as the change (the nested atomic blocks are savepoints of this transaction).
        with transaction.atomic():
            pipeline.get_application(
                request.membership, job_id, application_id, lock_organization=True
            )
            data = validated(StatusInput, request)
            job, application = pipeline.change_status(
                request.membership,
                request.user,
                job_id,
                application_id,
                data["status"],
                data["revision"],
            )
            body = detail_body(job, application)
        return Response(body)


class EmployerApplicationNoteView(EmployerApplicationsView):
    def post(self, request, job_id, application_id):
        with transaction.atomic():
            pipeline.get_application(
                request.membership, job_id, application_id, lock_organization=True
            )
            data = validated(NoteInput, request)
            job, application = pipeline.add_note(
                request.membership, request.user, job_id, application_id, data["body"]
            )
            body = detail_body(job, application)
        return Response(body, status=status.HTTP_201_CREATED)
