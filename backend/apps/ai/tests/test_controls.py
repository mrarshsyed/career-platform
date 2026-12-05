"""Package 6C (docs/package-6c/ACCEPTANCE_TESTS.md): AI controls and usage.

Access (K1 to K5), effective state and environment precedence (S1 to S3), limits and
budget enforcement (B1 to B4), usage figures (U1, U2) and audit (A1). Synthetic data
only; the test provider records every call, so tests assert whether it was reached.
"""

from __future__ import annotations

import json
import threading
from datetime import timedelta
from io import StringIO
from unittest import mock

from django.core.cache import cache
from django.core.management import call_command
from django.db import connection, connections
from django.db.migrations.executor import MigrationExecutor
from django.test import override_settings
from django.utils import timezone

from apps.ai import controls, gateway, registry
from apps.ai.models import Budget, GatewayControl, GatewayRequest
from apps.ai.providers import ProviderResponse
from apps.ai.providers.testing import test_provider
from apps.ai.testing import echo_task, set_budget
from apps.audit.models import AuditEvent
from apps.careers import agent
from apps.core.testing import ApiClient, ApiTestCase, TruncatingTestCase
from apps.documents.extraction import ensure_candidate_budget
from apps.identity.models import PlatformPermissionGrant
from apps.jobs.tests.helpers import member_client
from apps.tenancy.testing import (
    grant_manage_ai,
    grant_manage_catalogue,
    grant_verify_employers,
    make_org,
    make_user,
    mfa_client,
    signed_in,
)

State = GatewayRequest.State
MANAGE = PlatformPermissionGrant.Permission.MANAGE_AI
ON = {"AI_PROVIDER": "test", "AI_GATEWAY_ENABLED": True, "AI_CANDIDATE_MONTHLY_TOKENS": 5000}
BASE = "/admin/ai"


def run(command, *args) -> str:
    out = StringIO()
    call_command(command, *args, stdout=out)
    return out.getvalue()


def month(period) -> str:
    return period.strftime("%Y-%m")


def routes():
    current = month(gateway.current_period())
    return [
        ("get", BASE, None),
        ("put", f"{BASE}/gateway", {"enabled": False, "reason": "Synthetic refusal"}),
        ("put", f"{BASE}/limits/platform", {"month": current, "limit_tokens": 1}),
        ("put", f"{BASE}/limits/candidate", {"limit_tokens": 1}),
    ]


def call(client, method, path, body):
    return getattr(client, method)(path, body) if body is not None else client.get(path)


def settings_snapshot():
    control = GatewayControl.objects.get(pk=1)
    budgets = sorted(Budget.objects.values_list("scope", "period_start", "limit_tokens"))
    return control.enabled, control.reason, control.candidate_monthly_tokens, budgets


@override_settings(**ON)
class ControlsTestCase(ApiTestCase):
    def setUp(self):
        super().setUp()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        self.task = registry.register(echo_task(label="Synthetic echo"))
        self.addCleanup(registry.unregister, self.task.name)
        self.admin_user = grant_manage_ai(make_user("ai-admin@example.test", platform_admin=True))
        self.admin = mfa_client(self.admin_user)
        self.candidate = make_user("cand@example.test", candidate=True)
        self.platform = set_budget("platform", 1_000_000)

    def run_echo(self, text="synthetic input", actor=None):
        actor = actor or self.candidate
        ensure_candidate_budget(actor)
        return gateway.run("synthetic.echo", {"text": text}, actor=actor)

    def assert_refused_before_provider(self, error, code):
        calls = len(test_provider.calls)
        with self.assertRaises(error) as ctx:
            self.run_echo()
        self.assertEqual(len(test_provider.calls), calls, "the provider must not be called")
        row = GatewayRequest.objects.get(pk=ctx.exception.request_id)
        self.assertEqual(
            (row.state, row.error_code, row.reserved_tokens), (State.REJECTED, code, 0)
        )

    def put(self, path, body, client=None):
        return (client or self.admin).put(f"{BASE}{path}", body)

    def ok(self, response) -> dict:
        self.assertEqual(response.status_code, 200, response.content)
        return response.json()


# --- K: access ----------------------------------------------------------------------


