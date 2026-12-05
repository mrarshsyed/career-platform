"""The AI gateway (docs/package-2b/AI_GATEWAY.md).

Order of checks on every call: task, gateway switches, inputs, budget reservation;
only then the provider. Anything refused before the provider is recorded in the
ledger as ``rejected`` and never reaches it. Outputs are parsed and validated by the
task's strict serializer; invalid output is rejected and never returned.
"""

from __future__ import annotations

import json
import logging
import math
import time
from dataclasses import dataclass
from datetime import date, timedelta

from django.conf import settings
from django.db import connection, transaction
from django.db.models import F
from django.utils import timezone

from . import registry
from .models import Budget, GatewayControl, GatewayRequest
from .providers import (
    ProviderError,
    ProviderRequest,
    ProviderTimeout,
    ProviderUnavailable,
    get_provider,
)

logger = logging.getLogger("apps.ai")
State = GatewayRequest.State


class GatewayError(Exception):
    code = "ai_error"

    def __init__(self, request_id=None):
        super().__init__(self.code)
        self.request_id = request_id


class UnknownTask(GatewayError):
    code = "ai_unknown_task"


class TaskDisabled(GatewayError):
    code = "ai_task_disabled"


class GatewayDisabled(GatewayError):
    code = "ai_disabled"


class InvalidInput(GatewayError):
    code = "ai_invalid_input"


class BudgetExceeded(GatewayError):
    code = "ai_budget_exceeded"


class GatewayTimeout(GatewayError):
    code = "ai_timeout"


class GatewayProviderUnavailable(GatewayError):
    code = "ai_provider_unavailable"


class InvalidOutput(GatewayError):
    code = "ai_invalid_output"


@dataclass(frozen=True)
class Result:
    output: dict
    request_id: str


def current_period() -> date:
    return timezone.now().date().replace(day=1)


def configuration_enabled() -> bool:
    """The environment's switch: ``AI_GATEWAY_ENABLED`` and a provider other than
    ``disabled``. Nothing in the database can turn this on (DEC-6C-3)."""
    return bool(settings.AI_GATEWAY_ENABLED) and settings.AI_PROVIDER != "disabled"


def is_enabled() -> bool:
    """Both switches: configuration (environment) and the emergency switch (database,
    read on every call so a change applies at once in every process)."""
    if not configuration_enabled():
        return False
    control = GatewayControl.objects.filter(pk=1).only("enabled").first()
    return bool(control and control.enabled)


def candidate_monthly_tokens() -> int:
    """The limit for a candidate budget created now (DEC-6C-4, DEC-6C-5): the value an
    authorized admin set, otherwise ``AI_CANDIDATE_MONTHLY_TOKENS``."""
    control = GatewayControl.objects.filter(pk=1).only("candidate_monthly_tokens").first()
    if control is not None and control.candidate_monthly_tokens is not None:
        return control.candidate_monthly_tokens
    return settings.AI_CANDIDATE_MONTHLY_TOKENS


def estimate_tokens(messages: list[dict], max_output_tokens: int) -> int:
    characters = sum(len(str(m.get("content", ""))) for m in messages)
    return math.ceil(characters / 2) + max_output_tokens


def run(task: str, inputs: dict, *, actor=None, organization=None, provider=None) -> Result:
    spec = registry.get(task)
    base = {"task": task[:100], "actor": actor, "organization": organization}
    if spec is None:
        _reject(base, UnknownTask)
    base.update(task_version=spec.version, prompt_version=spec.prompt_version)
    if not spec.enabled:
        _reject(base, TaskDisabled)
    if not is_enabled():
        _reject(base, GatewayDisabled)

    validator = spec.input_serializer(data=inputs)
    if not isinstance(inputs, dict) or not validator.is_valid():
        _reject(base, InvalidInput)
    messages = spec.build_messages(dict(validator.validated_data))
    if sum(len(str(m.get("content", ""))) for m in messages) > settings.AI_MAX_INPUT_CHARS:
        _reject(base, InvalidInput)

    provider = provider or get_provider()
    if provider is None:
        _reject(base, GatewayDisabled)
    base.update(provider=provider.name, model=provider.model)
    estimate = estimate_tokens(messages, spec.max_output_tokens)
    ledger = _reserve(base, estimate, actor=actor, organization=organization)

    started = time.monotonic()
    try:
        response = provider.complete(
            ProviderRequest(
                model=provider.model,
                messages=messages,
                max_output_tokens=spec.max_output_tokens,
                timeout_seconds=spec.timeout_seconds,
            )
        )
    except ProviderTimeout:
        _settle(ledger, State.TIMEOUT, "ai_timeout", started)
        raise GatewayTimeout(ledger.pk) from None
    except ProviderUnavailable as exc:
        _settle(ledger, State.PROVIDER_ERROR, str(exc)[:40], started)
        raise GatewayProviderUnavailable(ledger.pk) from None
    except ProviderError as exc:
        _settle(ledger, State.PROVIDER_ERROR, str(exc)[:40], started)
        raise GatewayProviderUnavailable(ledger.pk) from None

    usage = (response.input_tokens, response.output_tokens)
    output = _validate_output(spec, response.text)
    if output is None:
        _settle(ledger, State.INVALID_OUTPUT, "ai_invalid_output", started, usage)
        raise InvalidOutput(ledger.pk)
    _settle(ledger, State.SUCCEEDED, "", started, usage)
    return Result(output=output, request_id=str(ledger.pk))


