"""Gateway task registry. Package 2B registers no product task: each AI feature
brings its own task, prompt version and schemas with its package approval."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass

from django.conf import settings


@dataclass(frozen=True)
class Task:
    name: str
    version: str
    prompt_version: str
    input_serializer: type
    output_serializer: type
    # Returns chat messages. Inputs must be placed as delimited data in a user message,
    # never concatenated into the system instructions.
    build_messages: Callable[[dict], list[dict]]
    max_output_tokens: int = 1024
    timeout_seconds: float = 30
    max_output_chars: int = 20_000
    enabled: bool = True
    # Package 6C: the feature name shown on the admin usage dashboard.
    label: str = ""

    def __post_init__(self):
        if not 0 < self.timeout_seconds <= settings.AI_MAX_TASK_TIMEOUT_SECONDS:
            raise ValueError("timeout_seconds must be within the gateway maximum.")


_tasks: dict[str, Task] = {}


def register(task: Task) -> Task:
    _tasks[task.name] = task
    return task


def unregister(name: str) -> None:
    _tasks.pop(name, None)


def get(name: str) -> Task | None:
    return _tasks.get(name)


def all_tasks() -> list[Task]:
    return sorted(_tasks.values(), key=lambda task: task.name)
