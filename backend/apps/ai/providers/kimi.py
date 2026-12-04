"""Kimi adapter: the OpenAI-compatible chat completions endpoint over urllib3.

The API key is used only in the Authorization header of requests to the configured
base URL. It never appears in exceptions, logs, ``repr`` or return values; error
bodies from the provider are discarded, and only HTTP status codes are reported.
"""

from __future__ import annotations

import json
import time

import urllib3
from django.conf import settings
from urllib3.exceptions import HTTPError, NewConnectionError, ReadTimeoutError
from urllib3.exceptions import TimeoutError as Urllib3Timeout

from . import (
    ProviderError,
    ProviderRequest,
    ProviderResponse,
    ProviderTimeout,
    ProviderUnavailable,
)

MAX_ATTEMPTS = 2
MIN_RETRY_BUDGET = 1.0  # seconds left in the deadline needed to try again


class KimiProvider:
    name = "kimi"

    def __init__(self, base_url: str, model: str, api_key: str):
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.__api_key = api_key  # name-mangled; never part of repr or vars() output
        self._http = urllib3.PoolManager(retries=False)

    def __repr__(self) -> str:
        return f"KimiProvider(base_url={self.base_url!r}, model={self.model!r})"

    def complete(self, request: ProviderRequest) -> ProviderResponse:
        deadline = time.monotonic() + request.timeout_seconds
        body = {
            "model": request.model or self.model,
            "messages": request.messages,
            "max_tokens": request.max_output_tokens,
            "temperature": 0,
        }
        if request.json_mode:
            body["response_format"] = {"type": "json_object"}
        payload = json.dumps(body).encode()
        last: Exception | None = None
        for _attempt in range(MAX_ATTEMPTS):
            remaining = deadline - time.monotonic()
            if remaining <= 0 or (last is not None and remaining < MIN_RETRY_BUDGET):
                break
            try:
                return self._attempt(payload, remaining)
            except (ProviderTimeout, ProviderUnavailable) as exc:
                last = exc
        if isinstance(last, ProviderUnavailable):
            raise last
        raise ProviderTimeout("timeout")

    def _attempt(self, payload: bytes, remaining: float) -> ProviderResponse:
        try:
            response = self._http.request(
                "POST",
                f"{self.base_url}/chat/completions",
                body=payload,
                headers={
                    "Authorization": f"Bearer {self.__api_key}",
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                },
                timeout=urllib3.Timeout(connect=min(5.0, remaining), read=remaining),
                preload_content=False,
                redirect=False,
            )
        except NewConnectionError:  # subclasses the timeout errors in urllib3 2
            raise ProviderUnavailable("connection_error") from None
        except (ReadTimeoutError, Urllib3Timeout):
            raise ProviderTimeout("timeout") from None
        except HTTPError:
            raise ProviderUnavailable("connection_error") from None
        try:
            raw = response.read(settings.AI_MAX_RESPONSE_BYTES + 1, decode_content=True)
        except (ReadTimeoutError, Urllib3Timeout):
            raise ProviderTimeout("timeout") from None
        except HTTPError:
            raise ProviderUnavailable("connection_error") from None
        finally:
            response.release_conn()
        status = response.status
        if status == 429 or status >= 500:
            raise ProviderUnavailable(f"http_{status}")
        if status != 200:
            raise ProviderError(f"http_{status}")
        if len(raw) > settings.AI_MAX_RESPONSE_BYTES:
            raise ProviderError("response_too_large")
        return self._parse(raw)

    def _parse(self, raw: bytes) -> ProviderResponse:
        try:
            data = json.loads(raw)
            content = data["choices"][0]["message"]["content"]
            if not isinstance(content, str):
                raise TypeError
        except (ValueError, KeyError, IndexError, TypeError):
            raise ProviderError("malformed_response") from None
        usage = data.get("usage") if isinstance(data.get("usage"), dict) else {}
        return ProviderResponse(
            text=content,
            input_tokens=_count(usage.get("prompt_tokens")),
            output_tokens=_count(usage.get("completion_tokens")),
            model=str(data.get("model", ""))[:100],
        )


def _count(value) -> int | None:
    return value if isinstance(value, int) and not isinstance(value, bool) and value >= 0 else None