class AccessTests(ControlsTestCase):
    def test_k1_unauthorized_callers_refused_on_every_route(self):
        org = make_org("acme")
        callers = {
            "anonymous": (ApiClient(), 401, "not_authenticated"),
            "candidate": (signed_in(self.candidate), 403, "permission_denied"),
            "employer owner": (member_client(org, "owner"), 403, "permission_denied"),
            "admin without grant": (
                mfa_client(make_user("plain@example.test", platform_admin=True)),
                403,
                "permission_denied",
            ),
            "verify_employers holder": (
                mfa_client(
                    grant_verify_employers(make_user("verifier@example.test", platform_admin=True))
                ),
                403,
                "permission_denied",
            ),
            "manage_catalogue holder": (
                mfa_client(
                    grant_manage_catalogue(make_user("curator@example.test", platform_admin=True))
                ),
                403,
                "permission_denied",
            ),
        }
        before = settings_snapshot()
        for name, (client, code, error) in callers.items():
            for method, path, body in routes():
                with self.subTest(caller=name, method=method, path=path):
                    self.assertError(call(client, method, path, body), code, error)
        self.assertEqual(settings_snapshot(), before)
        # Only writes by platform admins without the grant are audited (DEC-6C-2).
        denied = AuditEvent.objects.filter(event_type="ai.controls_access_denied")
        writes = sum(1 for method, _, _ in routes() if method != "get")
        self.assertEqual(denied.count(), 3 * writes)
        self.assertEqual({e.metadata["reason"] for e in denied}, {"permission"})
        self.assertEqual({e.outcome for e in denied}, {"denied"})
        self.assertFalse(AuditEvent.objects.filter(event_type="ai.gateway_disabled").exists())

    def test_k2_missing_mfa(self):
        no_mfa = signed_in(self.admin_user)
        before = settings_snapshot()
        for method, path, body in routes():
            with self.subTest(method=method, path=path):
                self.assertError(call(no_mfa, method, path, body), 403, "mfa_required")
        self.assertEqual(settings_snapshot(), before)

    def test_k3_revoked_grant_takes_effect_in_open_session(self):
        self.ok(self.admin.get(BASE))
        run("revoke_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE)
        before = settings_snapshot()
        for method, path, body in routes():
            with self.subTest(method=method, path=path):
                self.assertError(call(self.admin, method, path, body), 403, "permission_denied")
        self.assertEqual(settings_snapshot(), before)
        # Granting again restores access in the same session.
        run("grant_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE)
        self.ok(self.put("/limits/candidate", {"limit_tokens": 10}))
        # Losing the platform-admin role makes the grant inert.
        self.admin_user.platform_role = ""
        self.admin_user.save(update_fields=["platform_role"])
        self.assertError(self.admin.get(BASE), 403, "permission_denied")

    def test_k4_grants_are_explicit(self):
        run("provision_platform_admin", "--email", "fresh@example.test", "--name", "Fresh")
        fresh = type(self.admin_user).objects.get(email="fresh@example.test")
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=fresh).exists())
        out = run("grant_platform_permission", "--email", fresh.email, "--permission", MANAGE)
        self.assertIn("Granted manage_ai", out)
        event = AuditEvent.objects.filter(event_type="platform_permission.granted").latest(
            "created_at"
        )
        self.assertEqual((event.metadata["permission"], event.target_user), (MANAGE, fresh))


# --- S: effective state and environment precedence ---------------------------------


class SwitchTests(ControlsTestCase):
    def test_s1_effective_state_and_disabled_switch_prevents_provider_call(self):
        body = self.ok(self.admin.get(BASE))
        self.assertEqual(
            body["gateway"]["effective_enabled"], True, body["gateway"]
        )  # configured on, switch on
        self.assertIsNone(body["gateway"]["blocked_by"])
        self.assertEqual(body["gateway"]["configuration"]["provider"], "test")
        self.assertTrue(body["gateway"]["configuration"]["simulated"])
        self.run_echo()
        self.assertEqual(len(test_provider.calls), 1)

        body = self.ok(self.put("/gateway", {"enabled": False, "reason": "Synthetic incident"}))
        state = body["gateway"]
        self.assertEqual(
            (state["effective_enabled"], state["blocked_by"]), (False, "emergency_switch")
        )
        self.assertEqual(state["emergency_switch"]["reason"], "Synthetic incident")
        self.assertEqual(state["emergency_switch"]["updated_by"]["id"], str(self.admin_user.pk))
        self.assert_refused_before_provider(gateway.GatewayDisabled, "ai_disabled")

        body = self.ok(self.put("/gateway", {"enabled": True, "reason": "Synthetic recovery"}))
        self.assertTrue(body["gateway"]["effective_enabled"])
        self.run_echo()
        self.assertEqual(len(test_provider.calls), 2)

    def test_s2_switch_on_never_overrides_disabled_configuration(self):
        GatewayControl.objects.filter(pk=1).update(enabled=False, reason="Synthetic off")
        for overrides in ({"AI_GATEWAY_ENABLED": False}, {"AI_PROVIDER": "disabled"}):
            with self.subTest(**overrides), override_settings(**overrides):
                GatewayControl.objects.filter(pk=1).update(enabled=False)
                body = self.ok(self.put("/gateway", {"enabled": True, "reason": "Synthetic try"}))
                state = body["gateway"]
                self.assertTrue(state["emergency_switch"]["enabled"])  # recorded
                self.assertFalse(state["configuration"]["enabled"])
                self.assertEqual(
                    (state["effective_enabled"], state["blocked_by"]), (False, "configuration")
                )
                self.assertFalse(gateway.is_enabled())
                self.assert_refused_before_provider(gateway.GatewayDisabled, "ai_disabled")
        self.assertEqual(test_provider.calls, [])

    def test_s3_switch_validation_audit_and_no_op(self):
        for bad in (
            {"enabled": False},
            {"enabled": False, "reason": "   "},
            {"enabled": "maybe", "reason": "x"},
            {"enabled": False, "reason": "x" * 201},
            {"enabled": False, "reason": "x", "provider": "kimi"},
        ):
            with self.subTest(body=bad):
                self.assertError(self.put("/gateway", bad), 400, "invalid_request")
        self.assertTrue(GatewayControl.objects.get(pk=1).enabled)
        self.ok(self.put("/gateway", {"enabled": False, "reason": "Synthetic incident"}))
        self.ok(self.put("/gateway", {"enabled": False, "reason": "Synthetic incident"}))  # no-op
        events = AuditEvent.objects.filter(event_type__startswith="ai.gateway_")
        self.assertEqual(events.count(), 1)
        event = events.get()
        self.assertEqual(event.event_type, "ai.gateway_disabled")
        self.assertEqual(event.actor, self.admin_user)
        self.assertIsNotNone(event.created_at)
        self.assertEqual(
            event.metadata,
            {
                "enabled": False,
                "reason": "Synthetic incident",
                "changes": {"enabled": [True, False], "reason": ["", "Synthetic incident"]},
                "source": "admin",
            },
        )


