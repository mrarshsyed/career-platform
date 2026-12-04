"""``record()`` writes one audit event with an allow-listed metadata payload."""

from __future__ import annotations

from apps.core.middleware import current_request_id

from .models import AuditEvent

# Only these metadata keys are stored. Anything else (tokens, codes, passwords,
# session keys) is dropped before it reaches the database.
ALLOWED_METADATA = frozenset(
    {
        "reason",
        "count",
        "changes",
        "role",
        "status",
        "method",
        "source",
        "slug",
        # Package 2B: file and AI gateway events (no names, contents or prompts).
        "file_id",
        "purpose",
        "detection",
        "task",
        "scope",
        "limit",
        "enabled",
    }
)


def record(
    event_type: str,
    outcome: str,
    *,
    actor=None,
    target_user=None,
    organization=None,
    metadata: dict | None = None,
) -> AuditEvent:
    clean = {k: v for k, v in (metadata or {}).items() if k in ALLOWED_METADATA}
    return AuditEvent.objects.create(
        event_type=event_type,
        outcome=outcome,
        actor=actor,
        target_user=target_user,
        organization=organization,
        request_id=current_request_id(),
        metadata=clean,
    )
