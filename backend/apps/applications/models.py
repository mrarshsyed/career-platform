"""Candidate applications (docs/package-5b/README.md, *Applications*).

The submitted data is an immutable snapshot: a model guard here and a PostgreSQL
trigger (migration 0002) refuse any change to it after insert. Only the status may
move, from submitted to withdrawn."""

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


class Application(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "submitted"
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

    class Meta:
        constraints = [
            # One application per candidate per job, ever (DEC-5B-2). Enforced by the
            # database, so simultaneous submissions cannot both succeed.
            models.UniqueConstraint(
                fields=["job", "candidate"], name="applications_one_per_candidate_job"
            ),
            models.CheckConstraint(
                condition=(Q(status="submitted") & Q(withdrawn_at__isnull=True))
                | (Q(status="withdrawn") & Q(withdrawn_at__isnull=False)),
                name="applications_status_withdrawn_at",
            ),
        ]
        indexes = [models.Index(fields=["candidate", "submitted_at"])]

    def __str__(self) -> str:
        return f"application {self.pk}"

    def save(self, *args, **kwargs):
        if not self._state.adding:
            update_fields = kwargs.get("update_fields")
            if update_fields is None or set(update_fields) - {
                "status",
                "withdrawn_at",
                "updated_at",
            }:
                raise RuntimeError("An application's submitted data cannot change.")
        super().save(*args, **kwargs)