# --- B: limits and budget enforcement -----------------------------------------------


class LimitTests(ControlsTestCase):
    def test_b1_platform_limit_below_usage_refuses_new_calls(self):
        self.run_echo()
        used = Budget.objects.get(pk=self.platform.pk).used_tokens
        self.assertGreater(used, 0)
        current = month(gateway.current_period())
        body = self.ok(self.put("/limits/platform", {"month": current, "limit_tokens": used}))
        this_month = body["limits"]["platform_monthly"]["months"][0]
        self.assertEqual(
            (this_month["month"], this_month["current"], this_month["limit_tokens"]),
            (current, True, used),
        )
        self.assertEqual(this_month["remaining_tokens"], 0)
        self.assert_refused_before_provider(gateway.BudgetExceeded, "ai_budget_exceeded")
        # Below usage: remaining reported as 0 and flagged; usage untouched (DEC-6C-8).
        body = self.ok(self.put("/limits/platform", {"month": current, "limit_tokens": 0}))
        this_month = body["limits"]["platform_monthly"]["months"][0]
        self.assertEqual((this_month["remaining_tokens"], this_month["over_limit"]), (0, True))
        self.assertEqual(Budget.objects.get(pk=self.platform.pk).used_tokens, used)
        self.assertEqual(len(test_provider.calls), 1)
        event = AuditEvent.objects.filter(event_type="ai.budget_set").latest("created_at")
        self.assertEqual(event.actor, self.admin_user)
        self.assertEqual(
            event.metadata,
            {
                "scope": "platform",
                "period": current,
                "limit": 0,
                "changes": {"limit_tokens": [used, 0]},
                "source": "admin",
            },
        )

    def test_b2_next_month_and_validation(self):
        following = controls.next_month(gateway.current_period())
        body = self.ok(self.admin.get(BASE))
        next_entry = body["limits"]["platform_monthly"]["months"][1]
        self.assertEqual((next_entry["month"], next_entry["set"]), (month(following), False))
        body = self.ok(
            self.put("/limits/platform", {"month": month(following), "limit_tokens": 750_000})
        )
        next_entry = body["limits"]["platform_monthly"]["months"][1]
        self.assertEqual((next_entry["set"], next_entry["limit_tokens"]), (True, 750_000))
        event = AuditEvent.objects.get(event_type="ai.budget_set")
        self.assertEqual(event.metadata["changes"], {"limit_tokens": [None, 750_000]})
        past = month(gateway.current_period() - timedelta(days=1))
        after_next = month(controls.next_month(following))
        for bad in (
            {"month": past, "limit_tokens": 1},
            {"month": after_next, "limit_tokens": 1},
            {"month": "2026-13", "limit_tokens": 1},
            {"month": "soon", "limit_tokens": 1},
            {"month": month(following), "limit_tokens": -1},
            {"month": month(following), "limit_tokens": controls.MAX_LIMIT + 1},
            {"month": month(following)},
        ):
            with self.subTest(body=bad):
                self.assertError(self.put("/limits/platform", bad), 400, "invalid_request")
        self.assertEqual(AuditEvent.objects.filter(event_type="ai.budget_set").count(), 1)

    def test_b3_candidate_limit_applies_to_new_budgets_only(self):
        existing = make_user("early@example.test", candidate=True)
        ensure_candidate_budget(existing)  # created from the environment value (5000)
        body = self.ok(self.put("/limits/candidate", {"limit_tokens": 1234}))
        limit = body["limits"]["candidate_monthly"]
        self.assertEqual(
            (limit["effective_tokens"], limit["admin_tokens"], limit["source"]),
            (1234, 1234, "admin"),
        )
        self.assertEqual(limit["environment_tokens"], 5000)
        late = make_user("late@example.test", candidate=True)
        ensure_candidate_budget(late)
        period = gateway.current_period()

        def limit_of(user):
            return Budget.objects.get(scope="user", user=user, period_start=period).limit_tokens

        self.assertEqual((limit_of(existing), limit_of(late)), (5000, 1234))
        # Zero: a candidate without a budget yet is unavailable before any provider call.
        self.ok(self.put("/limits/candidate", {"limit_tokens": 0}))
        nobody = make_user("zero@example.test", candidate=True)
        self.assertEqual(agent.availability(nobody)["reason"], "ai_budget_exceeded")
        calls = len(test_provider.calls)
        with self.assertRaises(gateway.BudgetExceeded):
            self.run_echo(actor=nobody)
        self.assertEqual(len(test_provider.calls), calls)
        # Clearing returns to the environment value.
        body = self.ok(self.put("/limits/candidate", {"limit_tokens": None}))
        limit = body["limits"]["candidate_monthly"]
        self.assertEqual((limit["effective_tokens"], limit["source"]), (5000, "environment"))
        events = AuditEvent.objects.filter(event_type="ai.candidate_limit_set").order_by(
            "created_at"
        )
        self.assertEqual(
            [
                (e.metadata["changes"]["candidate_monthly_tokens"], e.metadata["limit"])
                for e in events
            ],
            [([None, 1234], 1234), ([1234, 0], 0), ([0, None], 5000)],
        )
        self.assertEqual({e.actor for e in events}, {self.admin_user})
        for bad in ({"limit_tokens": -1}, {"limit_tokens": "lots"}, {}):
            with self.subTest(body=bad):
                self.assertError(self.put("/limits/candidate", bad), 400, "invalid_request")

    def test_b4_missing_platform_budget_refuses_calls(self):
        Budget.objects.filter(scope="platform").delete()
        body = self.ok(self.admin.get(BASE))
        self.assertFalse(body["limits"]["platform_monthly"]["months"][0]["set"])
        self.assert_refused_before_provider(gateway.BudgetExceeded, "ai_budget_exceeded")


