"""Request validation for the profile API. Unknown fields are rejected; the same
rules apply to manual entry and to confirmed CV extraction (Checkpoint 2)."""

from __future__ import annotations

import re
from datetime import date

from rest_framework import serializers

from apps.identity.serializers import StrictSerializer

from . import codes
from .models import CandidateProfile, CareerStage, Language, Skill

MIN_YEAR, MAX_YEAR = 1940, 2100
_MONTH = re.compile(r"^(\d{4})-(\d{2})$")
_PHONE = re.compile(r"^[0-9+() \-]*$")


class MonthField(serializers.Field):
    """``YYYY-MM`` on the wire, the first day of the month in the database."""

    default_error_messages = {"invalid": "Use the format YYYY-MM."}

    def to_internal_value(self, data):
        match = _MONTH.match(data) if isinstance(data, str) else None
        if not match:
            self.fail("invalid")
        year, month = int(match.group(1)), int(match.group(2))
        if not (MIN_YEAR <= year <= MAX_YEAR and 1 <= month <= 12):
            self.fail("invalid")
        return date(year, month, 1)

    def to_representation(self, value):
        return value.strftime("%Y-%m") if value else None


def month(value) -> str | None:
    return value.strftime("%Y-%m") if value else None


class Text(serializers.CharField):
    """Trimmed text; blank allowed unless ``required_text``."""

    def __init__(self, max_length, *, required_text=False, **kwargs):
        kwargs.setdefault("required", required_text)
        super().__init__(max_length=max_length, allow_blank=not required_text, **kwargs)


class CodeField(serializers.CharField):
    def __init__(self, lookup, **kwargs):
        self.lookup = lookup
        super().__init__(max_length=3, allow_blank=True, required=False, **kwargs)

    def to_internal_value(self, data):
        value = super().to_internal_value(data).strip().upper()
        if value and value not in self.lookup():
            raise serializers.ValidationError("Unknown code.")
        return value


def text_list(max_items: int, max_length: int = 100):
    return serializers.ListField(
        child=serializers.CharField(max_length=max_length, allow_blank=False),
        max_length=max_items,
        required=False,
    )


def choice_set(choices):
    return serializers.ListField(
        child=serializers.ChoiceField(choices=choices), max_length=len(choices), required=False
    )


def dedupe(values: list[str]) -> list[str]:
    seen, out = set(), []
    for value in values:
        key = value.casefold()
        if key not in seen:
            seen.add(key)
            out.append(value)
    return out


class ProfilePatchSerializer(StrictSerializer):
    revision = serializers.IntegerField(min_value=1)
    full_name = Text(150)
    headline = Text(160)
    city = Text(100)
    country = CodeField(codes.countries)
    phone = Text(32)
    career_stage = serializers.ChoiceField(
        choices=CareerStage.choices, allow_blank=True, required=False
    )
    summary = Text(2000)
    job_search_status = serializers.ChoiceField(
        choices=CandidateProfile.JobSearchStatus.choices, allow_blank=True, required=False
    )
    desired_roles = text_list(10)
    preferred_locations = text_list(10)
    work_arrangements = choice_set(CandidateProfile.WorkArrangement.choices)
    employment_types = choice_set(CandidateProfile.EmploymentType.choices)
    salary_min = serializers.DecimalField(
        max_digits=12, decimal_places=2, min_value=0, allow_null=True, required=False
    )
    salary_currency = CodeField(codes.currencies)
    salary_period = serializers.ChoiceField(
        choices=CandidateProfile.SalaryPeriod.choices, allow_blank=True, required=False
    )
    notice_period = serializers.ChoiceField(
        choices=CandidateProfile.NoticePeriod.choices, allow_blank=True, required=False
    )
    willing_to_relocate = serializers.BooleanField(allow_null=True, required=False)
    career_direction = serializers.ChoiceField(
        choices=CandidateProfile.CareerDirection.choices, allow_blank=True, required=False
    )
    target_role = Text(100)

    def validate_phone(self, value):
        if value and (not _PHONE.match(value) or not re.search(r"\d", value)):
            raise serializers.ValidationError("Use digits, spaces and + ( ) - only.")
        return value

    def validate(self, attrs):
        for name in ("desired_roles", "preferred_locations"):
            if name in attrs:
                attrs[name] = dedupe([v.strip() for v in attrs[name] if v.strip()])
        for name in ("work_arrangements", "employment_types"):
            if name in attrs:
                attrs[name] = list(dict.fromkeys(attrs[name]))
        return attrs


PROFILE_FIELDS = [name for name in ProfilePatchSerializer._declared_fields if name != "revision"]


def check_salary(values: dict) -> dict:
    """Cross-field rule on the merged profile values."""
    errors = {}
    if values.get("salary_min") is not None:
        for name in ("salary_currency", "salary_period"):
            if not values.get(name):
                errors[name] = ["Required when a minimum salary is set."]
    return errors


# Sections -------------------------------------------------------------------------


class ExperienceSerializer(StrictSerializer):
    title = Text(120, required_text=True)
    company = Text(120, required_text=True)
    location = Text(100)
    start_month = MonthField()
    end_month = MonthField(allow_null=True, required=False)
    is_current = serializers.BooleanField(required=False)
    description = Text(4000)
    position = serializers.IntegerField(min_value=0, max_value=1000, required=False)

    @staticmethod
    def check(values: dict) -> dict:
        errors = {}
        if values.get("is_current") and values.get("end_month"):
            errors["end_month"] = ["A current role has no end month."]
        elif values.get("end_month") and values["end_month"] < values["start_month"]:
            errors["end_month"] = ["The end month is before the start month."]
        return errors


class EducationSerializer(StrictSerializer):
    institution = Text(150, required_text=True)
    qualification = Text(120)
    field_of_study = Text(120)
    start_month = MonthField(allow_null=True, required=False)
    end_month = MonthField(allow_null=True, required=False)
    description = Text(2000)
    position = serializers.IntegerField(min_value=0, max_value=1000, required=False)

    @staticmethod
    def check(values: dict) -> dict:
        start, end = values.get("start_month"), values.get("end_month")
        if start and end and end < start:
            return {"end_month": ["The end month is before the start month."]}
        return {}


class SkillSerializer(StrictSerializer):
    name = Text(80, required_text=True)
    proficiency = serializers.ChoiceField(
        choices=Skill.Proficiency.choices, allow_blank=True, required=False
    )

    @staticmethod
    def check(values: dict) -> dict:
        return {}


class LanguageSerializer(StrictSerializer):
    name = Text(60, required_text=True)
    proficiency = serializers.ChoiceField(
        choices=Language.Proficiency.choices, allow_blank=True, required=False
    )

    @staticmethod
    def check(values: dict) -> dict:
        return {}


class CertificationSerializer(StrictSerializer):
    name = Text(150, required_text=True)
    issuer = Text(150)
    issued_month = MonthField(allow_null=True, required=False)
    expires_month = MonthField(allow_null=True, required=False)

    @staticmethod
    def check(values: dict) -> dict:
        issued, expires = values.get("issued_month"), values.get("expires_month")
        if issued and expires and expires < issued:
            return {"expires_month": ["The expiry month is before the issue month."]}
        return {}


class OnboardingSerializer(StrictSerializer):
    path = serializers.ChoiceField(choices=["cv", "manual"], required=False)
    current_step = serializers.CharField(max_length=32)
    completed_step = serializers.CharField(max_length=32, required=False)
