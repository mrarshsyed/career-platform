"""Checkpoint 3 with real transactions: concurrent reservations never overspend (A5)."""

from __future__ import annotations

import threading

from django.db import connections
from django.test import override_settings

from apps.ai import gateway, registry
from apps.ai.models import Budget, GatewayControl, GatewayRequest
from apps.ai.providers import ProviderResponse
from apps.ai.providers.testing import test_provider
from apps.ai.testing import echo_task, set_budget
from apps.core.testing import TruncatingTestCase
from apps.tenancy.testing import make_user

WORKERS = 8
CALLS_EACH = 3


@override_settings(AI_PROVIDER="test", AI_GATEWAY_ENABLED=True)
class ConcurrentBudgetTests(TruncatingTestCase):
    def setUp(self):
        super().setUp()
        test_provider.reset()
        self.addCleanup(test_provider.reset)
        # The emergency switch row comes from a data migration; an earlier truncating
        # test case in the same run may have removed it.
        GatewayControl.objects.get_or_create(pk=1, defaults={"enabled": True})
        task = registry.register(echo_task())
        self.addCleanup(registry.unregister, task.name)

    def test_concurrent_requests_never_exceed_the_budget(self):  # A5
        user = make_user("cand@example.test", candidate=True)
        estimate = gateway.estimate_tokens(echo_task().build_messages({"text": "s"}), 100)
        allowed = 5
        set_budget("platform", 1_000_000)
        set_budget("user", estimate * allowed + estimate // 2, user=user)
        # No usage reported: each success is charged its full reservation.
        test_provider.default = ProviderResponse('{"answer": "x"}', None, None)
        test_provider.delay = 0.05
        barrier = threading.Barrier(WORKERS)
        outcomes = []
        lock = threading.Lock()

        def worker():
            try:
                barrier.wait()
                for _ in range(CALLS_EACH):
                    try:
                        gateway.run("synthetic.echo", {"text": "s"}, actor=user)
                        result = "ok"
                    except gateway.BudgetExceeded:
                        result = "budget"
                    with lock:
                        outcomes.append(result)
            finally:
                connections.close_all()

        threads = [threading.Thread(target=worker) for _ in range(WORKERS)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join(60)

        self.assertEqual(outcomes.count("ok"), allowed)
        self.assertEqual(outcomes.count("budget"), WORKERS * CALLS_EACH - allowed)
        self.assertEqual(len(test_provider.calls), allowed)
        budget = Budget.objects.get(scope="user")
        self.assertEqual((budget.used_tokens, budget.reserved_tokens), (estimate * allowed, 0))
        self.assertLessEqual(budget.used_tokens, budget.limit_tokens)
        self.assertEqual(
            GatewayRequest.objects.filter(state=GatewayRequest.State.SUCCEEDED).count(), allowed
        )