# --- U: usage figures ---------------------------------------------------------------


class UsageTests(ControlsTestCase):
    def ledger(self, task, state, code="", tokens=(None, None), charged=0, reserved=0, when=None):
        return GatewayRequest.objects.create(
            task=task,
            state=state,
            error_code=code,
            input_tokens=tokens[0],
            output_tokens=tokens[1],
            charged_tokens=charged,
            reserved_tokens=reserved,
            created_at=when or timezone.now(),
        )

    def test_u1_usage_by_feature_from_the_ledger(self):
        cv, agent_task = "cv.extract", "career.agent_answer"
        self.ledger(cv, State.SUCCEEDED, tokens=(100, 50), charged=150)
        self.ledger(cv, State.SUCCEEDED, tokens=(10, 5), charged=15)
        self.ledger(cv, State.TIMEOUT, "ai_timeout", charged=400, reserved=400)
        self.ledger(cv, State.REJECTED, "ai_budget_exceeded")
        self.ledger(agent_task, State.REJECTED, "ai_disabled")
        self.ledger(agent_task, State.REJECTED, "ai_invalid_input")
        self.ledger(agent_task, State.INVALID_OUTPUT, "ai_unknown_reference", (7, 3), 10)
        self.ledger(agent_task, State.PROVIDER_ERROR, "http_500", charged=60, reserved=60)
        self.ledger(agent_task, State.RESERVED, reserved=90)
        self.ledger("retired.task", State.SUCCEEDED, tokens=(1, 1), charged=2)
        last_month = gateway.current_period() - timedelta(days=1)
        self.ledger(
            cv,
            State.SUCCEEDED,
            tokens=(9, 9),
            charged=18,
            when=timezone.now().replace(year=last_month.year, month=last_month.month, day=15),
        )
        set_budget("user", 1000, user=self.candidate)
        spent = make_user("spent@example.test", candidate=True)
        Budget.objects.filter(pk=set_budget("user", 100, user=spent).pk).update(used_tokens=100)

        usage = self.ok(self.admin.get(BASE))["usage"]
        self.assertEqual(usage["month"], month(gateway.current_period()))
        features = {f["task"]: f for f in usage["features"]}
        self.assertEqual(set(features), {cv, agent_task, "synthetic.echo", "retired.task"})
        self.assertEqual(features[cv]["label"], "CV extraction")
        self.assertEqual(features[agent_task]["label"], "Career Agent answers")
        self.assertEqual(
            (features["retired.task"]["label"], features["retired.task"]["registered"]),
            (None, False),
        )
        self.assertEqual({f["budget"] for f in usage["features"]}, {"shared"})
        self.assertNotIn("remaining_tokens", features[cv])  # no per-feature budget
        self.assertEqual(features[cv]["requests"], 4)
        self.assertEqual(features[cv]["succeeded"], 2)
        self.assertEqual(
            features[cv]["refused"], {"gateway_disabled": 0, "budget_exhausted": 1, "other": 0}
        )
        self.assertEqual(
            features[cv]["failed"], {"timeout": 1, "provider_error": 0, "invalid_output": 0}
        )
        self.assertEqual(
            features[cv]["tokens"], {"input": 110, "output": 55, "charged": 565, "reserved": 0}
        )
        self.assertEqual(features[agent_task]["requests"], 5)
        self.assertEqual(
            features[agent_task]["refused"],
            {"gateway_disabled": 1, "budget_exhausted": 0, "other": 1},
        )
        self.assertEqual(
            features[agent_task]["failed"], {"timeout": 0, "provider_error": 1, "invalid_output": 1}
        )
        self.assertEqual(features[agent_task]["in_progress"], 1)
        self.assertEqual(features[agent_task]["tokens"]["reserved"], 90)
        self.assertEqual(features["synthetic.echo"]["requests"], 0)
        self.assertEqual(usage["totals"]["requests"], 10)
        self.assertEqual(usage["totals"]["tokens"]["charged"], 565 + 70 + 2)
        platform = usage["budgets"]["platform"]
        self.assertTrue(platform["shared_across_features"])
        self.assertEqual((platform["set"], platform["limit_tokens"]), (True, 1_000_000))
        candidates = usage["budgets"]["candidates"]
        self.assertEqual(
            (candidates["count"], candidates["used_tokens"], candidates["exhausted"]), (2, 100, 1)
        )
        self.assertTrue(candidates["shared_across_features"])

        past = self.ok(self.admin.get(f"{BASE}?month={month(last_month)}"))["usage"]
        past_features = {f["task"]: f for f in past["features"]}
        self.assertEqual(past_features[cv]["requests"], 1)
        self.assertEqual(past["totals"]["tokens"]["charged"], 18)
        self.assertFalse(past["budgets"]["platform"]["set"])
        future = month(controls.next_month(gateway.current_period()))
        for bad in (future, "2026-1", "nonsense"):
            with self.subTest(month=bad):
                self.assertError(self.admin.get(f"{BASE}?month={bad}"), 400, "invalid_request")

    @override_settings(AI_KIMI_API_KEY="sk-synthetic-credential-6c")
    def test_u2_no_content_or_credentials_in_responses_or_audit(self):
        test_provider.script(
            ProviderResponse('{"answer": "SYNTHETIC-CANDIDATE-ANSWER"}', 10, 5, "test-model")
        )
        self.run_echo(text="SYNTHETIC-CV-TEXT and SYNTHETIC-PROMPT")
        self.ok(self.put("/gateway", {"enabled": False, "reason": "Synthetic incident"}))
        self.ok(self.put("/gateway", {"enabled": True, "reason": "Synthetic recovery"}))
        self.ok(self.put("/limits/candidate", {"limit_tokens": 4000}))
        current = month(gateway.current_period())
        self.ok(self.put("/limits/platform", {"month": current, "limit_tokens": 900_000}))
        dumped = self.admin.get(BASE).content.decode()
        events = AuditEvent.objects.filter(event_type__startswith="ai.")
        audit_dump = json.dumps([e.metadata for e in events])
        for secret in (
            "SYNTHETIC-CV-TEXT",
            "SYNTHETIC-PROMPT",
            "SYNTHETIC-CANDIDATE-ANSWER",
            "sk-synthetic-credential-6c",
            "moonshot",
            "test-model",
            self.candidate.email,
        ):
            with self.subTest(secret=secret):
                self.assertNotIn(secret, dumped)
                self.assertNotIn(secret, audit_dump)
        allowed = {"enabled", "reason", "changes", "source", "scope", "period", "limit"}
        for event in events:
            with self.subTest(event=event.event_type):
                self.assertLessEqual(set(event.metadata), allowed)


