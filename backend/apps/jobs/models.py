"""Employer jobs (docs/package-5a/README.md). Lifecycle: draft → published → closed;
"expired" is derived from ``expires_at`` at read time and never stored."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q
from django.utils import timezone

from apps.candidates.models import CandidateProfile
from apps.tenancy.models import Organization


class JobQuerySet(models.QuerySet):
    def visible(self, now=None):
        """The single definition of a job candidates may see (list and detail alike)."""
        now = now or timezone.now()
        return self.filter(
            status=Job.Status.PUBLISHED,
            expires_at__gt=now,
            organization__status=Organization.Status.ACTIVE,
            organization__verification_status=Organization.Verification.VERIFIED,
        )


def _user_fk():
    return models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )


class Job(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft"
        PUBLISHED = "published"
        CLOSED = "closed"

    EmploymentType = CandidateProfile.EmploymentType
    WorkplaceType = CandidateProfile.WorkArrangement
    SalaryPeriod = CandidateProfile.SalaryPeriod

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(Organization, on_delete=models.PROTECT, related_name="jobs")
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)

    title = models.CharField(max_length=150)
    description = models.TextField(max_length=10000, blank=True)
    employment_type = models.CharField(max_length=16, choices=EmploymentType.choices, blank=True)
    workplace_type = models.CharField(max_length=16, choices=WorkplaceType.choices, blank=True)
    location_city = models.CharField(max_length=100, blank=True)
    location_country = models.CharField(max_length=2, blank=True)
    salary_min = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    salary_max = models.DecimalField(max_digits=12, decimal_places=2, null=True, blank=True)
    salary_currency = models.CharField(max_length=3, blank=True)
    salary_period = models.CharField(max_length=10, choices=SalaryPeriod.choices, blank=True)
    # Employer-only (never in candidate responses).
    internal_reference = models.CharField(max_length=64, blank=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    revision = models.PositiveIntegerField(default=1)
    created_by = _user_fk()
    updated_by = _user_fk()
    published_by = _user_fk()
    closed_by = _user_fk()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    published_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)

    objects = JobQuerySet.as_manager()

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=["draft", "published", "closed"]),
                name="jobs_job_status_valid",
            ),
            models.CheckConstraint(
                condition=~Q(status="published")
                | (Q(published_at__isnull=False) & Q(expires_at__isnull=False)),
                name="jobs_job_published_has_dates",
            ),
            models.CheckConstraint(
                condition=~Q(status="closed") | Q(closed_at__isnull=False),
                name="jobs_job_closed_has_date",
            ),
            models.CheckConstraint(
                condition=(
                    Q(salary_min__isnull=True)
                    & Q(salary_max__isnull=True)
                    & Q(salary_currency="")
                    & Q(salary_period="")
                )
                | (
                    Q(salary_min__gte=0)
                    & ~Q(salary_currency="")
                    & ~Q(salary_period="")
                    & (Q(salary_max__isnull=True) | Q(salary_max__gte=F("salary_min")))
                ),
                name="jobs_job_salary_complete",
            ),
        ]
        indexes = [
            models.Index(fields=["status", "expires_at"]),
            models.Index(fields=["organization", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"job {self.pk}"

    def effective_status(self, now=None) -> str:
        now = now or timezone.now()
        if self.status == self.Status.PUBLISHED and self.expires_at and self.expires_at <= now:
            return "expired"
        return self.status
