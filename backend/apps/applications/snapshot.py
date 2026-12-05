"""What an application shares (``application-snapshot-v1``, DEC-5B-4).

The review step and the stored snapshot use this one function, so the candidate sees
exactly what is stored. Preferences, salary expectation, job-search status, career
direction and CV files are never included."""

from __future__ import annotations

from apps.candidates import serializers as s
from apps.candidates.models import CandidateProfile

VERSION = 1
COVER_NOTE_MAX = 2000

SECTIONS = {
    "experience": (
        "experience",
        ("title", "company", "location", "start_month", "end_month", "is_current", "description"),
    ),
    "education": (
        "education",
        (
            "institution",
            "qualification",
            "field_of_study",
            "start_month",
            "end_month",
            "description",
        ),
    ),
    "skills": ("skills", ("name", "proficiency")),
    "languages": ("languages", ("name", "proficiency")),
    "certifications": ("certifications", ("name", "issuer", "issued_month", "expires_month")),
}
MONTHS = {"start_month", "end_month", "issued_month", "expires_month"}


def _entries(profile: CandidateProfile, related: str, fields) -> list[dict]:
    # The models' default ordering (position, then creation) is the profile's order.
    return [
        {name: s.month(getattr(e, name)) if name in MONTHS else getattr(e, name) for name in fields}
        for e in getattr(profile, related).all()
    ]


def build(profile: CandidateProfile, user, cover_note: str = "") -> dict:
    return {
        "version": VERSION,
        "contact": {
            "full_name": profile.full_name,
            "email": user.email,
            "phone": profile.phone,
            "city": profile.city,
            "country": profile.country,
        },
        "headline": profile.headline,
        "summary": profile.summary,
        **{key: _entries(profile, related, fields) for key, (related, fields) in SECTIONS.items()},
        "cover_note": cover_note,
    }


def missing(profile: CandidateProfile) -> list[str]:
    """Profile parts that will be shared empty (shown in the review, not blocking)."""
    out = [name for name in ("headline", "summary", "phone") if not getattr(profile, name)]
    for key, (related, _) in SECTIONS.items():
        if not getattr(profile, related).exists():
            out.append(key)
    return out
