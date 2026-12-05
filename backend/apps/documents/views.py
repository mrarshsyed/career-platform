"""Uploaded CV and extraction draft API (docs/package-3/API_V1.md).

Every route is under ``/me/``; documents are looked up within the caller's own rows,
so another candidate's IDs are ``404``. The upload request makes no broker call: the
scan and extraction sweeps pick the work up."""

from __future__ import annotations

from django.conf import settings
from rest_framework import serializers, status
from rest_framework.parsers import MultiPartParser
from rest_framework.response import Response

from apps.candidates.services import profile_data
from apps.candidates.views import CandidateView, not_found
from apps.core.errors import ApiError, error_body
from apps.core.throttles import UserThrottle, scoped
from apps.files import services as files
from apps.files.models import StoredFile
from apps.files.storage import StorageUnavailable
from apps.identity.serializers import StrictSerializer, validated

from . import cvgen, extraction, services, versions
from .models import ExtractionDraft

UPLOAD_MESSAGES = {
    "file_required": ("Choose a file to upload.", status.HTTP_400_BAD_REQUEST),
    "unsupported_type": ("Upload a PDF or Word (.docx) file.", status.HTTP_400_BAD_REQUEST),
    "file_empty": ("The file is empty.", status.HTTP_400_BAD_REQUEST),
    "file_too_large": ("The file is larger than 10 MB.", status.HTTP_413_REQUEST_ENTITY_TOO_LARGE),
}


def _storage_unavailable() -> ApiError:
    return ApiError(
        "storage_unavailable",
        "File storage is unavailable. Try again later, or enter your details manually.",
        status.HTTP_503_SERVICE_UNAVAILABLE,
    )


def _document(user, document_id):
    document = services.documents_for(user).filter(pk=document_id).first()
    if document is None:
        raise not_found()
    return document


class UploadView(CandidateView):
    parser_classes = [MultiPartParser]

    def get_throttles(self):
        return [scoped(UserThrottle, "cv_upload")()]

    def post(self, request):
        upload = request.FILES.get("file")
        if set(request.data.keys()) - {"file"}:
            raise ApiError(
                "invalid_request",
                "The request is invalid.",
                status.HTTP_400_BAD_REQUEST,
                {name: ["Unknown field."] for name in sorted(set(request.data) - {"file"})},
            )
        try:
            document, created = services.upload_cv(request, upload)
        except services.UploadRefused as refused:
            message, http_status = UPLOAD_MESSAGES[refused.code]
            raise ApiError(refused.code, message, http_status) from None
        except services.LimitReached:
            raise ApiError(
                "limit_reached",
                f"You can keep up to {settings.CV_MAX_DOCUMENTS} uploaded CVs.",
                status.HTTP_409_CONFLICT,
            ) from None
        except StorageUnavailable:
            raise _storage_unavailable() from None
        except files.NotAllowed:
            raise not_found() from None
        document = _document(request.user, document.pk)
        return Response(
            services.document_data(document),
            status.HTTP_202_ACCEPTED if created else status.HTTP_200_OK,
        )


class DocumentListView(CandidateView):
    def get(self, request):
        return Response(
            {"documents": [services.document_data(d) for d in services.documents_for(request.user)]}
        )


class DocumentView(CandidateView):
    def get(self, request, document_id):
        return Response(services.document_data(_document(request.user, document_id)))


class DocumentDownloadView(CandidateView):
    def post(self, request, document_id):
        stored = _document(request.user, document_id).stored_file
        if stored.state != StoredFile.State.CLEAN:
            raise ApiError(
                "file_unavailable",
                "This file is not available.",
                status.HTTP_409_CONFLICT,
                fields={"state": [stored.state]},
            )
        try:
            url = files.issue_download_url(request, stored)
        except StorageUnavailable:
            raise _storage_unavailable() from None
        return Response({"url": url, "expires_in": settings.S3_DOWNLOAD_URL_SECONDS})


class RetryView(CandidateView):
    def post(self, request, document_id):
        document = _document(request.user, document_id)
        if not extraction.request_retry(document.extraction.pk):
            raise ApiError(
                "retry_not_allowed",
                "Extraction cannot be retried for this file.",
                status.HTTP_409_CONFLICT,
            )
        return Response(
            services.document_data(_document(request.user, document_id)),
            status.HTTP_202_ACCEPTED,
        )


def _draft(user, document_id) -> ExtractionDraft:
    draft = (
        ExtractionDraft.objects.select_related("job", "profile")
        .filter(job__document__pk=document_id, job__document__owner=user)
        .first()
    )
    if draft is None:
        raise not_found()
    return draft