def _validate_output(spec, text) -> dict | None:
    if not isinstance(text, str) or len(text) > spec.max_output_chars:
        return None
    try:
        data = json.loads(text)
    except ValueError:
        return None
    if not isinstance(data, dict):
        return None
    validator = spec.output_serializer(data=data)
    if not validator.is_valid():
        return None
    # A plain JSON round trip: the caller gets only plain, validated values.
    return json.loads(json.dumps(validator.validated_data, default=str))


def _reject(base: dict, error: type[GatewayError]):
    row = GatewayRequest.objects.create(
        **base, state=State.REJECTED, error_code=error.code, finished_at=timezone.now()
    )
    logger.info(
        "ai_gateway state=rejected task=%s code=%s request_id=%s", row.task, error.code, row.pk
    )
    raise error(row.pk)


def _scope_lookup(actor, organization) -> dict | None:
    if organization is not None:
        return {"scope": Budget.Scope.ORGANIZATION, "organization": organization}
    if actor is not None:
        return {"scope": Budget.Scope.USER, "user": actor}
    return None


def _switch_on_locked() -> bool:
    """The final switch check, inside the reservation transaction: ``FOR SHARE`` on the
    emergency-switch row. Disabling takes ``FOR UPDATE`` on that row (``controls.
    set_switch``), so a disable and a reservation serialize: a disable that commits
    first is seen here and the request is refused; a reservation that locks first
    commits before the disable can, and its request may finish. Share locks do not
    block one another, so reservations do not serialize among themselves."""
    if not configuration_enabled():
        return False
    with connection.cursor() as cursor:
        # Django has no FOR SHARE API (select_for_update would also block reservations
        # against each other); a fixed statement with no parameters.
        cursor.execute("SELECT enabled FROM ai_gatewaycontrol WHERE id = 1 FOR SHARE")
        row = cursor.fetchone()
    return bool(row and row[0])


def _reserve(base: dict, estimate: int, *, actor, organization) -> GatewayRequest:
    """Recheck the switch, then reserve ``estimate`` tokens on the platform budget and
    the most specific scope, in one transaction. Lock order, always: switch row
    (shared), platform budget, scope budget, so calls cannot deadlock (admin writes
    lock the switch row or a budget row, never both). The transaction commits, and
    every lock is released, before the provider is called."""
    period = current_period()
    scope = _scope_lookup(actor, organization)
    ledger = None
    with transaction.atomic():
        enabled = _switch_on_locked()
        if enabled:
            ledger = _reserve_locked(base, estimate, period, scope)
    # Committed: no lock is held from here on, in particular not during the provider call.
    if not enabled:
        _reject(base, GatewayDisabled)
    if ledger is None:
        _reject(base, BudgetExceeded)
    return ledger


def _reserve_locked(base: dict, estimate: int, period, scope) -> GatewayRequest | None:
    """Inside ``_reserve``'s transaction: lock the platform row, then the scope row,
    and reserve on both, or return None when either is missing or too small."""
    platform = (
        Budget.objects.select_for_update()
        .filter(scope=Budget.Scope.PLATFORM, period_start=period)
        .first()
    )
    scoped = (
        Budget.objects.select_for_update().filter(**scope, period_start=period).first()
        if scope
        else None
    )
    rows = [platform] + ([scoped] if scope else [])
    if any(row is None or row.remaining < estimate for row in rows):
        return None
    Budget.objects.filter(pk__in=[row.pk for row in rows]).update(
        reserved_tokens=F("reserved_tokens") + estimate
    )
    return GatewayRequest.objects.create(
        **base,
        state=State.RESERVED,
        reserved_tokens=estimate,
        platform_budget=platform,
        scope_budget=scoped,
    )


def _settle(ledger: GatewayRequest, state: str, error_code: str, started, usage=(None, None)):
    """Replace the reservation with the charge: reported usage when the provider gave
    both counts, otherwise the full reservation (fail safe)."""
    input_tokens, output_tokens = usage
    charged = (
        input_tokens + output_tokens
        if input_tokens is not None and output_tokens is not None
        else ledger.reserved_tokens
    )
    latency = int((time.monotonic() - started) * 1000) if started is not None else None
    budget_ids = [pk for pk in (ledger.platform_budget_id, ledger.scope_budget_id) if pk]
    with transaction.atomic():
        claimed = GatewayRequest.objects.filter(pk=ledger.pk, state=State.RESERVED).update(
            state=state,
            error_code=error_code,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
            charged_tokens=charged,
            latency_ms=latency,
            finished_at=timezone.now(),
        )
        if claimed:
            # Same lock order as _reserve: platform first.
            for pk in budget_ids:
                Budget.objects.filter(pk=pk).update(
                    reserved_tokens=F("reserved_tokens") - ledger.reserved_tokens,
                    used_tokens=F("used_tokens") + charged,
                )
    level = logging.INFO if state == State.SUCCEEDED else logging.WARNING
    logger.log(
        level,
        "ai_gateway state=%s task=%s code=%s request_id=%s charged=%d latency_ms=%s",
        state,
        ledger.task,
        error_code or "-",
        ledger.pk,
        charged,
        latency,
    )


def release_stale(older_than_seconds: float | None = None) -> int:
    """Settle reservations left by a crashed process, charging the full reservation
    (the provider may have processed the request)."""
    limit = older_than_seconds or 2 * settings.AI_MAX_TASK_TIMEOUT_SECONDS
    cutoff = timezone.now() - timedelta(seconds=limit)
    count = 0
    for ledger in GatewayRequest.objects.filter(state=State.RESERVED, created_at__lt=cutoff):
        _settle(ledger, State.PROVIDER_ERROR, "stale_reservation", None)
        count += 1
    return count
