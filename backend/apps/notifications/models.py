"""The durable transactional email outbox (docs/package-2b/EMAIL_OUTBOX.md)."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.utils import timezone


class EmailMessage(models.Model):
    """One transactional email. Holds no link, token or rendered body: the worker renders
    the message at send time and checks it against ``token_digest``."""

    class Kind(models.TextChoices):
        VERIFICATION = "verification"
        ACCOUNT_EXISTS = "account_exists"
        PASSWORD_RESET = "password_reset"  # noqa: S105 (a message kind, not a secret)
        INVITATION = "invitation"
        # Employer self-signup (LP-6, docs/launch/EMPLOYER_SIGNUP.md).
        EMPLOYER_ACTIVATION = "employer_activation"
        EMPLOYER_ACCOUNT_EXISTS = "employer_account_exists"

    class State(models.TextChoices):
        PENDING = "pending"
        SENDING = "sending"
        SENT = "sent"
        FAILED = "failed"
        SUPERSEDED = "superseded"
        EXPIRED = "expired"

    TERMINAL = (State.SENT, State.FAILED, State.SUPERSEDED, State.EXPIRED)

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    kind = models.CharField(max_length=32, choices=Kind.choices)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="+")
    recipient = models.EmailField(max_length=254)
    context = models.CharField(max_length=500, blank=True)
    token_digest = models.CharField(max_length=64, blank=True)
    token_timestamp = models.BigIntegerField(null=True, blank=True)
    state = models.CharField(max_length=16, choices=State.choices, default=State.PENDING)
    attempts = models.PositiveSmallIntegerField(default=0)
    max_attempts = models.PositiveSmallIntegerField(default=8)
    next_attempt_at = models.DateTimeField(default=timezone.now)
    claim_token = models.UUIDField(null=True, blank=True)
    lease_expires_at = models.DateTimeField(null=True, blank=True)
    last_error = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    sent_at = models.DateTimeField(null=True, blank=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(
                fields=["next_attempt_at"],
                name="email_pending_due",
                condition=models.Q(state="pending"),
            ),
            models.Index(
                fields=["lease_expires_at"],
                name="email_sending_lease",
                condition=models.Q(state="sending"),
            ),
            models.Index(fields=["state", "created_at"], name="email_state_created"),
        ]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(attempts__lte=models.F("max_attempts")),
                name="email_attempts_within_limit",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.kind} {self.pk} ({self.state})"
