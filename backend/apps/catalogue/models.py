"""Occupation and skill master data (Package 6B, docs/package-6b/README.md).

Entries and links have stable UUIDs (DEC-6B-3) and are never hard-deleted. Names and
aliases are stored as terms; a normalized term belongs to at most one live (draft or
approved) entry of a kind, enforced by a partial unique index (DEC-6B-4). Nothing
here relates to candidate, employer or application data (DEC-6B-10)."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q
from django.utils import timezone

NAME_MAX = 120
TEXT_MAX = 1000
MAX_ALIASES = 20


class Status(models.TextChoices):
    DRAFT = "draft", "Draft"
    APPROVED = "approved", "Approved"
    RETIRED = "retired", "Retired"


def _person():
    return models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )


class Reviewed(models.Model):
    """Lifecycle, revision and who-and-when fields shared by entries and links."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.DRAFT)
    revision = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(default=timezone.now)
    created_by = _person()
    updated_at = models.DateTimeField(default=timezone.now)
    updated_by = _person()
    approved_at = models.DateTimeField(null=True, blank=True)
    approved_by = _person()
    retired_at = models.DateTimeField(null=True, blank=True)
    retired_by = _person()

    class Meta:
        abstract = True


class Entry(Reviewed):
    name = models.CharField(max_length=NAME_MAX)
    description = models.TextField(blank=True, max_length=TEXT_MAX)

    class Meta:
        abstract = True

    def __str__(self) -> str:
        return self.name


class Occupation(Entry):
    KIND = "occupation"

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=["draft", "approved", "retired"]),
                name="catalogue_occupation_status_valid",
            )
        ]


class Skill(Entry):
    KIND = "skill"

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(status__in=["draft", "approved", "retired"]),
                name="catalogue_skill_status_valid",
            )
        ]


class Term(models.Model):
    """A name (``is_primary``) or alias of one entry. ``live`` is false once the entry
    is retired, releasing the term for reuse (DEC-6B-6)."""

    label = models.CharField(max_length=NAME_MAX)
    normalized = models.CharField(max_length=NAME_MAX * 2)
    is_primary = models.BooleanField(default=False)
    live = models.BooleanField(default=True)

    class Meta:
        abstract = True

    def __str__(self) -> str:
        return self.label


class OccupationTerm(Term):
    entry = models.ForeignKey(Occupation, on_delete=models.CASCADE, related_name="terms")

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["normalized"],
                condition=Q(live=True),
                name="catalogue_occupation_term_live_unique",
            )
        ]


class SkillTerm(Term):
    entry = models.ForeignKey(Skill, on_delete=models.CASCADE, related_name="terms")

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["normalized"],
                condition=Q(live=True),
                name="catalogue_skill_term_live_unique",
            )
        ]


class OccupationSkillLink(Reviewed):
    """A skill linked to an occupation, with the basis for the link (DEC-6B-8)."""

    occupation = models.ForeignKey(Occupation, on_delete=models.PROTECT, related_name="links")
    skill = models.ForeignKey(Skill, on_delete=models.PROTECT, related_name="links")
    basis = models.TextField(blank=True, max_length=TEXT_MAX)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["occupation", "skill"],
                condition=~Q(status="retired"),
                name="catalogue_link_open_unique",
            ),
            models.CheckConstraint(
                condition=Q(status__in=["draft", "approved", "retired"]),
                name="catalogue_link_status_valid",
            ),
            # An approved link always has a basis.
            models.CheckConstraint(
                condition=~Q(status="approved") | ~Q(basis=""),
                name="catalogue_link_approved_has_basis",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.occupation_id} -> {self.skill_id}"
