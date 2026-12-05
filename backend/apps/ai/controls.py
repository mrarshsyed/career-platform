"""AI controls and usage for authorized admins (Package 6C, docs/package-6c/README.md).

Reads summarize the gateway's own state, budgets and ledger; nothing here calls a
provider. Writes run inside the caller's transaction, after the caller has rechecked
the admin's ``manage_ai`` grant under ``FOR UPDATE`` on the admin's user row
(DEC-6C-2). Lock order: admin user row, then the ``GatewayControl`` row or the
``Budget`` row. The gateway locks budget rows only (platform, then scope), so the
orders cannot cycle, and a limit change serializes with reservations (DEC-6C-7).

Responses and audit metadata hold task names, states, codes, counts and token
numbers only: no prompt, input, output, CV text or credential (DEC-6C-10).
"""

from __future__ import annotations

from datetime import UTC, date, datetime

from django.conf import settings
from django.db import IntegrityError, transaction
from django.db.models import Count, Q, Sum
from django.db.models.functions import Coalesce
from django.utils import timezone

from apps.audit.models import AuditEvent
from apps.audit.services import record

from . import registry
from .gateway import candidate_monthly_tokens, configuration_enabled, current_period, is_enabled
from .models import Budget, GatewayControl, GatewayRequest

State = GatewayRequest.State
MAX_LIMIT = 10**12
MAX_CHANGES = 20
SOURCE = "admin"
DISABLED_CODES = ("ai_disabled", "ai_task_disabled")
BUDGET_CODES = ("ai_budget_exceeded",)
CHANGE_EVENTS = (
    "ai.gateway_enabled",
    "ai.gateway_disabled",
    "ai.budget_set",
    "ai.candidate_limit_set",
)


# --- months -------------------------------------------------------------------------


