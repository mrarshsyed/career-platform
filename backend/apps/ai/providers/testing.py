"""Scripted provider for development and tests (refused at startup when deployed).
Records every call so tests can assert whether, and how often, a provider was used."""

from __future__ import annotations

import threading
import time

from . import ProviderRequest, ProviderResponse


class TestProvider:
    name = "test"
    model = "test-model"

    def __init__(self):
        self._lock = threading.Lock()
        self.reset()

    def reset(self):
        with self._lock:
            self.calls: list[ProviderRequest] = []
            self._script: list = []
            self.default = ProviderResponse('{"answer": "synthetic"}', 10, 5, self.model)
            self.delay = 0.0

    def script(self, *responses):
        """Each item is a ProviderResponse, an exception instance to raise, or a str
        (returned as text with usage 10/5)."""
        with self._lock:
            self._script.extend(responses)

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        with self._lock:
            self.calls.append(request)
            item = self._script.pop(0) if self._script else self.default
        if self.delay:
            time.sleep(self.delay)
        if isinstance(item, Exception):
            raise item
        if isinstance(item, str):
            return ProviderResponse(item, 10, 5, self.model)
        return item

    def __repr__(self) -> str:
        return "TestProvider()"


test_provider = TestProvider()
