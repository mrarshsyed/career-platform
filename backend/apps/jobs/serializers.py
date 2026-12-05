"""Request validation and response bodies for jobs (docs/package-5a/API_V1.md)."""

from __future__ import annotations

from rest_framework import serializers

from apps.candidates import codes
from apps.candidates.serializers import CodeField, Text
from apps.identity.serializers import StrictSerializer

from .models import Job

TEXT_FIELDS = (
    "title",
    "description",
    "employment_type",
    "workplace_type",
    "location_city",
    "location_country",
    "salary_currency",
    "salary_period",
    "internal_reference",
)
NULLABLE_FIELDS = ("salary_min", "salary_max", "expires_at")
JOB_FIELDS = TEXT_FIELDS + NULLABLE_FIELDS


def _choice(choices):
    return serializers.ChoiceField(
        choices=choices, allow_blank=True, allow_null=True, required=False
    )


def _money():
    return serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=0, allow_null=True, required=False
    )


class JobFieldsSerializer(StrictSerializer):
    title = Text(150)
    description = Text(10000)
    employment_type = _choice(Job.EmploymentType.choices)
    workplace_type = _choice(Job.WorkplaceType.choices)
    location_city = Text(100)
    location_country = CodeField(codes.countries)
    salary_min = _money()
    salary_max = _money()
    salary_currency = CodeField(codes.currencies)
    salary_period = _choice(Job.SalaryPeriod.choices)
    internal_reference = Text(64)
    expires_at = serializers.DateTimeField(allow_null=True, required=False)

    def validate(self, attrs):
        for name in TEXT_FIELDS:
            if name in attrs and attrs[name] is None:
                attrs[name] = ""
            elif name in attrs:
                attrs[name] = attrs[name].strip()
        return attrs


class JobCreateSerializer(JobFieldsSerializer):
    def validate(self, attrs):
        attrs = super().validate(attrs)
        if len(attrs.get("title", "")) < 3:
            raise serializers.ValidationError(
                {"title": ["Enter a title of at least 3 characters."]}
            )
        return attrs


class JobPatchSerializer(JobFieldsSerializer):
    revision = serializers.IntegerField(min_value=1)


class RevisionSerializer(StrictSerializer):
    revision = serializers.IntegerField(min_value=1)


# Responses ---------------------------------------------------------------------------


def _iso(value):
    return value.isoformat() if value else None


def _money_out(value):
    return str(value) if value is not None else None


def _user_ref(user):
    return {"id": str(user.id), "full_name": user.full_name} if user else None


def employer_body(job: Job, *, missing: list[str], visible: bool, held_at=None) -> dict:
    return {
        "id": str(job.id),
        "status": job.status,
        "effective_status": job.effective_status(),
        "visible": visible,
        # Package 6D (DEC-6D-8): the employer sees that a hold applies and since when;
        # never the reason or who placed it.
        "moderation_hold": {"held": True, "held_at": _iso(held_at)} if held_at else None,
        "revision": job.revision,
        "title": job.title,
        "description": job.description,
        "employment_type": job.employment_type,
        "workplace_type": job.workplace_type,
        "location_city": job.location_city,
        "location_country": job.location_country,
        "salary_min": _money_out(job.salary_min),
        "salary_max": _money_out(job.salary_max),
        "salary_currency": job.salary_currency,
        "salary_period": job.salary_period,
        "internal_reference": job.internal_reference,
        "expires_at": _iso(job.expires_at),
        "created_at": _iso(job.created_at),
        "updated_at": _iso(job.updated_at),
        "published_at": _iso(job.published_at),
        "closed_at": _iso(job.closed_at),
        "created_by": _user_ref(job.created_by),
        "updated_by": _user_ref(job.updated_by),
        "published_by": _user_ref(job.published_by),
        "closed_by": _user_ref(job.closed_by),
        "missing_for_publish": missing,
    }


def public_body(job: Job) -> dict:
    """The only representation candidates receive. Allow-listed field by field."""
    salary = None
    if job.salary_min is not None:
        salary = {
            "min": _money_out(job.salary_min),
            "max": _money_out(job.salary_max),
            "currency": job.salary_currency,
            "period": job.salary_period,
        }
    return {
        "id": str(job.id),
        "title": job.title,
        "description": job.description,
        "employment_type": job.employment_type,
        "workplace_type": job.workplace_type,
        "location": {"city": job.location_city, "country": job.location_country},
        "salary": salary,
        "organization": {"name": job.organization.name},
        "published_at": _iso(job.published_at),
        "expires_at": _iso(job.expires_at),
    }
