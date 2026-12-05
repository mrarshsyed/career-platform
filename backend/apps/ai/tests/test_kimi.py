"""Checkpoint 3: the Kimi adapter against a local fake server (A8 to A10). No real
provider is contacted; the key is a synthetic placeholder."""

from __future__ import annotations

import json

from django.test import override_settings

from apps.ai import gateway, registry
from apps.ai.models import GatewayRequest
from apps.ai.providers import (
    ProviderError,
    ProviderRequest,
    ProviderTimeout,
    ProviderUnavailable,
    get_provider,
)
from apps.ai.providers.kimi import KimiProvider
from apps.ai.testing import FakeKimi, completion, echo_task, set_budget
from apps.core.testing import ApiTestCase
from apps.tenancy.testing import make_user

KEY = "sk-synthetic-placeholder-0000"
State = GatewayRequest.State


def request(timeout=5.0):
    return ProviderRequest(
        model="synthetic-model",
        messages=[{"role": "user", "content": "<data>synthetic</data>"}],
        max_output_tokens=64,
        timeout_seconds=timeout,
    )


class KimiAdapterTests(ApiTestCase):
    def fake(self, *responses):
        server = FakeKimi(responses)
        self.addCleanup(server.close)
        return server, KimiProvider(server.url, "synthetic-model", KEY)

    def test_request_shape_and_usage(self):  # A9
        server, provider = self.fake((200, completion('{"answer": "ok"}', 12, 7), 0))
        response = provider.complete(request())
        self.assertEqual(
            (response.text, response.input_tokens, response.output_tokens),
            ('{"answer": "ok"}', 12, 7),
        )
        (sent,) = server.requests
        self.assertEqual(sent["path"], "/v1/chat/completions")
        self.assertEqual(sent["headers"]["Authorization"], f"Bearer {KEY}")
        self.assertEqual(sent["body"]["model"], "synthetic-model")
        self.assertEqual(sent["body"]["max_tokens"], 64)
        self.assertEqual(sent["body"]["temperature"], 0)
        self.assertEqual(sent["body"]["response_format"], {"type": "json_object"})

    def test_missing_or_invalid_usage_is_reported_as_unknown(self):  # A9
        _, provider = self.fake((200, completion("{}", None), 0))
        self.assertIsNone(provider.complete(request()).input_tokens)
        body = completion("{}")
        body["usage"] = {"prompt_tokens": -1, "completion_tokens": True}
        _, provider = self.fake((200, body, 0))
        response = provider.complete(request())
        self.assertEqual((response.input_tokens, response.output_tokens), (None, None))

    def test_rate_limits_and_server_errors_are_not_retried(self):  # A9, review finding 3
        for status in (429, 500, 502, 503):
            with self.subTest(status=status):
                server, provider = self.fake(
                    (status, {"error": "busy"}, 0), (200, completion("{}"), 0)
                )
                with self.assertRaises(ProviderUnavailable) as ctx:
                    provider.complete(request())
                self.assertEqual(str(ctx.exception), f"http_{status}")
                self.assertEqual(len(server.requests), 1)

    def test_client_errors_are_not_retried(self):  # A9
        server, provider = self.fake((400, {"error": {"message": f"bad key {KEY}"}}, 0))
        with self.assertRaises(ProviderError) as ctx:
            provider.complete(request())
        self.assertEqual(str(ctx.exception), "http_400")  # body discarded
        self.assertEqual(len(server.requests), 1)

    def test_malformed_and_oversized_responses(self):  # A9
        for label, payload in {
            "not json": b"<html>gateway</html>",
            "no choices": {"id": "x"},
            "null content": completion(None),
        }.items():
            with self.subTest(label):
                _, provider = self.fake((200, payload, 0))
                with self.assertRaises(ProviderError) as ctx:
                    provider.complete(request())
                self.assertEqual(str(ctx.exception), "malformed_response")
        with override_settings(AI_MAX_RESPONSE_BYTES=1000):
            _, provider = self.fake((200, completion("x" * 2000), 0))
            with self.assertRaises(ProviderError) as ctx:
                provider.complete(request())
            self.assertEqual(str(ctx.exception), "response_too_large")

    def test_deadline_is_enforced(self):  # A8
        server, provider = self.fake((200, completion("{}"), 3))
        with self.assertRaises(ProviderTimeout):
            provider.complete(request(timeout=1.0))
        self.assertEqual(len(server.requests), 1)  # a timeout is never retried

    def test_unreachable_provider_is_unavailable(self):
        provider = KimiProvider("http://127.0.0.1:9/v1", "synthetic-model", KEY)
        with self.assertRaises(ProviderUnavailable):
            provider.complete(request(timeout=2.0))

    def test_key_is_not_exposed_by_the_object(self):  # A10
        provider = KimiProvider("http://127.0.0.1:9/v1", "m", KEY)
        self.assertNotIn(KEY, repr(provider))
        self.assertNotIn(KEY, str(vars(provider).get("base_url")))
        self.assertNotIn("api_key", repr(provider))


class KimiThroughGatewayTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        task = registry.register(echo_task(timeout_seconds=1))
        self.addCleanup(registry.unregister, task.name)
        self.user = make_user("cand@example.test", candidate=True)
        set_budget("platform", 1_000_000)
        set_budget("user", 100_000, user=self.user)

    def gateway_settings(self, server):
        return override_settings(
            AI_PROVIDER="kimi",
            AI_GATEWAY_ENABLED=True,
            AI_KIMI_BASE_URL=server.url,
            AI_KIMI_MODEL="synthetic-model",
            AI_KIMI_API_KEY=KEY,
        )

    def test_configured_kimi_provider_end_to_end(self):
        server = FakeKimi([(200, completion('{"answer": "ok"}'), 0)])
        self.addCleanup(server.close)
        with self.gateway_settings(server):
            self.assertIsInstance(get_provider(), KimiProvider)
            result = gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.user)
        self.assertEqual(result.output, {"answer": "ok"})
        row = GatewayRequest.objects.get(pk=result.request_id)
        self.assertEqual(
            (row.provider, row.model, row.charged_tokens), ("kimi", "synthetic-model", 19)
        )

    def test_timeout_through_the_gateway(self):  # A8
        server = FakeKimi([(200, completion('{"answer": "late"}'), 3)])
        self.addCleanup(server.close)
        with self.gateway_settings(server), self.assertRaises(gateway.GatewayTimeout) as ctx:
            gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.user)
        row = GatewayRequest.objects.get(pk=ctx.exception.request_id)
        self.assertEqual((row.state, row.error_code), (State.TIMEOUT, "ai_timeout"))
        self.assertLess(row.latency_ms, 2500)

    def test_an_unfunded_retry_never_reaches_the_provider(self):  # review finding 3
        """A budget for exactly one call: a failed or timed-out attempt is charged in
        full, the adapter makes no second attempt, and a new call is refused before
        the provider."""
        estimate = gateway.estimate_tokens(echo_task().build_messages({"text": "synthetic"}), 100)
        # (first response, task timeout): the 429 and 5xx cases leave most of the
        # deadline unused, so an adapter that retried within it would send a second
        # request here.
        for label, (first, timeout) in {
            "timeout": ((200, completion('{"answer": "late"}'), 3), 1),
            "server error": ((503, {"error": "busy"}, 0), 5),
            "rate limited": ((429, {"error": "slow down"}, 0), 5),
        }.items():
            with self.subTest(label):
                registry.register(echo_task(timeout_seconds=timeout))
                GatewayRequest.objects.all().delete()
                budget = set_budget("user", estimate, user=self.user)
                server = FakeKimi([first, (200, completion('{"answer": "retry"}'), 0)])
                self.addCleanup(server.close)
                with self.gateway_settings(server):
                    with self.assertRaises(gateway.GatewayError) as ctx:
                        gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.user)
                    self.assertEqual(len(server.requests), 1)  # no automatic retry
                    row = GatewayRequest.objects.get(pk=ctx.exception.request_id)
                    self.assertEqual(row.charged_tokens, estimate)  # ambiguous: charged in full
                    budget.refresh_from_db()
                    self.assertEqual((budget.used_tokens, budget.reserved_tokens), (estimate, 0))
                    with self.assertRaises(gateway.BudgetExceeded):
                        gateway.run("synthetic.echo", {"text": "synthetic"}, actor=self.user)
                self.assertEqual(len(server.requests), 1)  # the retry was never sent

    def test_key_never_reaches_ledger_logs_errors_or_results(self):  # A10
        outcomes = [
            (200, completion('{"answer": "ok"}'), 0),
            (401, {"error": {"message": f"invalid key {KEY}"}}, 0),
            (200, completion(f'{{"answer": "{KEY}"[0]}}'), 0),  # malformed output
        ]
        server = FakeKimi(outcomes)
        self.addCleanup(server.close)
        seen = []
        with self.gateway_settings(server), self.assertLogs("apps.ai", "INFO") as logs:
            for _ in outcomes:
                try:
                    seen.append(gateway.run("synthetic.echo", {"text": "s"}, actor=self.user))
                except gateway.GatewayError as exc:
                    seen.append(exc)
                    self.assertNotIn(KEY, repr(exc.__cause__) + repr(exc.__context__))
        self.assertEqual(
            [type(x).__name__ for x in seen],
            ["Result", "GatewayProviderUnavailable", "InvalidOutput"],
        )
        for value in seen:
            self.assertNotIn(KEY, repr(value) + str(value))
        self.assertNotIn(KEY, "\n".join(logs.output))
        ledger = json.dumps(list(GatewayRequest.objects.values()), default=str)
        self.assertNotIn(KEY, ledger)
        self.assertNotIn("sk-synthetic", ledger)