def next_month(period: date) -> date:
    return date(period.year + period.month // 12, period.month % 12 + 1, 1)


def month_label(period: date) -> str:
    return f"{period:%Y-%m}"


def month_bounds(period: date) -> tuple[datetime, datetime]:
    start = datetime(period.year, period.month, 1, tzinfo=UTC)
    end_day = next_month(period)
    return start, datetime(end_day.year, end_day.month, 1, tzinfo=UTC)


def parse_month(value: str) -> date | None:
    """``YYYY-MM`` to the first day of that month, or None."""
    try:
        year, month = value.split("-")
        if len(year) != 4 or len(month) != 2:
            return None
        return date(int(year), int(month), 1)
    except ValueError:
        return None


# --- reads --------------------------------------------------------------------------


def _person(user) -> dict | None:
    return {"id": str(user.pk), "full_name": user.full_name} if user else None


def _when(value) -> str | None:
    return value.isoformat() if value else None


def gateway_state() -> dict:
    """The effective state and both switches, shown separately (DEC-6C-3). The
    provider is named; its model, address and key are never returned."""
    control = GatewayControl.objects.select_related("updated_by").filter(pk=1).first()
    configured = configuration_enabled()
    switch_on = bool(control and control.enabled)
    effective = is_enabled()
    if not configured:
        blocked_by = "configuration"
    elif not switch_on:
        blocked_by = "emergency_switch"
    else:
        blocked_by = None
    return {
        "effective_enabled": effective,
        "blocked_by": blocked_by,
        "configuration": {
            "enabled": configured,
            "gateway_enabled_setting": bool(settings.AI_GATEWAY_ENABLED),
            "provider": settings.AI_PROVIDER,
            "simulated": settings.AI_PROVIDER == "test",
        },
        "emergency_switch": {
            "enabled": switch_on,
            "reason": control.reason if control else "",
            "updated_at": _when(control.updated_at) if control else None,
            "updated_by": _person(control.updated_by) if control else None,
        },
    }


def _budget_body(budget: Budget | None, period: date) -> dict:
    if budget is None:
        return {
            "month": month_label(period),
            "set": False,
            "limit_tokens": None,
            "used_tokens": 0,
            "reserved_tokens": 0,
            "remaining_tokens": 0,
            "over_limit": False,
        }
    return {
        "month": month_label(period),
        "set": True,
        "limit_tokens": budget.limit_tokens,
        "used_tokens": budget.used_tokens,
        "reserved_tokens": budget.reserved_tokens,
        "remaining_tokens": max(budget.remaining, 0),
        "over_limit": budget.remaining < 0,
    }


def _platform_budget(period: date) -> Budget | None:
    return Budget.objects.filter(scope=Budget.Scope.PLATFORM, period_start=period).first()


def limits_state() -> dict:
    """The admin-changeable limits and how they apply (DEC-6C-4 to DEC-6C-6)."""
    current = current_period()
    following = next_month(current)
    control = GatewayControl.objects.filter(pk=1).only("candidate_monthly_tokens").first()
    admin_value = control.candidate_monthly_tokens if control else None
    return {
        "reset": {"period": "calendar_month_utc", "next_reset_at": _when(month_bounds(current)[1])},
        "platform_monthly": {
            "applies_to": "global",
            "shared_across_features": True,
            "months": [
                {**_budget_body(_platform_budget(current), current), "current": True},
                {**_budget_body(_platform_budget(following), following), "current": False},
            ],
        },
        "candidate_monthly": {
            "applies_to": "each_candidate",
            "shared_across_features": True,
            "effective_tokens": candidate_monthly_tokens(),
            "admin_tokens": admin_value,
            "environment_tokens": settings.AI_CANDIDATE_MONTHLY_TOKENS,
            "source": "admin" if admin_value is not None else "environment",
            "applies_from": "budgets_created_after_change",
        },
        "per_feature": [],
    }


def _counts() -> dict:
    rejected = Q(state=State.REJECTED)
    known = DISABLED_CODES + BUDGET_CODES
    return {
        "requests": Count("pk"),
        "succeeded": Count("pk", filter=Q(state=State.SUCCEEDED)),
        "refused_disabled": Count("pk", filter=rejected & Q(error_code__in=DISABLED_CODES)),
        "refused_budget": Count("pk", filter=rejected & Q(error_code__in=BUDGET_CODES)),
        "refused_other": Count("pk", filter=rejected & ~Q(error_code__in=known)),
        "failed_timeout": Count("pk", filter=Q(state=State.TIMEOUT)),
        "failed_provider": Count("pk", filter=Q(state=State.PROVIDER_ERROR)),
        "failed_invalid_output": Count("pk", filter=Q(state=State.INVALID_OUTPUT)),
        "in_progress": Count("pk", filter=Q(state=State.RESERVED)),
        "input_tokens": Coalesce(Sum("input_tokens"), 0),
        "output_tokens": Coalesce(Sum("output_tokens"), 0),
        "charged_tokens": Coalesce(Sum("charged_tokens"), 0),
        "reserved_tokens": Coalesce(Sum("reserved_tokens", filter=Q(state=State.RESERVED)), 0),
    }


def _shape(row: dict) -> dict:
    return {
        "requests": row["requests"],
        "succeeded": row["succeeded"],
        "refused": {
            "gateway_disabled": row["refused_disabled"],
            "budget_exhausted": row["refused_budget"],
            "other": row["refused_other"],
        },
        "failed": {
            "timeout": row["failed_timeout"],
            "provider_error": row["failed_provider"],
            "invalid_output": row["failed_invalid_output"],
        },
        "in_progress": row["in_progress"],
        "tokens": {
            "input": row["input_tokens"],
            "output": row["output_tokens"],
            "charged": row["charged_tokens"],
            "reserved": row["reserved_tokens"],
        },
    }


def usage(period: date) -> dict:
    """Ledger figures by feature (task) for one calendar month, plus the shared
    budgets (DEC-6C-9). No per-feature remaining: no per-feature budget exists."""
    start, end = month_bounds(period)
    ledger = GatewayRequest.objects.filter(created_at__gte=start, created_at__lt=end)
    by_task = {row["task"]: row for row in ledger.values("task").annotate(**_counts())}
    totals = ledger.aggregate(**_counts())
    features = []
    registered = {task.name: task for task in registry.all_tasks()}
    for name in sorted(set(registered) | set(by_task)):
        task = registered.get(name)
        row = by_task.get(name)
        features.append(
            {
                "task": name,
                "label": task.label if task and task.label else None,
                "registered": task is not None,
                "enabled_in_code": task.enabled if task else None,
                "max_output_tokens": task.max_output_tokens if task else None,
                "budget": "shared",
                **_shape(row or {key: 0 for key in _counts()}),
            }
        )
    candidates = Budget.objects.filter(scope=Budget.Scope.USER, period_start=period).aggregate(
        count=Count("pk"),
        used=Coalesce(Sum("used_tokens"), 0),
        reserved=Coalesce(Sum("reserved_tokens"), 0),
    )
    exhausted = sum(
        1
        for limit, used, reserved in Budget.objects.filter(
            scope=Budget.Scope.USER, period_start=period
        ).values_list("limit_tokens", "used_tokens", "reserved_tokens")
        if limit - used - reserved <= 0
    )
    return {
        "month": month_label(period),
        "features": features,
        "totals": _shape(totals),
        "budgets": {
            "platform": {
                **_budget_body(_platform_budget(period), period),
                "shared_across_features": True,
            },
            "candidates": {
                "shared_across_features": True,
                "count": candidates["count"],
                "used_tokens": candidates["used"],
                "reserved_tokens": candidates["reserved"],
                "exhausted": exhausted,
            },
        },
    }


def recent_changes() -> list[dict]:
    """The newest setting changes from the audit trail: switch, platform budget and
    candidate limit. Budgets of individual accounts are not listed."""
    events = (
        AuditEvent.objects.filter(event_type__in=CHANGE_EVENTS)
        .exclude(event_type="ai.budget_set", metadata__scope__in=["user", "organization"])
        .select_related("actor")
        .order_by("-created_at", "-pk")[:MAX_CHANGES]
    )
    return [
        {
            "event": event.event_type.removeprefix("ai."),
            "at": _when(event.created_at),
            "actor": _person(event.actor),
            "source": event.metadata.get("source"),
            "period": event.metadata.get("period"),
            "reason": event.metadata.get("reason"),
            "changes": event.metadata.get("changes", {}),
        }
        for event in events
    ]


def overview(period: date) -> dict:
    return {
        "gateway": gateway_state(),
        "limits": limits_state(),
        "usage": usage(period),
        "recent_changes": recent_changes(),
    }


# --- writes (inside the caller's transaction, after the grant recheck) -------------


def _locked_control() -> GatewayControl:
    control = GatewayControl.objects.select_for_update().filter(pk=1).first()
    if control is None:  # never expected: migration ai.0002 creates the row
        # A missing row counts as disabled, so a new row starts disabled.
        GatewayControl.objects.get_or_create(pk=1, defaults={"enabled": False})
        control = GatewayControl.objects.select_for_update().get(pk=1)
    return control


def set_switch(actor, *, enabled: bool, reason: str, source: str = SOURCE) -> bool:
    """Turn the emergency switch on or off. Never changes the configuration: with the
    configuration off, the gateway stays disabled (DEC-6C-3). Returns False for a
    no-op (same state and reason), which records nothing."""
    control = _locked_control()
    before = {"enabled": control.enabled, "reason": control.reason}
    if before == {"enabled": enabled, "reason": reason}:
        return False
    control.enabled = enabled
    control.reason = reason
    control.updated_at = timezone.now()
    control.updated_by = actor
    control.save(update_fields=["enabled", "reason", "updated_at", "updated_by"])
    changes = {
        key: [before[key], value]
        for key, value in (("enabled", enabled), ("reason", reason))
        if before[key] != value
    }
    record(
        "ai.gateway_enabled" if enabled else "ai.gateway_disabled",
        "success",
        actor=actor,
        metadata={"enabled": enabled, "reason": reason, "changes": changes, "source": source},
    )
    return True


def _locked_budget(lookup: dict, period: date, limit: int) -> tuple[Budget, int | None]:
    """The budget row under ``FOR UPDATE`` and its limit before this change (None when
    the row had to be created)."""
    budget = Budget.objects.select_for_update().filter(**lookup, period_start=period).first()
    if budget is not None:
        return budget, budget.limit_tokens
    try:
        with transaction.atomic():
            return Budget.objects.create(**lookup, period_start=period, limit_tokens=limit), None
    except IntegrityError:  # created concurrently: lock the winner's row
        budget = Budget.objects.select_for_update().get(**lookup, period_start=period)
        return budget, budget.limit_tokens


def set_budget_limit(
    actor, *, scope: str, period: date, limit: int, owner: dict | None = None, source=SOURCE
) -> bool:
    """Set one monthly budget's limit. Usage and reservations are untouched; a limit
    below usage refuses new calls only (DEC-6C-7, DEC-6C-8)."""
    lookup = {"scope": scope, "organization": None, "user": None, **(owner or {})}
    budget, before = _locked_budget(lookup, period, limit)
    if before == limit:
        return False
    if before is not None:
        budget.limit_tokens = limit
        budget.save(update_fields=["limit_tokens"])
    record(
        "ai.budget_set",
        "success",
        actor=actor,
        organization=lookup.get("organization"),
        target_user=lookup.get("user"),
        metadata={
            "scope": scope,
            "period": month_label(period),
            "limit": limit,
            "changes": {"limit_tokens": [before, limit]},
            "source": source,
        },
    )
    return True


def set_candidate_limit(actor, *, limit: int | None, source: str = SOURCE) -> bool:
    """Set (or, with None, clear) the admin value for new candidate budgets
    (DEC-6C-4, DEC-6C-5). Budgets that already exist keep their limit."""
    control = _locked_control()
    before = control.candidate_monthly_tokens
    if before == limit:
        return False
    control.candidate_monthly_tokens = limit
    control.save(update_fields=["candidate_monthly_tokens"])
    effective = limit if limit is not None else settings.AI_CANDIDATE_MONTHLY_TOKENS
    record(
        "ai.candidate_limit_set",
        "success",
        actor=actor,
        metadata={
            "limit": effective,
            "changes": {"candidate_monthly_tokens": [before, limit]},
            "source": source,
        },
    )
    return True