# --- A: audit trail on the screen ----------------------------------------------------


class RecentChangesTests(ControlsTestCase):
    def test_a1_recent_changes_show_actor_time_and_old_and_new_values(self):
        self.ok(self.put("/gateway", {"enabled": False, "reason": "Synthetic incident"}))
        self.ok(self.put("/limits/candidate", {"limit_tokens": 4000}))
        run("ai_budget", "set", "--scope", "user", "--user", self.candidate.email, "--limit", "9")
        run("ai_gateway", "enable", "--reason", "Synthetic operator")
        changes = self.ok(self.admin.get(BASE))["recent_changes"]
        # Individual account budgets are not listed (no per-person data on the screen).
        self.assertEqual(
            [c["event"] for c in changes][:3],
            ["gateway_enabled", "candidate_limit_set", "gateway_disabled"],
        )
        self.assertNotIn(str(self.candidate.pk), json.dumps(changes))
        operator, candidate_limit, admin_switch = changes[:3]
        self.assertIsNone(operator["actor"])
        self.assertEqual(operator["source"], "ai_gateway")
        self.assertEqual(candidate_limit["changes"], {"candidate_monthly_tokens": [None, 4000]})
        self.assertEqual(admin_switch["actor"]["full_name"], self.admin_user.full_name)
        self.assertEqual(admin_switch["changes"]["enabled"], [True, False])
        self.assertTrue(admin_switch["at"])


