"""Extension points that let later apps add to identity without a reverse import.

Apps depend in one direction (core <- audit <- identity <- tenancy <- administration).
Identity owns ``/me`` and the MFA flow, but organization membership belongs to
tenancy. Tenancy registers a provider at startup that answers "is this user a
member?" and contributes its fields to ``Me``.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class AccessProvider:
    # True when the user's state makes them privileged (requires MFA).
    is_privileged: Callable[[object], bool]
    # Extra ``Me`` fields and ``access`` flags for the current request.
    me_fields: Callable[[object], dict]
    access_flags: Callable[[object], dict]
    # Called after the session is MFA-verified (e.g. auto-select an organization).
    on_mfa_verified: Callable[[object], None]


_providers: list[AccessProvider] = []


def register(provider: AccessProvider) -> None:
    _providers.append(provider)


def providers() -> tuple[AccessProvider, ...]:
    return tuple(_providers)
