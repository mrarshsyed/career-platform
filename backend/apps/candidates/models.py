"""The candidate profile (the Digital Twin) and onboarding progress.

docs/package-3/DATA_MODEL.md. Every row belongs to exactly one candidate and is
reachable only through that candidate's session (docs/package-3/PERMISSIONS.md).
Career dates have month precision: they are stored as the first day of the month.
"""

from __future__ import annotations

import uuid

from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.db.models import F, Q
from django.db.models.functions import Lower


class CareerStage(models.TextChoices):
    GRADUATE = "graduate", "Graduate"
    EXPERIENCED = "experienced", "Experienced professional"
    CAREER_CHANGER = "career_changer", "Career changer"
    RETURNER = "returner", "Returner"


class CandidateProfile(models.Model):
    class JobSearchStatus(models.TextChoices):
        ACTIVELY_LOOKING = "actively_looking", "Actively looking"
        OPEN = "open_to_opportunities", "Open to opportunities"
        NOT_LOOKING = "not_looking", "Not looking"

    class WorkArrangement(models.TextChoices):
        ONSITE = "onsite", "On-site"
        HYBRID = "hybrid", "Hybrid"
        REMOTE = "remote", "Remote"

    class EmploymentType(models.TextChoices):
        FULL_TIME = "full_time", "Full time"
        PART_TIME = "part_time", "Part time"
        CONTRACT = "contract", "Contract"
        INTERNSHIP = "internship", "Internship"

    class SalaryPeriod(models.TextChoices):
        ANNUAL = "annual", "Annual"
        MONTHLY = "monthly", "Monthly"

    class NoticePeriod(models.TextChoices):
        IMMEDIATE = "immediate", "Immediate"
        ONE_WEEK = "one_week", "One week"
        TWO_WEEKS = "two_weeks", "Two weeks"
        ONE_MONTH = "one_month", "One month"
        TWO_MONTHS = "two_months", "Two months"
        THREE_MONTHS_OR_MORE = "three_months_or_more", "Three months or more"

    class CareerDirection(models.TextChoices):
        GROW_CURRENT = "grow_current", "Grow in my current field"
        MOVE_SENIOR = "move_senior", "Move into a more senior role"
        CHANGE_DIRECTION = "change_direction", "Change direction"
        LEADERSHIP = "leadership", "Move into leadership"
        UNSURE = "unsure", "Not sure yet"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        "identity.User", on_delete=models.CASCADE, related_name="candidate_profile"
    )
    full_name = models.CharField(max_length=150, blank=True)
    headline = models.CharField(max_length=160, blank=True)
    city = models.CharField(max_length=100, blank=True)
    country = models.CharField(max_length=2, blank=True)
    phone = models.CharField(max_length=32, blank=True)
    career_stage = models.CharField(max_length=20, choices=CareerStage.choices, blank=True)
    summary = models.TextField(max_length=2000, blank=True)
    job_search_status = models.CharField(max_length=32, choices=JobSearchStatus.choices, blank=True)
    desired_roles = ArrayField(models.CharField(max_length=100), default=list, blank=True)
    preferred_locations = ArrayField(models.CharField(max_length=100), default=list, blank=True)
    work_arrangements = ArrayField(
        models.CharField(max_length=16, choices=WorkArrangement.choices), default=list, blank=True
    )
    employment_types = ArrayField(
        models.CharField(max_length=16, choices=EmploymentType.choices), default=list, blank=True
    )
    salary_min = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    salary_currency = models.CharField(max_length=3, blank=True)
    salary_period = models.CharField(max_length=10, choices=SalaryPeriod.choices, blank=True)
    notice_period = models.CharField(max_length=24, choices=NoticePeriod.choices, blank=True)
    willing_to_relocate = models.BooleanField(null=True, blank=True)
    career_direction = models.CharField(max_length=24, choices=CareerDirection.choices, blank=True)
    target_role = models.CharField(max_length=100, blank=True)
    revision = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(salary_min__isnull=True)
                | (~Q(salary_currency="") & ~Q(salary_period="") & Q(salary_min__gte=0)),
                name="candidates_profile_salary_complete",
            ),
        ]

    def __str__(self) -> str:
        return f"profile {self.pk}"


class Source(models.TextChoices):
    MANUAL = "manual", "Entered by the candidate"
    CV = "cv", "Extracted from a CV and confirmed by the candidate"


