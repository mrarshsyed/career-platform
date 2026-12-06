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
        # Package 3: CV documents, extraction and generated versions (IDs, states,
        # codes and counts only; never names, CV text or profile values).
        "document_id",
        "job_id",
        "draft_id",
        "attempt",
        "error_code",
        "applied",
        "skipped",
        "replaced",
        "version_id",
        "format",
        "profile_revision",
        # Package 5B: applications (IDs, states and revisions only; never profile values).
        "application_id",
        # Package 5C: pipeline status changes (never note text).
        "from_status",
        "to_status",
        # Package 6A: named platform permission grants.
        "permission",
        # Package 6B: catalogue master data (catalogue IDs only; never candidate data).
        "entry_type",
        "entry_id",
        "occupation_id",
        "skill_id",
        # Package 6C: AI controls (a budget month as YYYY-MM; never prompts or content).
        "period",
        # Package 6D: job moderation holds (never candidate or application data).
        "hold_id",
        "visible",
        # Launch preparation, employer self-signup (LP-6): verification request IDs only;
        # never the website, licence number or contact details.
        "request_id",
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
