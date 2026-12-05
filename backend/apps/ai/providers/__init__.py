"""Provider interface and selection (docs/package-2b/AI_GATEWAY.md)."""

from __future__ import annotations

from dataclasses import dataclass, field

from django.conf import settings


class ProviderFailure(Exception):
    """Base class. Messages are short codes, never response bodies or credentials."""


class ProviderTimeout(ProviderFailure):
    pass


class ProviderUnavailable(ProviderFailure):
    """Retryable: connection errors, 429 and 5xx."""


class ProviderError(ProviderFailure):
    """Not retryable: other 4xx, malformed responses."""


@dataclass(frozen=True)
class ProviderRequest:
    model: str
    messages: list[dict]
    max_output_tokens: int
    timeout_seconds: float
    json_mode: bool = True


@dataclass(frozen=True)
class ProviderResponse:
    text: str
    input_tokens: int | None = None
    output_tokens: int | None = None
    model: str = ""
    extra: dict = field(default_factory=dict)


def get_provider():
    """The configured provider, or None when the gateway is configured off."""
    if settings.AI_PROVIDER == "test":
        from .testing import test_provider

        return test_provider
    if settings.AI_PROVIDER == "kimi":
        from .kimi import KimiProvider

        return KimiProvider(
            settings.AI_KIMI_BASE_URL, settings.AI_KIMI_MODEL, settings.AI_KIMI_API_KEY
        )
    return None
