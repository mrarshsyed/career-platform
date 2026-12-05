"""Profile and onboarding operations. Ownership always comes from the caller's
account; every write that changes confirmed facts increments ``revision``."""

from __future__ import annotations

from dataclasses import dataclass

from django.db import IntegrityError, transaction
from django.db.models import F, Max
from django.db.models.functions import Lower
from django.utils import timezone

from . import serializers as s
from . import strength
from .models import (
    CandidateProfile,
    Certification,
    Education,
    Experience,
    Language,
    OnboardingProgress,
    Skill,
)

STEPS = {
    "manual": [
        "personal",
        "experience",
        "education",
        "skills",
        "languages",
        "preferences",
        "direction",
        "review",
    ],
}
STEPS["cv"] = ["upload", "review_extraction", *STEPS["manual"]]
CHOOSE_PATH = "choose_path"


@dataclass(frozen=True)
class Section:
    name: str
    model: type
    serializer: type
    limit: int
    fields: tuple[str, ...]
    unique_name: bool = False
    ordered: bool = False


SECTIONS = {
    "experience": Section(
        "experience",
        Experience,
        s.ExperienceSerializer,
        50,
        (
            "title",
            "company",
            "location",
            "start_month",
            "end_month",
            "is_current",
            "description",
            "position",
        ),
        ordered=True,
    ),
    "education": Section(
        "education",
        Education,
        s.EducationSerializer,
        30,
        (
            "institution",
            "qualification",
            "field_of_study",
            "start_month",
            "end_month",
            "description",
            "position",
        ),
        ordered=True,
    ),
    "skills": Section(
        "skills", Skill, s.SkillSerializer, 100, ("name", "proficiency"), unique_name=True
    ),
    "languages": Section(
        "languages", Language, s.LanguageSerializer, 20, ("name", "proficiency"), unique_name=True
    ),
    "certifications": Section(
        "certifications",
        Certification,
        s.CertificationSerializer,
        50,
        ("name", "issuer", "issued_month", "expires_month"),
    ),
}
MONTH_FIELDS = {"start_month", "end_month", "issued_month", "expires_month"}


class LimitReached(Exception):
    pass


class Duplicate(Exception):
    pass


class FieldErrors(Exception):
    def __init__(self, errors: dict):
        super().__init__("invalid")
        self.errors = errors


class StaleRevision(Exception):
    pass


class ProfileIncomplete(Exception):
    def __init__(self, missing: list[str]):
        super().__init__("incomplete")
        self.missing = missing


class InvalidStep(Exception):
    pass


# Profile ---------------------------------------------------------------------------


def get_profile(user) -> CandidateProfile:
    """The caller's profile, created on first use with its onboarding progress."""
    profile = CandidateProfile.objects.filter(user=user).first()
    if profile is None:
        try:
            with transaction.atomic():
                profile = CandidateProfile.objects.create(user=user, full_name=user.full_name)
                OnboardingProgress.objects.create(profile=profile)
        except IntegrityError:  # a concurrent first request created it
            profile = CandidateProfile.objects.get(user=user)
    return profile


def lock_profile(user) -> CandidateProfile:
    """Lock the caller's profile row: serializes revision changes and entry limits."""
    profile = get_profile(user)
    return CandidateProfile.objects.select_for_update().get(pk=profile.pk)


def bump(profile: CandidateProfile) -> int:
    CandidateProfile.objects.filter(pk=profile.pk).update(
        revision=F("revision") + 1, updated_at=timezone.now()
    )
    profile.refresh_from_db(fields=["revision", "updated_at"])
    return profile.revision


def entry_data(section: Section, entry) -> dict:
    data = {"id": str(entry.pk), "source": entry.source}
    for name in section.fields:
        value = getattr(entry, name)
        data[name] = s.month(value) if name in MONTH_FIELDS else value
    data["source_document"] = (
        str(entry.source_document_id) if getattr(entry, "source_document_id", None) else None
    )
    data["created_at"] = entry.created_at.isoformat()
    data["updated_at"] = entry.updated_at.isoformat()
    return data


def profile_data(profile: CandidateProfile) -> dict:
    data = {"id": str(profile.pk), "revision": profile.revision}
    for name in s.PROFILE_FIELDS:
        value = getattr(profile, name)
        data[name] = str(value) if name == "salary_min" and value is not None else value
    for name, section in SECTIONS.items():
        data[name] = [entry_data(section, e) for e in getattr(profile, name).all()]
    data["updated_at"] = profile.updated_at.isoformat()
    data["strength"] = strength.for_profile(profile)
    return data


