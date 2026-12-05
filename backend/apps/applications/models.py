"""Candidate applications (docs/package-5b/README.md, *Applications*) and the employer
pipeline (docs/package-5c/README.md).

The submitted data is an immutable snapshot: a model guard here and a PostgreSQL
trigger (migrations 0002 and 0003) refuse any change to it after insert. Only the
status fields may change, and only along the transitions in ``TRANSITIONS``; the
trigger enforces the same table."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q

IMMUTABLE_FIELDS = (
    "job_id",
    "candidate_id",
    "snapshot",
    "job_snapshot",
    "profile_revision",
    "submitted_at",
)


STATUS_FIELDS = frozenset(
    {"status", "withdrawn_at", "updated_at", "revision", "status_changed_at", "status_changed_by"}
)


class Application(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "submitted"
        IN_REVIEW = "in_review"
        SHORTLISTED = "shortlisted"
        REJECTED = "rejected"
        WITHDRAWN = "withdrawn"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job = models.ForeignKey("jobs.Job", on_delete=models.PROTECT, related_name="applications")
    candidate = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="applications"
    )
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.SUBMITTED)
    snapshot = models.JSONField()
    job_snapshot = models.JSONField()
    profile_revision = models.PositiveIntegerField()
    submitted_at = models.DateTimeField()
    withdrawn_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    # Package 5C: incremented by every status change, so a stale employer update is
    # refused (DEC-5C-4). ``status_changed_by`` is never returned to the candidate.
    revision = models.PositiveIntegerField(default=1)
    status_changed_at = models.DateTimeField()
    status_changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="+",
    )

    class Meta:
        constraints = [
            # One application per candidate per job, ever (DEC-5B-2). Enforced by the
            # database, so simultaneous submissions cannot both succeed.
            models.UniqueConstraint(
                fields=["job", "candidate"], name="applications_one_per_candidate_job"
            ),
            models.CheckConstraint(
                condition=Q(
                    status__in=["submitted", "in_review", "shortlisted", "rejected", "withdrawn"]
                ),
                name="applications_status_valid",
            ),
            models.CheckConstraint(
                condition=(~Q(status="withdrawn") & Q(withdrawn_at__isnull=True))
                | (Q(status="withdrawn") & Q(withdrawn_at__isnull=False)),
                name="applications_status_withdrawn_at_v2",
            ),
        ]
        indexes = [models.Index(fields=["candidate", "submitted_at"])]

    def __str__(self) -> str:
        return f"application {self.pk}"

    def save(self, *args, **kwargs):
        if not self._state.adding:
            update_fields = kwargs.get("update_fields")
            if update_fields is None or set(update_fields) - STATUS_FIELDS:
                raise RuntimeError("An application's submitted data cannot change.")
        super().save(*args, **kwargs)


ACTIVE = frozenset(
    {Application.Status.SUBMITTED, Application.Status.IN_REVIEW, Application.Status.SHORTLISTED}
)

# Employer moves (DEC-5C-2): strictly forward, no skipping, rejection from any active
# stage. The candidate may withdraw from any active stage. Rejected and withdrawn are
# terminal. Migration 0003's trigger enforces the union of both tables.
EMPLOYER_TRANSITIONS: dict[str, frozenset[str]] = {
    Application.Status.SUBMITTED: frozenset(
        {Application.Status.IN_REVIEW, Application.Status.REJECTED}
    ),
    Application.Status.IN_REVIEW: frozenset(
        {Application.Status.SHORTLISTED, Application.Status.REJECTED}
    ),
    Application.Status.SHORTLISTED: frozenset({Application.Status.REJECTED}),
}


class ApplicationNote(models.Model):
    """An internal employer note (DEC-5C-5). Append-only; never shown to the candidate
    and never copied into audit metadata."""

    BODY_MAX = 2000

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    application = models.ForeignKey(Application, on_delete=models.PROTECT, related_name="notes")
    author = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+")
    body = models.TextField(max_length=BODY_MAX)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        indexes = [models.Index(fields=["application", "created_at"])]

    def __str__(self) -> str:
        return f"note {self.pk}"
