"""Catalogue writes (Package 6B, docs/package-6b/README.md).

Every function runs inside the caller's transaction, after the caller has rechecked
the admin's ``manage_catalogue`` grant under the admin's user-row lock (DEC-6B-2).

Lock order, always: occupation, then skill, then link. Entry writes lock the entry;
retiring an entry then locks its open links; link creation and approval lock the
occupation, then the skill, then the link. So a link can never be approved against an
end that is being retired, and no two writes wait on each other in a cycle.
"""

from __future__ import annotations

from django.db import IntegrityError, transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import status

from apps.audit.services import record
from apps.core.errors import ApiError

from .models import (
    MAX_ALIASES,
    NAME_MAX,
    Occupation,
    OccupationSkillLink,
    OccupationTerm,
    Skill,
    SkillTerm,
    Status,
)
from .terms import clean_label, normalize

TERM_MODELS = {Occupation: OccupationTerm, Skill: SkillTerm}
KIND_NAMES = {Occupation: "occupation", Skill: "skill"}


# --- errors -------------------------------------------------------------------------


def invalid(field: str, message: str) -> ApiError:
    return ApiError(
        "invalid_request",
        "The request is invalid.",
        status.HTTP_400_BAD_REQUEST,
        {field: [message]},
    )


def _transition(message: str) -> ApiError:
    return ApiError("invalid_transition", message, status.HTTP_409_CONFLICT)


def _stale() -> ApiError:
    return ApiError(
        "stale_revision",
        "This record changed elsewhere. Reload to see the latest.",
        status.HTTP_409_CONFLICT,
    )


def _duplicate(model, conflicts: list[dict]) -> ApiError:
    kind = KIND_NAMES[model]
    return ApiError(
        "duplicate_name",
        f"A name or alias is already used by another {kind} that is not retired.",
        status.HTTP_409_CONFLICT,
        {"conflicts": conflicts},
    )


# --- terms --------------------------------------------------------------------------


def prepare_terms(name: str, aliases: list[str]) -> list[tuple[str, str, bool]]:
    """``(label, normalized, is_primary)`` for the name and each alias. Refuses blank
    terms and aliases that repeat the entry's own name or another alias (400)."""
    label = clean_label(name)
    key = normalize(label)
    if not key:
        raise invalid("name", "Enter a name.")
    if len(key) > NAME_MAX * 2:
        raise invalid("name", "This name is too long.")
    if len(aliases) > MAX_ALIASES:
        raise invalid("aliases", f"Enter at most {MAX_ALIASES} aliases.")
    terms = [(label, key, True)]
    seen = {key}
    for raw in aliases:
        alias = clean_label(raw)
        alias_key = normalize(alias)
        if not alias_key:
            raise invalid("aliases", "Aliases cannot be blank.")
        if len(alias_key) > NAME_MAX * 2:
            raise invalid("aliases", "An alias is too long.")
        if alias_key in seen:
            raise invalid("aliases", f"“{alias}” repeats the name or another alias.")
        seen.add(alias_key)
        terms.append((alias, alias_key, False))
    return terms


def _conflicts(model, terms, exclude_id=None) -> list[dict]:
    term_model = TERM_MODELS[model]
    clash = term_model.objects.filter(live=True, normalized__in=[t[1] for t in terms])
    if exclude_id is not None:
        clash = clash.exclude(entry_id=exclude_id)
    return [
        {
            "term": t.label,
            "id": str(t.entry_id),
            "name": t.entry.name,
            "status": t.entry.status,
        }
        for t in clash.select_related("entry").order_by("label")
    ]


def _write_terms(entry, terms) -> None:
    """Replace the entry's live terms. The partial unique index decides any race with a
    concurrent write of the same term (409, never two live owners)."""
    model = type(entry)
    term_model = TERM_MODELS[model]
    conflicts = _conflicts(model, terms, exclude_id=entry.pk)
    if conflicts:
        raise _duplicate(model, conflicts)
    try:
        with transaction.atomic():
            term_model.objects.filter(entry=entry).delete()
            term_model.objects.bulk_create(
                term_model(entry=entry, label=label, normalized=key, is_primary=primary)
                for label, key, primary in terms
            )
    except IntegrityError as exc:
        if "term_live_unique" not in str(exc):
            raise
        raise _duplicate(model, _conflicts(model, terms, exclude_id=entry.pk)) from exc


