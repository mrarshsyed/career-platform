"""Renderers for each email kind. Apps register theirs in ``AppConfig.ready``.

A renderer receives the outbox row, re-checks the recipient rules against current
state, and returns the subject and body, or raises ``Skip`` to end the message
without sending it.
"""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class Rendered:
    subject: str
    body: str


class Skip(Exception):
    """End the message without sending it. ``state`` is ``superseded`` or ``expired``;
    ``reason`` is a short code for logs (never personal data)."""

    def __init__(self, state: str, reason: str):
        super().__init__(reason)
        self.state = state
        self.reason = reason


_renderers: dict[str, Callable] = {}


def register(kind: str, renderer: Callable) -> None:
    _renderers[kind] = renderer


def render(message) -> Rendered:
    try:
        renderer = _renderers[message.kind]
    except KeyError as exc:
        raise LookupError(f"No renderer registered for {message.kind!r}") from exc
    return renderer(message)