# --- real transactions ----------------------------------------------------------------


class ThreadMixin:
    def run_thread(self, fn):
        results, errors = {}, {}

        def wrap():
            try:
                results["value"] = fn()
            except Exception as exc:
                errors["value"] = exc
            finally:
                connections.close_all()

        thread = threading.Thread(target=wrap)
        thread.start()
        return thread, results, errors

    def pause_in(self, module, event_type):
        inside, release = threading.Event(), threading.Event()
        real = module.record

        def slow(kind, *args, **kwargs):
            if kind == event_type:
                inside.set()
                release.wait(10)
            return real(kind, *args, **kwargs)

        patcher = mock.patch.object(module, "record", side_effect=slow)
        patcher.start()
        self.addCleanup(patcher.stop)
        return inside, release


@override_settings(**ON)
class GrantRemovalConcurrencyTests(ThreadMixin, TruncatingTestCase):
    """K5: a settings write and the removal of the admin's grant are serialized on the
    admin's user row (6A review fix 1), with real transactions in both orders."""

    def setUp(self):
        super().setUp()
        cache.clear()
        GatewayControl.objects.get_or_create(pk=1, defaults={"enabled": True})
        self.admin_user = grant_manage_ai(make_user("ai-admin@example.test", platform_admin=True))
        self.admin = mfa_client(self.admin_user)

    def remove_grant(self):
        return run(
            "revoke_platform_permission", "--email", self.admin_user.email, "--permission", MANAGE
        )

    def disable(self):
        response = self.admin.put(
            f"{BASE}/gateway", {"enabled": False, "reason": "Synthetic raced"}
        )
        return response.status_code, response.json()

    def test_removal_first_write_waits_then_denied_and_audited(self):
        from apps.identity.management.commands import revoke_platform_permission as command

        inside, release = self.pause_in(command, "platform_permission.revoked")
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        self.assertTrue(inside.wait(10), removal_errors)
        attempt, results, errors = self.run_thread(self.disable)
        attempt.join(1)
        self.assertTrue(attempt.is_alive(), "the write must wait for the grant removal")
        release.set()
        removal.join(10)
        attempt.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        code, body = results["value"]
        self.assertEqual((code, body["error"]["code"]), (403, "permission_denied"))
        self.assertTrue(GatewayControl.objects.get(pk=1).enabled)
        self.assertFalse(AuditEvent.objects.filter(event_type="ai.gateway_disabled").exists())
        denied = AuditEvent.objects.get(event_type="ai.controls_access_denied")
        self.assertEqual(
            (denied.actor_id, denied.metadata), (self.admin_user.id, {"reason": "permission"})
        )

    def test_write_first_removal_waits_and_change_stands(self):
        inside, release = self.pause_in(controls, "ai.gateway_disabled")
        attempt, results, errors = self.run_thread(self.disable)
        self.assertTrue(inside.wait(10), errors)
        removal, _, removal_errors = self.run_thread(self.remove_grant)
        removal.join(1)
        self.assertTrue(removal.is_alive(), "the grant removal must wait for the write")
        release.set()
        attempt.join(10)
        removal.join(10)
        self.assertEqual((errors, removal_errors), ({}, {}))
        self.assertEqual(results["value"][0], 200)
        self.assertFalse(GatewayControl.objects.get(pk=1).enabled)
        self.assertFalse(PlatformPermissionGrant.objects.filter(user=self.admin_user).exists())
        self.assertEqual(self.admin.get(BASE).status_code, 403)