def _stale(extra: dict) -> Response:
    """``409 stale_revision`` with the current data beside the error envelope, as
    ``PATCH /me/profile`` does, so the client can refresh without losing its choices."""
    body = error_body(
        "stale_revision",
        "Your profile changed on another device. Check the latest details and try again.",
    )
    body.update(extra)
    return Response(body, status.HTTP_409_CONFLICT)


def _decided() -> ApiError:
    return ApiError(
        "draft_already_decided",
        "These extracted details were already confirmed or discarded.",
        status.HTTP_409_CONFLICT,
    )


class DraftView(CandidateView):
    def get(self, request, document_id):
        return Response(services.draft_data(_draft(request.user, document_id)))


class DraftConfirmView(CandidateView):
    def post(self, request, document_id):
        _draft(request.user, document_id)  # ownership first: 404 before body validation
        body = dict(validated(services.ConfirmSerializer, request))
        try:
            result = services.confirm_draft(request.user, document_id, body)
        except services.DraftDecided:
            raise _decided() from None
        except services.StaleRevision as exc:
            return _stale(
                {
                    "profile": profile_data(exc.profile),
                    "draft": services.draft_data(_draft(request.user, document_id)),
                }
            )
        except services.ConfirmationRequired as exc:
            raise ApiError(
                "confirmation_required",
                "Some details would replace values you already confirmed. Choose which to replace.",
                status.HTTP_409_CONFLICT,
                {"conflicts": exc.conflicts},
            ) from None
        except services.ConfirmInvalid as exc:
            raise ApiError(
                "invalid_request",
                "The request is invalid.",
                status.HTTP_400_BAD_REQUEST,
                exc.errors,
            ) from None
        except services.LimitReached:
            raise ApiError(
                "limit_reached",
                "Adding these entries would exceed a section limit.",
                status.HTTP_409_CONFLICT,
            ) from None
        if result is None:
            raise not_found()
        profile, decision = result
        return Response({"profile": profile_data(profile), "decision": decision})


class DraftRejectView(CandidateView):
    def post(self, request, document_id):
        try:
            draft = services.reject_draft(request.user, document_id)
        except services.DraftDecided:
            raise _decided() from None
        if draft is None:
            raise not_found()
        return Response(services.draft_data(draft))


# Generated CV versions ---------------------------------------------------------------


class GenerateSerializer(StrictSerializer):
    format = serializers.ChoiceField(choices=["pdf", "docx"])
    # The profile revision of the preview the candidate looked at. Required.
    profile_revision = serializers.IntegerField(min_value=1)


def _version(user, version_id):
    version = versions.versions_for(user).filter(pk=version_id).first()
    if version is None:
        raise not_found()
    return version


class VersionPreviewView(CandidateView):
    def get(self, request):
        return Response(versions.preview(request.user))


class VersionListView(CandidateView):
    def get_throttles(self):
        if self.request.method == "POST":
            return [scoped(UserThrottle, "cv_version")()]
        return []

    def get(self, request):
        return Response(
            {"versions": [versions.version_data(v) for v in versions.versions_for(request.user)]}
        )

    def post(self, request):
        body = validated(GenerateSerializer, request)
        try:
            version, created = versions.generate(
                request.user, body["format"], body["profile_revision"]
            )
        except versions.StaleRevision:
            return _stale({"preview": versions.preview(request.user)})
        except versions.ProfileInsufficient as exc:
            raise ApiError(
                "profile_insufficient",
                "Add your full name and at least one experience, education or skill entry first.",
                status.HTTP_409_CONFLICT,
                {"missing": exc.missing},
            ) from None
        except cvgen.UnsupportedCharacters as exc:
            raise ApiError(
                "unsupported_characters",
                "Some characters cannot be shown in the PDF. Generate a Word document instead.",
                status.HTTP_409_CONFLICT,
                {"field": [exc.field]},
            ) from None
        except versions.LimitReached:
            raise ApiError(
                "limit_reached",
                f"You can keep up to {settings.CV_MAX_VERSIONS} generated CVs.",
                status.HTTP_409_CONFLICT,
            ) from None
        except StorageUnavailable:
            raise _storage_unavailable() from None
        return Response(
            versions.version_data(version, snapshot=True),
            status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class VersionView(CandidateView):
    def get(self, request, version_id):
        return Response(versions.version_data(_version(request.user, version_id), snapshot=True))


class VersionDownloadView(CandidateView):
    def post(self, request, version_id):
        stored = _version(request.user, version_id).stored_file
        try:
            url = files.issue_download_url(request, stored)
        except StorageUnavailable:
            raise _storage_unavailable() from None
        return Response({"url": url, "expires_in": settings.S3_DOWNLOAD_URL_SECONDS})