def aliases_of(entry) -> list[str]:
    return [t.label for t in sorted(entry.terms.all(), key=lambda t: t.pk) if not t.is_primary]


# --- audit --------------------------------------------------------------------------


def _audit(actor, event: str, obj, before: str | None, changes=None, **extra) -> None:
    entry_type = "link" if isinstance(obj, OccupationSkillLink) else KIND_NAMES[type(obj)]
    metadata = {
        "entry_type": entry_type,
        "entry_id": str(obj.pk),
        "from_status": before,
        "to_status": obj.status,
    }
    if changes:
        metadata["changes"] = changes
    if isinstance(obj, OccupationSkillLink):
        metadata["occupation_id"] = str(obj.occupation_id)
        metadata["skill_id"] = str(obj.skill_id)
    metadata.update(extra)
    record(f"catalogue.{entry_type}.{event}", "success", actor=actor, metadata=metadata)


def _touch(obj, actor, now) -> None:
    obj.revision += 1
    obj.updated_at = now
    obj.updated_by = actor


def _locked(model, pk):
    obj = model.objects.select_for_update().filter(pk=pk).first()
    if obj is None:
        raise Http404
    return obj


def _check_revision(obj, revision: int) -> None:
    if obj.revision != revision:
        raise _stale()


# --- entries ------------------------------------------------------------------------


def create_entry(model, actor, *, name: str, aliases: list[str], description: str):
    terms = prepare_terms(name, aliases)
    now = timezone.now()
    entry = model.objects.create(
        name=terms[0][0],
        description=description.strip(),
        created_by=actor,
        created_at=now,
        updated_by=actor,
        updated_at=now,
    )
    _write_terms(entry, terms)
    _audit(
        actor,
        "created",
        entry,
        None,
        {
            "name": [None, entry.name],
            "aliases": [None, [t[0] for t in terms[1:]]],
            "description": [None, entry.description],
        },
    )
    return entry


def update_entry(model, actor, pk, *, revision: int, **values):
    entry = _locked(model, pk)
    _check_revision(entry, revision)
    if entry.status == Status.RETIRED:
        raise _transition("Retired records cannot be edited.")
    old_aliases = aliases_of(entry)
    name = values.get("name", entry.name)
    aliases = values.get("aliases", old_aliases)
    description = values.get("description", entry.description).strip()
    terms = prepare_terms(name, aliases)
    new_aliases = [t[0] for t in terms[1:]]
    changes = {}
    if terms[0][0] != entry.name:
        changes["name"] = [entry.name, terms[0][0]]
    if new_aliases != old_aliases:
        changes["aliases"] = [old_aliases, new_aliases]
    if description != entry.description:
        changes["description"] = [entry.description, description]
    if not changes:
        return entry
    _write_terms(entry, terms)
    entry.name = terms[0][0]
    entry.description = description
    _touch(entry, actor, timezone.now())
    entry.save()
    _audit(actor, "updated", entry, entry.status, changes)
    return entry


def approve_entry(model, actor, pk, *, revision: int):
    entry = _locked(model, pk)
    _check_revision(entry, revision)
    if entry.status != Status.DRAFT:
        raise _transition("Only draft records can be approved.")
    now = timezone.now()
    entry.status = Status.APPROVED
    entry.approved_at = now
    entry.approved_by = actor
    _touch(entry, actor, now)
    entry.save()
    _audit(actor, "approved", entry, Status.DRAFT)
    return entry


def retire_entry(model, actor, pk, *, revision: int):
    """Retire the entry, release its terms and retire its open links (DEC-6B-6)."""
    entry = _locked(model, pk)
    _check_revision(entry, revision)
    if entry.status == Status.RETIRED:
        raise _transition("This record is already retired.")
    before = entry.status
    now = timezone.now()
    entry.status = Status.RETIRED
    entry.retired_at = now
    entry.retired_by = actor
    _touch(entry, actor, now)
    entry.save()
    TERM_MODELS[model].objects.filter(entry=entry).update(live=False)
    _audit(actor, "retired", entry, before)
    field = "occupation" if model is Occupation else "skill"
    open_links = (
        OccupationSkillLink.objects.select_for_update()
        .filter(**{field: entry})
        .exclude(status=Status.RETIRED)
        .order_by("created_at")
    )
    for link in open_links:
        _retire_link(link, actor, now, reason="entry_retired")
    return entry