@override_settings(**ON)
class InProgressTests(ThreadMixin, TruncatingTestCase):
    """B5 (DEC-6C-7): a request that has reserved budget completes and settles after the
    switch is turned off and the limit lowered; the next request is refused before the
    provider. A limit change waits for a reservation in progress (same row lock)."""

    def setUp(self):
        super().setUp()
        cache.clear()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        GatewayControl.objects.get_or_create(pk=1, defaults={"enabled": True})
        task = registry.register(echo_task())
        self.addCleanup(registry.unregister, task.name)
        self.admin = mfa_client(
            grant_manage_ai(make_user("ai-admin@example.test", platform_admin=True))
        )
        self.candidate = make_user("cand@example.test", candidate=True)
        self.platform = set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.candidate)

    def echo(self):
        return gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.candidate)

    def test_in_flight_request_settles_and_next_is_refused(self):
        test_provider.delay = 1.0
        flight, results, errors = self.run_thread(self.echo)
        for _ in range(100):
            if GatewayRequest.objects.filter(state=State.RESERVED).exists():
                break
            threading.Event().wait(0.02)
        self.assertTrue(GatewayRequest.objects.filter(state=State.RESERVED).exists())
        current = month(gateway.current_period())
        off = self.admin.put(f"{BASE}/gateway", {"enabled": False, "reason": "Synthetic stop"})
        low = self.admin.put(f"{BASE}/limits/platform", {"month": current, "limit_tokens": 0})
        self.assertEqual((off.status_code, low.status_code), (200, 200))
        flight.join(10)
        self.assertEqual(errors, {})
        self.assertEqual(results["value"].output, {"answer": "synthetic"})
        row = GatewayRequest.objects.get(state=State.SUCCEEDED)
        self.assertEqual(row.charged_tokens, 15)
        budget = Budget.objects.get(pk=self.platform.pk)
        self.assertEqual(
            (budget.used_tokens, budget.reserved_tokens, budget.limit_tokens), (15, 0, 0)
        )
        test_provider.delay = 0
        with self.assertRaises(gateway.GatewayDisabled):
            self.echo()
        GatewayControl.objects.filter(pk=1).update(enabled=True)
        with self.assertRaises(gateway.BudgetExceeded):
            self.echo()
        self.assertEqual(len(test_provider.calls), 1)

    def test_limit_change_waits_for_a_reservation_in_progress(self):
        inside, release = threading.Event(), threading.Event()
        real_create = GatewayRequest.objects.create

        def slow_create(**kwargs):
            if kwargs.get("state") == State.RESERVED:
                inside.set()  # platform row locked and estimate added, not committed
                release.wait(10)
            return real_create(**kwargs)

        patcher = mock.patch.object(GatewayRequest.objects, "create", side_effect=slow_create)
        patcher.start()
        self.addCleanup(patcher.stop)
        flight, results, errors = self.run_thread(self.echo)
        self.assertTrue(inside.wait(10), errors)
        current = month(gateway.current_period())
        change, change_results, change_errors = self.run_thread(
            lambda: (
                self.admin.put(
                    f"{BASE}/limits/platform", {"month": current, "limit_tokens": 0}
                ).status_code
            )
        )
        change.join(1)
        self.assertTrue(change.is_alive(), "the limit change must wait for the reservation")
        release.set()
        flight.join(10)
        change.join(10)
        self.assertEqual((errors, change_errors), ({}, {}))
        self.assertEqual(change_results["value"], 200)
        self.assertEqual(results["value"].output, {"answer": "synthetic"})  # honoured
        event = AuditEvent.objects.get(event_type="ai.budget_set")
        self.assertEqual(event.metadata["changes"], {"limit_tokens": [1_000_000, 0]})


