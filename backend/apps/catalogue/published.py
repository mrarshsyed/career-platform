"""Read interface for approved catalogue data (Package 6B, DEC-6B-9).

Returns only approved occupations and skills, and only approved links whose occupation
and skill are both approved. Draft and retired records never appear here; authorized
admins review them through ``/admin/catalogue``. Not wired to any consumer yet:
Career Intelligence and the employer job form are a separate checkpoint, and the
production career-path gate (IMP-086) is unchanged.
"""

from __future__ import annotations

from dataclasses import dataclass
from uuid import UUID

from django.db.models import Prefetch

from .models import Occupation, OccupationSkillLink, Skill, Status
from .services import TERM_MODELS
from .terms import normalize


@dataclass(frozen=True)
class PublishedEntry:
    id: UUID
    name: str
    aliases: tuple[str, ...]
    description: str


@dataclass(frozen=True)
class PublishedLink:
    id: UUID
    occupation_id: UUID
    skill_id: UUID
    basis: str


def _entries(model) -> list[PublishedEntry]:
    term_model = TERM_MODELS[model]
    rows = (
        model.objects.filter(status=Status.APPROVED)
        .prefetch_related(
            Prefetch("terms", queryset=term_model.objects.filter(is_primary=False).order_by("pk"))
        )
        .order_by("name", "id")
    )
    return [
        PublishedEntry(
            id=row.id,
            name=row.name,
            aliases=tuple(t.label for t in row.terms.all()),
            description=row.description,
        )
        for row in rows
    ]


def approved_occupations() -> list[PublishedEntry]:
    return _entries(Occupation)


def approved_skills() -> list[PublishedEntry]:
    return _entries(Skill)


def approved_links(occupation_id: UUID | str | None = None) -> list[PublishedLink]:
    links = OccupationSkillLink.objects.filter(
        status=Status.APPROVED,
        occupation__status=Status.APPROVED,
        skill__status=Status.APPROVED,
    )
    if occupation_id is not None:
        links = links.filter(occupation_id=occupation_id)
    return [
        PublishedLink(
            id=link.id,
            occupation_id=link.occupation_id,
            skill_id=link.skill_id,
            basis=link.basis,
        )
        for link in links.order_by("occupation_id", "skill__name", "id").select_related("skill")
    ]


def _resolve(model, term: str) -> PublishedEntry | None:
    key = normalize(term or "")
    if not key:
        return None
    match = (
        TERM_MODELS[model]
        .objects.filter(live=True, normalized=key, entry__status=Status.APPROVED)
        .select_related("entry")
        .first()
    )
    if match is None:
        return None
    entry = match.entry
    aliases = tuple(
        t.label
        for t in TERM_MODELS[model].objects.filter(entry=entry, is_primary=False).order_by("pk")
    )
    return PublishedEntry(
        id=entry.id, name=entry.name, aliases=aliases, description=entry.description
    )


def resolve_occupation(term: str) -> PublishedEntry | None:
    """The approved occupation whose name or alias matches ``term`` (normalized), if any.
    At most one can match (DEC-6B-4)."""
    return _resolve(Occupation, term)


def resolve_skill(term: str) -> PublishedEntry | None:
    return _resolve(Skill, term)
