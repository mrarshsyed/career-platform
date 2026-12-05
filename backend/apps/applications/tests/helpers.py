"""Synthetic profiles and published jobs for the Package 5B tests."""

from __future__ import annotations

from datetime import date, timedelta
from decimal import Decimal

from django.utils import timezone

from apps.candidates import services as profiles
from apps.candidates.models import Experience, Skill
from apps.jobs.models import Job


def publish_job(org, **fields) -> Job:
    values = {
        "title": "Synthetic Data Analyst",
        "description": "Synthetic job. " * 6,
        "employment_type": "full_time",
        "workplace_type": "hybrid",
        "location_city": "Dubai",
        "location_country": "AE",
        "salary_min": Decimal("10000"),
        "salary_max": Decimal("15000"),
        "salary_currency": "AED",
        "salary_period": "monthly",
        "internal_reference": "REQ-PRIVATE-5B",
        "status": "published",
        "published_at": timezone.now(),
        "expires_at": timezone.now() + timedelta(days=30),
    }
    values.update(fields)
    return Job.objects.create(organization=org, **values)


def fill_profile(user, **fields):
    profile = profiles.get_profile(user)
    values = {
        "full_name": "Casey Candidate",
        "headline": "Data analyst",
        "city": "Dubai",
        "country": "AE",
        "phone": "+971 50 000 0000",
        "summary": "Synthetic summary.",
        "employment_types": ["full_time"],
        "work_arrangements": ["hybrid", "remote"],
        "preferred_locations": ["Dubai"],
        "salary_min": Decimal("12000"),
        "salary_currency": "AED",
        "salary_period": "monthly",
        "desired_roles": ["Synthetic Data Analyst"],
        "job_search_status": "actively_looking",
        "willing_to_relocate": True,
        "career_direction": "grow_current",
        "target_role": "Lead Analyst",
    }
    values.update(fields)
    for name, value in values.items():
        setattr(profile, name, value)
    profile.save()
    Experience.objects.create(
        profile=profile,
        title="Analyst",
        company="Example Ltd",
        start_month=date(2020, 1, 1),
        is_current=True,
        description="Synthetic experience.",
    )
    Skill.objects.create(profile=profile, name="SQL", proficiency="advanced")
    return profile
