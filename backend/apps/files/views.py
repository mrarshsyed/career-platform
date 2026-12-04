"""Retrieval of clean files (docs/package-2b/PRIVATE_STORAGE.md). No upload endpoint."""

from __future__ import annotations

from django.conf import settings
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.errors import ApiError

from .models import StoredFile
from .services import can_read, issue_download_url
from .storage import StorageUnavailable


def _not_found() -> ApiError:
    return ApiError("not_found", "Not found.", status.HTTP_404_NOT_FOUND)


class DownloadUrlView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, file_id):
        stored = StoredFile.objects.select_related("organization").filter(pk=file_id).first()
        # Unknown and unreadable files are indistinguishable.
        if stored is None or not can_read(request, stored):
            raise _not_found()
        if stored.state != StoredFile.State.CLEAN:
            raise ApiError(
                "file_unavailable",
                "This file is not available.",
                status.HTTP_409_CONFLICT,
                fields={"state": [stored.state]},
            )
        try:
            url = issue_download_url(request, stored)
        except StorageUnavailable as exc:
            raise ApiError(
                "storage_unavailable",
                "File storage is unavailable.",
                status.HTTP_503_SERVICE_UNAVAILABLE,
            ) from exc
        return Response({"url": url, "expires_in": settings.S3_DOWNLOAD_URL_SECONDS})
