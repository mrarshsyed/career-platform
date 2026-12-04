"""Private stored files and their scan state (docs/package-2b/PRIVATE_STORAGE.md)."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone


class StoredFile(models.Model):
    class Purpose(models.TextChoices):
        CANDIDATE_DOCUMENT = "candidate_document"
        ORGANIZATION_DOCUMENT = "organization_document"

    class State(models.TextChoices):
        QUARANTINED = "quarantined"
        SCANNING = "scanning"
        CLEAN = "clean"
        INFECTED = "infected"
        SCAN_FAILED = "scan_failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner_user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    organization = models.ForeignKey(
        "tenancy.Organization",
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    purpose = models.CharField(max_length=32, choices=Purpose.choices)
    original_name = models.CharField(max_length=200)
    content_type = models.CharField(max_length=100)
    size = models.PositiveBigIntegerField()
    sha256 = models.CharField(max_length=64)
    state = models.CharField(max_length=16, choices=State.choices, default=State.QUARANTINED)
    scan_attempts = models.PositiveSmallIntegerField(default=0)
    max_scan_attempts = models.PositiveSmallIntegerField(default=6)
    next_scan_at = models.DateTimeField(default=timezone.now)
    claim_token = models.UUIDField(null=True, blank=True)
    lease_expires_at = models.DateTimeField(null=True, blank=True)
    detection = models.CharField(max_length=200, blank=True)
    last_error = models.CharField(max_length=120, blank=True)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    created_at = models.DateTimeField(default=timezone.now)
    scanned_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(
                        owner_user__isnull=False,
                        organization__isnull=True,
                        purpose="candidate_document",
                    )
                    | Q(
                        owner_user__isnull=True,
                        organization__isnull=False,
                        purpose="organization_document",
                    )
                ),
                name="file_exactly_one_owner_matching_purpose",
            ),
            models.CheckConstraint(
                condition=Q(scan_attempts__lte=models.F("max_scan_attempts")),
                name="file_scan_attempts_within_limit",
            ),
        ]
        indexes = [
            models.Index(
                fields=["next_scan_at"],
                name="file_quarantined_due",
                condition=Q(state="quarantined"),
            ),
            models.Index(
                fields=["lease_expires_at"],
                name="file_scanning_lease",
                condition=Q(state="scanning"),
            ),
            models.Index(fields=["state", "created_at"], name="file_state_created"),
        ]

    def __str__(self) -> str:
        return f"file {self.pk} ({self.state})"

    @property
    def quarantine_key(self) -> str:
        return f"quarantine/{self.pk}"

    @property
    def clean_key(self) -> str:
        return f"clean/{self.pk}"