@override_settings(**ON)
class SwitchOrderingTests(ThreadMixin, TruncatingTestCase):
    """S4 (review fix 1, PR #19): the final switch check and the budget reservation are
    one transaction holding ``FOR SHARE`` on the switch row; disabling holds ``FOR
    UPDATE`` on it. Real transactions, both orders, with the provider call count."""

    def setUp(self):
        super().setUp()
        cache.clear()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        GatewayControl.objects.update_or_create(pk=1, defaults={"enabled": True, "reason": ""})
        task = registry.register(echo_task())
        self.addCleanup(registry.unregister, task.name)
        self.admin = mfa_client(
            grant_manage_ai(make_user("ai-admin@example.test", platform_admin=True))
        )
        self.candidate = make_user("cand@example.test", candidate=True)
        self.platform = set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.candidate)

    def echo(self):
        return gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.candidate)

    def disable(self):
        response = self.admin.put(
            f"{BASE}/gateway", {"enabled": False, "reason": "Synthetic ordering"}
        )
        return response.status_code

    def budget_untouched(self):
        budget = Budget.objects.get(pk=self.platform.pk)
        self.assertEqual((budget.used_tokens, budget.reserved_tokens), (0, 0))

    def test_disable_commits_first_request_rejected_without_provider_call(self):
        # The disable has written the row and holds FOR UPDATE, not yet committed.
        inside, release = self.pause_in(controls, "ai.gateway_disabled")
        switch, switch_results, switch_errors = self.run_thread(self.disable)
        self.assertTrue(inside.wait(10), switch_errors)
        # The request passes the early (unlocked) check, which still reads "enabled",
        # then must wait at the final check for the disable to commit.
        flight, results, errors = self.run_thread(self.echo)
        flight.join(1)
        self.assertTrue(flight.is_alive(), "the reservation must wait for the disable")
        self.assertEqual(len(test_provider.calls), 0)
        release.set()
        switch.join(10)
        flight.join(10)
        self.assertEqual((switch_errors, switch_results["value"]), ({}, 200))
        self.assertNotIn("value", results)
        self.assertIsInstance(errors["value"], gateway.GatewayDisabled)
        self.assertEqual(len(test_provider.calls), 0)
        row = GatewayRequest.objects.get()
        self.assertEqual(
            (row.state, row.error_code, row.reserved_tokens), (State.REJECTED, "ai_disabled", 0)
        )
        self.budget_untouched()

    def test_reservation_first_may_finish_and_no_lock_is_held_during_provider_call(self):
        # The reservation holds FOR SHARE on the switch row and the budget locks.
        reserving, release_reservation = threading.Event(), threading.Event()
        real_create = GatewayRequest.objects.create

        def slow_create(**kwargs):
            if kwargs.get("state") == State.RESERVED:
                reserving.set()
                release_reservation.wait(10)
            return real_create(**kwargs)

        # The provider call blocks until released, to show the disable is not waiting
        # on any lock while the provider runs.
        in_provider, release_provider = threading.Event(), threading.Event()
        real_complete = test_provider.complete

        def slow_complete(request):
            in_provider.set()
            release_provider.wait(10)
            return real_complete(request)

        for target, name, fn in (
            (GatewayRequest.objects, "create", slow_create),
            (test_provider, "complete", slow_complete),
        ):
            patcher = mock.patch.object(target, name, side_effect=fn)
            patcher.start()
            self.addCleanup(patcher.stop)

        flight, results, errors = self.run_thread(self.echo)
        self.assertTrue(reserving.wait(10), errors)
        switch, switch_results, switch_errors = self.run_thread(self.disable)
        switch.join(1)
        self.assertTrue(switch.is_alive(), "the disable must wait for the reservation")
        release_reservation.set()
        self.assertTrue(in_provider.wait(10), errors)
        # Reservation committed, provider still running: the disable completes now.
        switch.join(5)
        self.assertFalse(switch.is_alive(), "no lock may be held during the provider call")
        self.assertEqual((switch_errors, switch_results["value"]), ({}, 200))
        self.assertFalse(GatewayControl.objects.get(pk=1).enabled)
        release_provider.set()
        flight.join(10)
        self.assertEqual(errors, {})
        self.assertEqual(results["value"].output, {"answer": "synthetic"})  # allowed to finish
        self.assertEqual(len(test_provider.calls), 1)
        self.assertEqual(GatewayRequest.objects.get(state=State.SUCCEEDED).charged_tokens, 15)
        # The next request sees the committed disable and never reaches the provider.
        with self.assertRaises(gateway.GatewayDisabled):
            self.echo()
        self.assertEqual(len(test_provider.calls), 1)
        budget = Budget.objects.get(pk=self.platform.pk)
        self.assertEqual((budget.used_tokens, budget.reserved_tokens), (15, 0))


class MigrationTests(TruncatingTestCase):
    """K4: identity.0006 and ai.0003 grant nothing and keep the switch state."""

    def test_migrations_grant_nothing_and_keep_the_switch(self):
        executor = MigrationExecutor(connection)
        executor.migrate(
            [
                ("identity", "0005_platformpermissiongrant_manage_catalogue"),
                ("ai", "0002_gateway_control_row"),
            ]
        )
        admin = make_user("existing-admin@example.test", platform_admin=True)
        grant_verify_employers(admin)
        with connection.cursor() as cursor:
            cursor.execute(
                "INSERT INTO ai_gatewaycontrol (id, enabled, reason, updated_at) "
                "VALUES (1, false, 'Synthetic before', now()) "
                "ON CONFLICT (id) DO UPDATE SET enabled = false, reason = 'Synthetic before'"
            )
        executor = MigrationExecutor(connection)
        executor.loader.build_graph()
        executor.migrate(executor.loader.graph.leaf_nodes())
        self.assertEqual(
            list(PlatformPermissionGrant.objects.values_list("permission", flat=True)),
            ["verify_employers"],
        )
        control = GatewayControl.objects.get(pk=1)
        self.assertEqual(
            (control.enabled, control.reason, control.candidate_monthly_tokens, control.updated_by),
            (False, "Synthetic before", None, None),
        )
        GatewayControl.objects.filter(pk=1).update(enabled=True, reason="")
