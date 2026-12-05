"""Generated CV versions (docs/package-3/CV_VERSIONS.md).

A version is generated from the current confirmed profile under the profile row
lock, so its number and its ``profile_revision`` are consistent. Regenerating the
same revision, format and template returns the existing version. Versions are never
changed or deleted here; the model refuses updates."""

from __future__ import annotations

from django.conf import settings
from django.db import transaction
from django.db.models import Max

from apps.audit.services import record
from apps.candidates.services import get_profile, lock_profile
from apps.files import services as files

from . import cvgen
from .models import CvVersion


class ProfileInsufficient(Exception):
    def __init__(self, missing: list[str]):
        super().__init__("insufficient")
        self.missing = missing


class LimitReached(Exception):
    pass


class StaleRevision(Exception):
    """The profile changed after the candidate looked at the preview."""


def preview(user) -> dict:
    profile = get_profile(user)
    snap = cvgen.snapshot(profile)
    gaps = cvgen.missing(snap)
    return {
        "profile_revision": profile.revision,
        "template_version": cvgen.TEMPLATE_VERSION,
        "snapshot": snap,
        "ready": not gaps,
        "missing": gaps,
    }


def versions_for(user):
    return CvVersion.objects.filter(profile__user=user).select_related("stored_file")


def version_data(version: CvVersion, *, snapshot: bool = False) -> dict:
    data = {
        "id": str(version.pk),
        "number": version.number,
        "format": version.format,
        "template_version": version.template_version,
        "profile_revision": version.profile_revision,
        "size": version.size,
        "sha256": version.sha256,
        "created_at": version.created_at.isoformat(),
    }
    if snapshot:
        data["snapshot"] = version.snapshot
    return data


def generate(user, fmt: str, reviewed_revision: int) -> tuple[CvVersion, bool]:
    """Returns ``(version, created)``. ``reviewed_revision`` is the profile revision of
    the preview the candidate saw; it is checked under the profile lock, so a CV is
    never generated from facts the candidate has not seen (review finding 1).
    Raises ``StaleRevision``, ``ProfileInsufficient``, ``cvgen.UnsupportedCharacters``,
    ``LimitReached`` or ``StorageUnavailable``."""
    content_type, render = cvgen.RENDERERS[fmt]
    written: list[str] = []
    try:
        return _generate(user, fmt, reviewed_revision, content_type, render, written)
    except BaseException:
        # The rendered object has no committed row: delete it (review finding 2). The
        # orphan sweep (apps/files/reconcile.py) catches a delete that fails here.
        for key in written:
            files.discard_object(key)
        raise


def _generate(user, fmt, reviewed_revision, content_type, render, written):
    with transaction.atomic():
        profile = lock_profile(user)
        if profile.revision != reviewed_revision:
            raise StaleRevision
        existing = CvVersion.objects.filter(
            profile=profile,
            profile_revision=profile.revision,
            format=fmt,
            template_version=cvgen.TEMPLATE_VERSION,
        ).first()
        if existing is not None:
            return existing, False
        snap = cvgen.snapshot(profile)
        gaps = cvgen.missing(snap)
        if gaps:
            raise ProfileInsufficient(gaps)
        if CvVersion.objects.filter(profile=profile).count() >= settings.CV_MAX_VERSIONS:
            raise LimitReached
        data = render(snap)
        number = (
            CvVersion.objects.filter(profile=profile).aggregate(n=Max("number"))["n"] or 0
        ) + 1
        stored = files.store_generated(
            data=data,
            name=f"cv-version-{number}.{fmt}",
            content_type=content_type,
            owner_user=user,
        )
        written.append(stored.clean_key)
        version = CvVersion.objects.create(
            profile=profile,
            number=number,
            format=fmt,
            template_version=cvgen.TEMPLATE_VERSION,
            profile_revision=profile.revision,
            snapshot=snap,
            stored_file=stored,
            sha256=stored.sha256,
            size=stored.size,
        )
        record(
            "cv.version_generated",
            "success",
            actor=user,
            target_user=user,
            metadata={
                "version_id": str(version.pk),
                "format": fmt,
                "profile_revision": profile.revision,
            },
        )
    return version, True