# --- links --------------------------------------------------------------------------


def _locked_ends(occupation_id, skill_id):
    """Lock occupation, then skill (the documented order)."""
    occupation = _locked(Occupation, occupation_id)
    skill = _locked(Skill, skill_id)
    return occupation, skill


def create_link(actor, *, occupation_id, skill_id, basis: str):
    occupation, skill = _locked_ends(occupation_id, skill_id)
    if Status.RETIRED in (occupation.status, skill.status):
        raise ApiError(
            "entry_retired",
            "Retired occupations and skills cannot be linked.",
            status.HTTP_409_CONFLICT,
        )
    if (
        OccupationSkillLink.objects.filter(occupation=occupation, skill=skill)
        .exclude(status=Status.RETIRED)
        .exists()
    ):
        raise _duplicate_link()
    now = timezone.now()
    try:
        with transaction.atomic():
            link = OccupationSkillLink.objects.create(
                occupation=occupation,
                skill=skill,
                basis=basis.strip(),
                created_by=actor,
                created_at=now,
                updated_by=actor,
                updated_at=now,
            )
    except IntegrityError as exc:  # pragma: no cover - the end locks serialize creation
        raise _duplicate_link() from exc
    _audit(actor, "created", link, None, {"basis": [None, link.basis]})
    return link


def _duplicate_link() -> ApiError:
    return ApiError(
        "duplicate_link",
        "This skill is already linked to this occupation.",
        status.HTTP_409_CONFLICT,
    )


def _basis_required() -> ApiError:
    return ApiError(
        "basis_required",
        "Record the basis for this link before approving it.",
        status.HTTP_400_BAD_REQUEST,
        {"basis": ["Required for approved links."]},
    )


def update_link(actor, pk, *, revision: int, basis: str):
    link = _locked(OccupationSkillLink, pk)
    _check_revision(link, revision)
    if link.status == Status.RETIRED:
        raise _transition("Retired records cannot be edited.")
    basis = basis.strip()
    if link.status == Status.APPROVED and not basis:
        raise _basis_required()
    if basis == link.basis:
        return link
    changes = {"basis": [link.basis, basis]}
    link.basis = basis
    _touch(link, actor, timezone.now())
    link.save()
    _audit(actor, "updated", link, link.status, changes)
    return link


def approve_link(actor, pk, *, revision: int):
    current = OccupationSkillLink.objects.filter(pk=pk).first()
    if current is None:
        raise Http404
    occupation, skill = _locked_ends(current.occupation_id, current.skill_id)
    link = _locked(OccupationSkillLink, pk)
    _check_revision(link, revision)
    if link.status != Status.DRAFT:
        raise _transition("Only draft records can be approved.")
    if not link.basis.strip():
        raise _basis_required()
    if occupation.status != Status.APPROVED or skill.status != Status.APPROVED:
        raise ApiError(
            "entry_not_approved",
            "Approve the occupation and the skill before approving the link.",
            status.HTTP_409_CONFLICT,
        )
    now = timezone.now()
    link.status = Status.APPROVED
    link.approved_at = now
    link.approved_by = actor
    _touch(link, actor, now)
    link.save()
    _audit(actor, "approved", link, Status.DRAFT)
    return link


def retire_link(actor, pk, *, revision: int):
    link = _locked(OccupationSkillLink, pk)
    _check_revision(link, revision)
    if link.status == Status.RETIRED:
        raise _transition("This record is already retired.")
    return _retire_link(link, actor, timezone.now())


def _retire_link(link, actor, now, reason: str | None = None):
    before = link.status
    link.status = Status.RETIRED
    link.retired_at = now
    link.retired_by = actor
    _touch(link, actor, now)
    link.save()
    extra = {"reason": reason} if reason else {}
    _audit(actor, "retired", link, before, **extra)
    return link