class SectionEntry(models.Model):
    """Provenance shared by every section row (D-036)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    source = models.CharField(max_length=10, choices=Source.choices, default=Source.MANUAL)
    # For ``cv`` entries: the uploaded CV they were confirmed from.
    source_document = models.ForeignKey(
        "documents.CandidateDocument",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        abstract = True


class Experience(SectionEntry):
    profile = models.ForeignKey(
        CandidateProfile, on_delete=models.CASCADE, related_name="experience"
    )
    title = models.CharField(max_length=120)
    company = models.CharField(max_length=120)
    location = models.CharField(max_length=100, blank=True)
    start_month = models.DateField()
    end_month = models.DateField(null=True, blank=True)
    is_current = models.BooleanField(default=False)
    description = models.TextField(max_length=4000, blank=True)
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(is_current=False) | Q(end_month__isnull=True),
                name="candidates_experience_current_no_end",
            ),
            models.CheckConstraint(
                condition=Q(end_month__isnull=True) | Q(end_month__gte=F("start_month")),
                name="candidates_experience_end_after_start",
            ),
        ]

    def __str__(self) -> str:
        return f"experience {self.pk}"


class Education(SectionEntry):
    profile = models.ForeignKey(
        CandidateProfile, on_delete=models.CASCADE, related_name="education"
    )
    institution = models.CharField(max_length=150)
    qualification = models.CharField(max_length=120, blank=True)
    field_of_study = models.CharField(max_length=120, blank=True)
    start_month = models.DateField(null=True, blank=True)
    end_month = models.DateField(null=True, blank=True)
    description = models.TextField(max_length=2000, blank=True)
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["position", "created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(start_month__isnull=True)
                | Q(end_month__isnull=True)
                | Q(end_month__gte=F("start_month")),
                name="candidates_education_end_after_start",
            ),
        ]

    def __str__(self) -> str:
        return f"education {self.pk}"


class Skill(SectionEntry):
    class Proficiency(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"
        EXPERT = "expert", "Expert"

    profile = models.ForeignKey(CandidateProfile, on_delete=models.CASCADE, related_name="skills")
    name = models.CharField(max_length=80)
    proficiency = models.CharField(max_length=16, choices=Proficiency.choices, blank=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                "profile", Lower("name"), name="candidates_skill_name_ci_unique"
            ),
        ]

    def __str__(self) -> str:
        return f"skill {self.pk}"


class Language(SectionEntry):
    class Proficiency(models.TextChoices):
        ELEMENTARY = "elementary", "Elementary"
        LIMITED_WORKING = "limited_working", "Limited working"
        PROFESSIONAL_WORKING = "professional_working", "Professional working"
        FULL_PROFESSIONAL = "full_professional", "Full professional"
        NATIVE = "native", "Native or bilingual"

    profile = models.ForeignKey(
        CandidateProfile, on_delete=models.CASCADE, related_name="languages"
    )
    name = models.CharField(max_length=60)
    proficiency = models.CharField(max_length=24, choices=Proficiency.choices, blank=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.UniqueConstraint(
                "profile", Lower("name"), name="candidates_language_name_ci_unique"
            ),
        ]

    def __str__(self) -> str:
        return f"language {self.pk}"


class Certification(SectionEntry):
    profile = models.ForeignKey(
        CandidateProfile, on_delete=models.CASCADE, related_name="certifications"
    )
    name = models.CharField(max_length=150)
    issuer = models.CharField(max_length=150, blank=True)
    issued_month = models.DateField(null=True, blank=True)
    expires_month = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["created_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(issued_month__isnull=True)
                | Q(expires_month__isnull=True)
                | Q(expires_month__gte=F("issued_month")),
                name="candidates_certification_expiry_after_issue",
            ),
        ]

    def __str__(self) -> str:
        return f"certification {self.pk}"


class OnboardingProgress(models.Model):
    class State(models.TextChoices):
        NOT_STARTED = "not_started", "Not started"
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"

    class Path(models.TextChoices):
        CV = "cv", "Upload a CV"
        MANUAL = "manual", "Enter details manually"

    profile = models.OneToOneField(
        CandidateProfile, on_delete=models.CASCADE, related_name="onboarding"
    )
    state = models.CharField(max_length=16, choices=State.choices, default=State.NOT_STARTED)
    path = models.CharField(max_length=10, choices=Path.choices, blank=True)
    current_step = models.CharField(max_length=32, default="choose_path")
    completed_steps = ArrayField(models.CharField(max_length=32), default=list, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self) -> str:
        return f"onboarding {self.pk}"
