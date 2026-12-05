"""Uploaded CVs, their extraction jobs and drafts (docs/package-3/DATA_MODEL.md).

The original upload is immutable: extraction reads its clean bytes and writes only
to the job and the draft. Nothing reaches the profile until the candidate confirms
the draft."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import F, Q


class CandidateDocument(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="cv_documents"
    )
    stored_file = models.OneToOneField(
        "files.StoredFile", on_delete=models.PROTECT, related_name="cv_document"
    )
    original_name = models.CharField(max_length=200)
    content_type = models.CharField(max_length=100)
    sha256 = models.CharField(max_length=64)
    size = models.PositiveBigIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(fields=["owner", "sha256"], name="documents_cv_owner_sha256"),
        ]

    def __str__(self) -> str:
        return f"cv document {self.pk}"


class ExtractionJob(models.Model):
    class State(models.TextChoices):
        WAITING_FOR_SCAN = "waiting_for_scan"
        PENDING = "pending"
        RUNNING = "running"
        SUCCEEDED = "succeeded"
        FAILED = "failed"
        UNAVAILABLE = "unavailable"
        BLOCKED = "blocked"

    document = models.OneToOneField(
        CandidateDocument, on_delete=models.CASCADE, related_name="extraction"
    )
    state = models.CharField(max_length=20, choices=State.choices, default=State.WAITING_FOR_SCAN)
    attempts = models.PositiveSmallIntegerField(default=0)
    max_attempts = models.PositiveSmallIntegerField(default=3)
    next_attempt_at = models.DateTimeField(null=True, blank=True)
    claim_token = models.UUIDField(null=True, blank=True)
    lease_expires_at = models.DateTimeField(null=True, blank=True)
    error_code = models.CharField(max_length=40, blank=True)
    gateway_request = models.ForeignKey(
        "ai.GatewayRequest", null=True, blank=True, on_delete=models.SET_NULL, related_name="+"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(attempts__lte=F("max_attempts")),
                name="documents_extraction_attempts_within_limit",
            ),
        ]
        indexes = [
            models.Index(
                fields=["created_at"],
                name="documents_job_waiting",
                condition=Q(state="waiting_for_scan"),
            ),
            models.Index(
                fields=["next_attempt_at"],
                name="documents_job_pending",
                condition=Q(state="pending"),
            ),
            models.Index(
                fields=["lease_expires_at"],
                name="documents_job_running",
                condition=Q(state="running"),
            ),
        ]

    def __str__(self) -> str:
        return f"extraction {self.pk} ({self.state})"


class ExtractionDraft(models.Model):
    class State(models.TextChoices):
        PENDING_REVIEW = "pending_review"
        CONFIRMED = "confirmed"
        REJECTED = "rejected"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job = models.OneToOneField(ExtractionJob, on_delete=models.CASCADE, related_name="draft")
    profile = models.ForeignKey(
        "candidates.CandidateProfile", on_delete=models.CASCADE, related_name="drafts"
    )
    state = models.CharField(max_length=20, choices=State.choices, default=State.PENDING_REVIEW)
    data = models.JSONField()
    provider = models.CharField(max_length=20)
    model = models.CharField(max_length=100, blank=True)
    prompt_version = models.CharField(max_length=20)
    decision = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    decided_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f"draft {self.pk} ({self.state})"