def update_profile(user, values: dict) -> CandidateProfile:
    revision = values.pop("revision")
    with transaction.atomic():
        profile = lock_profile(user)
        if profile.revision != revision:
            raise StaleRevision
        merged = {name: getattr(profile, name) for name in s.PROFILE_FIELDS} | values
        errors = s.check_salary(merged)
        if errors:
            raise FieldErrors(errors)
        changed = [name for name, value in values.items() if getattr(profile, name) != value]
        if changed:
            for name in changed:
                setattr(profile, name, values[name])
            profile.revision += 1
            profile.save(update_fields=[*changed, "revision", "updated_at"])
    return profile


# Sections --------------------------------------------------------------------------


def _name_taken(section: Section, profile, name: str, exclude=None) -> bool:
    if not section.unique_name:
        return False
    rows = section.model.objects.filter(profile=profile).annotate(n=Lower("name"))
    if exclude is not None:
        rows = rows.exclude(pk=exclude)
    return rows.filter(n=name.lower()).exists()


def add_entry(user, section: Section, values: dict, *, source="manual", document=None):
    """Add one entry. Returns ``(entry, revision)``."""
    errors = section.serializer.check(values)
    if errors:
        raise FieldErrors(errors)
    with transaction.atomic():
        profile = lock_profile(user)
        if section.model.objects.filter(profile=profile).count() >= section.limit:
            raise LimitReached
        if _name_taken(section, profile, values.get("name", "")):
            raise Duplicate
        if section.ordered and "position" not in values:
            top = section.model.objects.filter(profile=profile).aggregate(m=Max("position"))["m"]
            values["position"] = 0 if top is None else top + 1
        extra = {"source_document": document} if document is not None else {}
        entry = section.model.objects.create(profile=profile, source=source, **values, **extra)
        revision = bump(profile)
    return entry, revision


def update_entry(user, section: Section, entry_id, values: dict):
    with transaction.atomic():
        profile = lock_profile(user)
        entry = section.model.objects.filter(profile=profile, pk=entry_id).first()
        if entry is None:
            return None, None
        merged = {name: getattr(entry, name) for name in section.fields} | values
        errors = section.serializer.check(merged)
        if errors:
            raise FieldErrors(errors)
        if "name" in values and _name_taken(section, profile, values["name"], exclude=entry.pk):
            raise Duplicate
        changed = [name for name, value in values.items() if getattr(entry, name) != value]
        revision = profile.revision
        if changed:
            for name in changed:
                setattr(entry, name, values[name])
            entry.save(update_fields=[*changed, "updated_at"])
            revision = bump(profile)
    return entry, revision


def delete_entry(user, section: Section, entry_id) -> bool:
    with transaction.atomic():
        profile = lock_profile(user)
        deleted, _ = section.model.objects.filter(profile=profile, pk=entry_id).delete()
        if deleted:
            bump(profile)
    return bool(deleted)


# Onboarding ------------------------------------------------------------------------


def steps_for(path: str) -> list[str]:
    return [CHOOSE_PATH, *STEPS[path]] if path else [CHOOSE_PATH]


def onboarding_data(profile: CandidateProfile) -> dict:
    progress = profile.onboarding
    return {
        "state": progress.state,
        "path": progress.path or None,
        "current_step": progress.current_step,
        "completed_steps": progress.completed_steps,
        "steps": steps_for(progress.path),
        "started_at": progress.started_at.isoformat() if progress.started_at else None,
        "completed_at": progress.completed_at.isoformat() if progress.completed_at else None,
        "strength": strength.for_profile(profile),
    }


def save_progress(user, values: dict) -> CandidateProfile:
    with transaction.atomic():
        profile = lock_profile(user)
        progress = OnboardingProgress.objects.select_for_update().get(profile=profile)
        path = values.get("path") or progress.path
        allowed = steps_for(path)
        step = values["current_step"]
        done = values.get("completed_step")
        if step not in allowed or (done is not None and done not in allowed):
            raise InvalidStep
        if path != progress.path:
            progress.path = path  # switching keeps every confirmed fact
        if path and progress.state == OnboardingProgress.State.NOT_STARTED:
            progress.state = OnboardingProgress.State.IN_PROGRESS
            progress.started_at = timezone.now()
        progress.current_step = step
        if done and done not in progress.completed_steps:
            progress.completed_steps = [*progress.completed_steps, done]
        progress.save()
    return profile


def complete(user) -> CandidateProfile:
    with transaction.atomic():
        profile = lock_profile(user)
        progress = OnboardingProgress.objects.select_for_update().get(profile=profile)
        if progress.state != OnboardingProgress.State.COMPLETED:
            result = strength.for_profile(profile)
            if result["blocking"]:
                raise ProfileIncomplete(result["blocking"])
            now = timezone.now()
            progress.state = OnboardingProgress.State.COMPLETED
            progress.started_at = progress.started_at or now
            progress.completed_at = now
            if "review" not in progress.completed_steps:
                progress.completed_steps = [*progress.completed_steps, "review"]
            progress.save()
    return profile
