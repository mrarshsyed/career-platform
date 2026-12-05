"""Read-only queries other apps use (profile strength)."""

from __future__ import annotations

from apps.files.models import StoredFile

from .models import CandidateDocument


def has_usable_cv(profile) -> bool:
    """A clean uploaded CV, or a generated CV version (Checkpoint 3)."""
    if CandidateDocument.objects.filter(
        owner_id=profile.user_id, stored_file__state=StoredFile.State.CLEAN
    ).exists():
        return True
    versions = getattr(profile, "cv_versions", None)
    return bool(versions is not None and versions.exists())
