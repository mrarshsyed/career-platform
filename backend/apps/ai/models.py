"""AI gateway state: the emergency switch, token budgets and the request ledger
(docs/package-2b/AI_GATEWAY.md). No prompt, input or output content is stored."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone


class GatewayControl(models.Model):
    """Singleton (pk=1). The emergency switch, read from the database on every call.
    A missing row counts as disabled."""

    id = models.PositiveSmallIntegerField(primary_key=True, default=1)
    enabled = models.BooleanField(default=True)
    reason = models.CharField(max_length=200, blank=True)
    updated_at = models.DateTimeField(default=timezone.now)
    # Package 6C: who last changed the switch through the admin screen (null for an
    # operator command), and the admin-set candidate monthly budget (null: use the
    # AI_CANDIDATE_MONTHLY_TOKENS environment value, DEC-6C-4).
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT, related_name="+"
    )
    candidate_monthly_tokens = models.PositiveBigIntegerField(null=True, blank=True)

    class Meta:
        constraints = [models.CheckConstraint(condition=Q(id=1), name="gateway_control_singleton")]

    def __str__(self) -> str:
        return "enabled" if self.enabled else "disabled"


class Budget(models.Model):
    class Scope(models.TextChoices):
        PLATFORM = "platform"
        ORGANIZATION = "organization"
        USER = "user"

    scope = models.CharField(max_length=16, choices=Scope.choices)
    organization = models.ForeignKey(
        "tenancy.Organization", null=True, blank=True, on_delete=models.CASCADE, related_name="+"
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.CASCADE, related_name="+"
    )
    period_start = models.DateField(help_text="First day of the calendar month (UTC).")
    limit_tokens = models.PositiveBigIntegerField()
    used_tokens = models.PositiveBigIntegerField(default=0)
    reserved_tokens = models.PositiveBigIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["scope", "organization", "user", "period_start"],
                name="budget_one_per_scope_and_month",
                nulls_distinct=False,
            ),
            models.CheckConstraint(
                condition=(
                    Q(scope="platform", organization__isnull=True, user__isnull=True)
                    | Q(scope="organization", organization__isnull=False, user__isnull=True)
                    | Q(scope="user", organization__isnull=True, user__isnull=False)
                ),
                name="budget_scope_matches_owner",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.scope} budget {self.period_start:%Y-%m}"

    @property
    def remaining(self) -> int:
        return self.limit_tokens - self.used_tokens - self.reserved_tokens


class GatewayRequest(models.Model):
    class State(models.TextChoices):
        REJECTED = "rejected"
        RESERVED = "reserved"
        SUCCEEDED = "succeeded"
        INVALID_OUTPUT = "invalid_output"
        TIMEOUT = "timeout"
        PROVIDER_ERROR = "provider_error"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    task = models.CharField(max_length=100)
    task_version = models.CharField(max_length=20, blank=True)
    prompt_version = models.CharField(max_length=20, blank=True)
    provider = models.CharField(max_length=20, blank=True)
    model = models.CharField(max_length=100, blank=True)
    actor = models.ForeignKey(
        settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.PROTECT, related_name="+"
    )
    organization = models.ForeignKey(
        "tenancy.Organization", null=True, blank=True, on_delete=models.PROTECT, related_name="+"
    )
    platform_budget = models.ForeignKey(
        Budget, null=True, blank=True, on_delete=models.PROTECT, related_name="+"
    )
    scope_budget = models.ForeignKey(
        Budget, null=True, blank=True, on_delete=models.PROTECT, related_name="+"
    )
    state = models.CharField(max_length=16, choices=State.choices)
    error_code = models.CharField(max_length=40, blank=True)
    reserved_tokens = models.PositiveIntegerField(default=0)
    input_tokens = models.PositiveIntegerField(null=True, blank=True)
    output_tokens = models.PositiveIntegerField(null=True, blank=True)
    charged_tokens = models.PositiveIntegerField(default=0)
    latency_ms = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(default=timezone.now)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        indexes = [
            models.Index(fields=["state", "created_at"], name="ai_request_state_created"),
            models.Index(fields=["task", "created_at"], name="ai_request_task_created"),
        ]

    def __str__(self) -> str:
        return f"{self.task} {self.state}"
