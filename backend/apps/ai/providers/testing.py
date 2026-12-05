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
        # Deterministic answers for registered tasks (for example cv.extract over the
        # synthetic CV fixtures), so a separate worker process gets useful output in
        # development and full-stack tests. Survive reset(); scripted items win.
        self._responders: dict = {}
        self.reset()

    def add_responder(self, key: str, responder) -> None:
        """``responder(request)`` returns response text, or None when the request is
        not one it answers."""
        with self._lock:
            self._responders[key] = responder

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
            responders = list(self._responders.values())
            item = self._script.pop(0) if self._script else None
        if item is None:
            answers = (responder(request) for responder in responders)
            item = next((answer for answer in answers if answer is not None), self.default)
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
