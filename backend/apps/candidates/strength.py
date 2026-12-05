"""Profile strength v1: deterministic completeness (docs/package-3/ONBOARDING.md).

Completeness only. It is not Career Strength, Job Match or any hiring probability.
The same profile always gives the same result. Items and weights live here and
change in code only (DEC-3-4: provisional until the owner revises them).
"""

from __future__ import annotations

from dataclasses import dataclass

from .models import CareerStage

VERSION = "profile-strength-v1"
REQUIRED_WEIGHT = 70
RECOMMENDED_WEIGHT = 30

# Required for completeness but not for finishing onboarding (D-029: a manual-path
# candidate generates the CV from the completed profile).
NON_BLOCKING = frozenset({"cv"})

# Onboarding step where each item is completed; also the display order.
STEP = {
    "full_name": "personal",
    "location": "personal",
    "career_stage": "personal",
    "headline": "personal",
    "summary": "personal",
    "experience": "experience",
    "education": "education",
    "skills": "skills",
    "skills_five": "skills",
    "languages": "languages",
    "preferences": "preferences",
    "target_role": "direction",
    "career_direction": "direction",
    "cv": "review",
}
ORDER = list(STEP)

_BASE_REQUIRED = ["full_name", "location", "career_stage", "skills", "cv"]
_STAGE_REQUIRED = {
    CareerStage.GRADUATE: ["education"],
    CareerStage.EXPERIENCED: ["experience", "headline"],
    CareerStage.CAREER_CHANGER: ["experience", "target_role"],
    CareerStage.RETURNER: ["experience"],
}
_RECOMMENDED = [
    "headline",
    "summary",
    "education",
    "skills_five",
    "languages",
    "preferences",
    "career_direction",
]


@dataclass(frozen=True)
class Facts:
    """The inputs, so the rules are testable without the database."""

    full_name: str = ""
    city: str = ""
    country: str = ""
    career_stage: str = ""
    headline: str = ""
    summary: str = ""
    target_role: str = ""
    career_direction: str = ""
    desired_roles: int = 0
    work_arrangements: int = 0
    experience: int = 0
    education: int = 0
    skills: int = 0
    languages: int = 0
    has_cv: bool = False


def _met(key: str, f: Facts) -> bool:
    return {
        "full_name": bool(f.full_name.strip()),
        "location": bool(f.city.strip() and f.country),
        "career_stage": bool(f.career_stage),
        "headline": bool(f.headline.strip()),
        "summary": bool(f.summary.strip()),
        "experience": f.experience >= 1,
        "education": f.education >= 1,
        "skills": f.skills >= 1,
        "skills_five": f.skills >= 5,
        "languages": f.languages >= 1,
        "preferences": f.desired_roles >= 1 and f.work_arrangements >= 1,
        "target_role": bool(f.target_role.strip()),
        "career_direction": bool(f.career_direction),
        "cv": f.has_cv,
    }[key]


def _sorted(keys) -> list[str]:
    return sorted(set(keys), key=ORDER.index)


def required_keys(stage: str) -> list[str]:
    return _sorted(_BASE_REQUIRED + _STAGE_REQUIRED.get(stage, []))


def recommended_keys(stage: str) -> list[str]:
    required = set(required_keys(stage))
    return _sorted(k for k in _RECOMMENDED if k not in required)


def evaluate(f: Facts) -> dict:
    required = [
        {"key": k, "met": _met(k, f), "step": STEP[k]} for k in required_keys(f.career_stage)
    ]
    recommended = [
        {"key": k, "met": _met(k, f), "step": STEP[k]} for k in recommended_keys(f.career_stage)
    ]
    req_met = sum(i["met"] for i in required)
    rec_met = sum(i["met"] for i in recommended)
    # Integer arithmetic: floor(70*a/b + 30*c/d) without float rounding.
    req_total, rec_total = len(required), len(recommended)
    numerator = REQUIRED_WEIGHT * req_met * rec_total + RECOMMENDED_WEIGHT * rec_met * req_total
    score = numerator // (req_total * rec_total)
    missing = [i["key"] for i in required if not i["met"]]
    return {
        "version": VERSION,
        "score": score,
        "required": required,
        "recommended": recommended,
        "missing_required": missing,
        "blocking": [k for k in missing if k not in NON_BLOCKING],
    }


def facts_for(profile) -> Facts:
    from django.apps import apps

    has_cv = False
    if apps.is_installed("apps.documents"):
        from apps.documents.selectors import has_usable_cv

        has_cv = has_usable_cv(profile)
    return Facts(
        full_name=profile.full_name,
        city=profile.city,
        country=profile.country,
        career_stage=profile.career_stage,
        headline=profile.headline,
        summary=profile.summary,
        target_role=profile.target_role,
        career_direction=profile.career_direction,
        desired_roles=len(profile.desired_roles),
        work_arrangements=len(profile.work_arrangements),
        experience=profile.experience.count(),
        education=profile.education.count(),
        skills=profile.skills.count(),
        languages=profile.languages.count(),
        has_cv=has_cv,
    )


def for_profile(profile) -> dict:
    return evaluate(facts_for(profile))
