"""Synthetic organizations, members and jobs for the Package 5A tests."""

from __future__ import annotations

from datetime import timedelta

from django.utils import timezone

from apps.tenancy.models import Organization
from apps.tenancy.testing import add_member, make_org, make_user, mfa_client, signed_in

DESCRIPTION = "Synthetic test job. " * 5  # more than the 50-character minimum


def verified_org(slug: str, admin=None) -> Organization:
    org = make_org(slug)
    admin = admin or make_user(f"verifier-{slug}@example.test", platform_admin=True)
    org.verification_status = Organization.Verification.VERIFIED
    org.verified_at = timezone.now()
    org.verified_by = admin
    org.save()
    return org


def member_client(org, role: str):
    user = make_user(f"{role}-{org.slug}@example.test")
    add_member(user, org, role)
    return mfa_client(user)


def candidate_client(email="candidate@example.test"):
    return signed_in(make_user(email, candidate=True))


def complete_fields(**overrides) -> dict:
    fields = {
        "title": "Synthetic Data Analyst",
        "description": DESCRIPTION,
        "employment_type": "full_time",
        "workplace_type": "hybrid",
        "location_city": "Dubai",
        "location_country": "AE",
        "internal_reference": "REQ-PRIVATE-001",
        "salary_min": "10000.00",
        "salary_max": "15000.00",
        "salary_currency": "AED",
        "salary_period": "monthly",
        "expires_at": (timezone.now() + timedelta(days=30)).isoformat(),
    }
    fields.update(overrides)
    return fields
