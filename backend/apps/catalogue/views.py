"""Catalogue administration API (Package 6B, docs/package-6b/API_V1.md).

Every route needs an active platform admin, MFA verified in the session and the
``manage_catalogue`` grant, re-read on every request (``HasPlatformPermission``,
DEC-6B-2). Writes recheck the grant inside their transaction under ``FOR UPDATE`` on
the admin's own user row, the lock the operator grant commands take (the 6A pattern),
so a removal and a write cannot interleave. A write refused for a missing grant is
audited (``catalogue.access_denied``); refused reads are not.
"""

from __future__ import annotations

from django.db import transaction
from django.http import Http404
from rest_framework import serializers, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.models import AuditEvent
from apps.audit.services import record
from apps.identity.models import PlatformPermissionGrant, User
from apps.identity.permissions import HasPlatformPermission, permission_denied
from apps.identity.serializers import StrictSerializer, validated

from . import services
from .models import (
    MAX_ALIASES,
    NAME_MAX,
    TEXT_MAX,
    Occupation,
    OccupationSkillLink,
    Skill,
    Status,
)
from .services import TERM_MODELS
from .terms import normalize

MANAGE = PlatformPermissionGrant.Permission.MANAGE_CATALOGUE
MAX_ROWS = 500
MAX_HISTORY = 100
KINDS = {"occupations": Occupation, "skills": Skill}
STATUSES = [s.value for s in Status]


# --- request bodies -----------------------------------------------------------------


def _name_field(**kwargs):
    return serializers.CharField(max_length=NAME_MAX, **kwargs)


class EntryCreateInput(StrictSerializer):
    name = _name_field()
    aliases = serializers.ListField(
        child=_name_field(), max_length=MAX_ALIASES, required=False, default=list
    )
    description = serializers.CharField(
        max_length=TEXT_MAX, allow_blank=True, required=False, default="", trim_whitespace=False
    )


class EntryPatchInput(StrictSerializer):
    revision = serializers.IntegerField(min_value=1)
    name = _name_field(required=False)
    aliases = serializers.ListField(child=_name_field(), max_length=MAX_ALIASES, required=False)
    description = serializers.CharField(
        max_length=TEXT_MAX, allow_blank=True, required=False, trim_whitespace=False
    )


class RevisionInput(StrictSerializer):
    revision = serializers.IntegerField(min_value=1)


class LinkCreateInput(StrictSerializer):
    occupation_id = serializers.UUIDField()
    skill_id = serializers.UUIDField()
    basis = serializers.CharField(
        max_length=TEXT_MAX, allow_blank=True, required=False, default="", trim_whitespace=False
    )


class LinkPatchInput(StrictSerializer):
    revision = serializers.IntegerField(min_value=1)
    basis = serializers.CharField(max_length=TEXT_MAX, allow_blank=True, trim_whitespace=False)


# --- responses ----------------------------------------------------------------------


def _person(user) -> dict | None:
    return {"id": str(user.id), "full_name": user.full_name} if user else None


def _when(value) -> str | None:
    return value.isoformat() if value else None


def _reviewed(obj) -> dict:
    return {
        "id": str(obj.id),
        "status": obj.status,
        "revision": obj.revision,
        "created_at": _when(obj.created_at),
        "created_by": _person(obj.created_by),
        "updated_at": _when(obj.updated_at),
        "updated_by": _person(obj.updated_by),
        "approved_at": _when(obj.approved_at),
        "approved_by": _person(obj.approved_by),
        "retired_at": _when(obj.retired_at),
        "retired_by": _person(obj.retired_by),
    }


PEOPLE = ("created_by", "updated_by", "approved_by", "retired_by")


def entry_body(entry) -> dict:
    return {
        **_reviewed(entry),
        "kind": services.KIND_NAMES[type(entry)],
        "name": entry.name,
        "aliases": services.aliases_of(entry),
        "description": entry.description,
    }


def _end(entry) -> dict:
    return {"id": str(entry.id), "name": entry.name, "status": entry.status}


def link_body(link) -> dict:
    return {
        **_reviewed(link),
        "occupation": _end(link.occupation),
        "skill": _end(link.skill),
        "basis": link.basis,
    }


def _links():
    return OccupationSkillLink.objects.select_related("occupation", "skill", *PEOPLE)


def history(obj) -> list[dict]:
    """Audit events about this record, newest first (DEC-6B-7)."""
    events = (
        AuditEvent.objects.filter(
            event_type__startswith="catalogue.", metadata__entry_id=str(obj.pk)
        )
        .select_related("actor")
        .order_by("-created_at")[:MAX_HISTORY]
    )
    return [
        {
            "event": e.event_type.rsplit(".", 1)[-1],
            "at": _when(e.created_at),
            "actor": _person(e.actor),
            "from_status": e.metadata.get("from_status"),
            "to_status": e.metadata.get("to_status"),
            "changes": e.metadata.get("changes", {}),
            "reason": e.metadata.get("reason"),
        }
        for e in events
    ]


def _entry_response(model, pk, http_status=status.HTTP_200_OK, *, detail=False) -> Response:
    entry = model.objects.select_related(*PEOPLE).prefetch_related("terms").filter(pk=pk).first()
    if entry is None:
        raise Http404
    body = entry_body(entry)
    if detail:
        field = "occupation" if model is Occupation else "skill"
        body["links"] = [
            link_body(link)
            for link in _links().filter(**{field: entry}).order_by("status", "created_at")
        ]
        body["history"] = history(entry)
    return Response(body, status=http_status)


def _link_response(pk, http_status=status.HTTP_200_OK, *, detail=False) -> Response:
    link = _links().filter(pk=pk).first()
    if link is None:
        raise Http404
    body = link_body(link)
    if detail:
        body["history"] = history(link)
    return Response(body, status=http_status)


# --- base view ----------------------------------------------------------------------


class CatalogueView(APIView):
    permission_classes = [IsAuthenticated, HasPlatformPermission]
    platform_permission = MANAGE

    def permission_refused(self, request):
        """Audit a write refused for a missing grant (DEC-6B-2); reads are not audited."""
        if request.method not in ("GET", "HEAD", "OPTIONS"):
            record(
                "catalogue.access_denied",
                "denied",
                actor=request.user,
                metadata={"reason": "permission"},
            )

    def write(self, request, operation):
        """Run ``operation(actor)`` in one transaction after rechecking the grant under
        the admin's user-row lock (the lock order: user, then catalogue rows)."""
        with transaction.atomic():
            actor = User.objects.select_for_update().filter(pk=request.user.pk).first()
            granted = (
                actor is not None
                and actor.is_active
                and actor.is_platform_admin
                and PlatformPermissionGrant.objects.filter(user=actor, permission=MANAGE).exists()
            )
            if granted:
                return operation(actor)
        # Removed and committed before this write took the lock: nothing changed.
        self.permission_refused(request)
        raise permission_denied()

    def kind_model(self):
        model = KINDS.get(self.kwargs.get("kind"))
        if model is None:
            raise Http404
        return model


def _status_filter(request) -> list[str]:
    """``status`` is one status or a comma-separated list (``draft,approved`` excludes
    retired records). Applied in the query, before the row limit."""
    raw = request.query_params.get("status") or ""
    values = [v.strip() for v in raw.split(",") if v.strip()]
    if any(v not in STATUSES for v in values):
        raise services.invalid("status", "Unknown status.")
    return values


def _limit(request) -> int:
    raw = request.query_params.get("limit")
    if raw is None or raw == "":
        return MAX_ROWS
    try:
        value = int(raw)
    except ValueError as exc:
        raise services.invalid("limit", f"Enter a number from 1 to {MAX_ROWS}.") from exc
    if not 1 <= value <= MAX_ROWS:
        raise services.invalid("limit", f"Enter a number from 1 to {MAX_ROWS}.")
    return value


ENTRY_ORDER = {"updated": ("-updated_at", "id"), "name": ("name", "id")}


# --- entries ------------------------------------------------------------------------


class EntryListView(CatalogueView):
    def get(self, request, kind):
        model = self.kind_model()
        rows = model.objects.select_related(*PEOPLE).prefetch_related("terms")
        # Every filter runs in the database before the limit, so an older matching
        # entry is never cut off by newer non-matching ones (review fix).
        wanted = _status_filter(request)
        if wanted:
            rows = rows.filter(status__in=wanted)
        query = normalize(request.query_params.get("q", ""))
        if query:
            # Name or alias: both are terms of the entry.
            rows = rows.filter(
                pk__in=TERM_MODELS[model]
                .objects.filter(normalized__contains=query)
                .values("entry_id")
            )
        order = ENTRY_ORDER.get(request.query_params.get("order") or "updated")
        if order is None:
            raise services.invalid("order", "Use updated or name.")
        limit = _limit(request)
        rows = list(rows.order_by(*order)[: limit + 1])
        return Response(
            {"items": [entry_body(e) for e in rows[:limit]], "truncated": len(rows) > limit}
        )

    def post(self, request, kind):
        model = self.kind_model()
        data = validated(EntryCreateInput, request)
        entry = self.write(
            request,
            lambda actor: services.create_entry(
                model,
                actor,
                name=data["name"],
                aliases=data["aliases"],
                description=data["description"],
            ),
        )
        return _entry_response(model, entry.pk, status.HTTP_201_CREATED)


class EntryDetailView(CatalogueView):
    def get(self, request, kind, entry_id):
        return _entry_response(self.kind_model(), entry_id, detail=True)

    def patch(self, request, kind, entry_id):
        model = self.kind_model()
        data = dict(validated(EntryPatchInput, request))
        revision = data.pop("revision")
        self.write(
            request,
            lambda actor: services.update_entry(model, actor, entry_id, revision=revision, **data),
        )
        return _entry_response(model, entry_id, detail=True)


class EntryActionView(CatalogueView):
    ACTIONS = {"approve": services.approve_entry, "retire": services.retire_entry}

    def post(self, request, kind, entry_id, action):
        model = self.kind_model()
        operation = self.ACTIONS.get(action)
        if operation is None:
            raise Http404
        revision = validated(RevisionInput, request)["revision"]
        self.write(request, lambda actor: operation(model, actor, entry_id, revision=revision))
        return _entry_response(model, entry_id, detail=True)


# --- links --------------------------------------------------------------------------


class LinkListView(CatalogueView):
    def get(self, request):
        links = _links()
        for param in ("occupation_id", "skill_id"):
            value = request.query_params.get(param)
            if value:
                try:
                    value = serializers.UUIDField().to_internal_value(value)
                except serializers.ValidationError as exc:
                    raise services.invalid(param, "Enter a valid ID.") from exc
                links = links.filter(**{param: value})
        wanted = _status_filter(request)
        if wanted:
            links = links.filter(status__in=wanted)
        rows = list(links.order_by("-updated_at", "id")[: MAX_ROWS + 1])
        items = [link_body(link) for link in rows[:MAX_ROWS]]
        return Response({"items": items, "truncated": len(rows) > MAX_ROWS})

    def post(self, request):
        data = validated(LinkCreateInput, request)
        link = self.write(
            request,
            lambda actor: services.create_link(
                actor,
                occupation_id=data["occupation_id"],
                skill_id=data["skill_id"],
                basis=data["basis"],
            ),
        )
        return _link_response(link.pk, status.HTTP_201_CREATED)


class LinkDetailView(CatalogueView):
    def get(self, request, link_id):
        return _link_response(link_id, detail=True)

    def patch(self, request, link_id):
        data = validated(LinkPatchInput, request)
        self.write(
            request,
            lambda actor: services.update_link(
                actor, link_id, revision=data["revision"], basis=data["basis"]
            ),
        )
        return _link_response(link_id, detail=True)


class LinkActionView(CatalogueView):
    ACTIONS = {"approve": services.approve_link, "retire": services.retire_link}

    def post(self, request, link_id, action):
        operation = self.ACTIONS.get(action)
        if operation is None:
            raise Http404
        revision = validated(RevisionInput, request)["revision"]
        self.write(request, lambda actor: operation(actor, link_id, revision=revision))
        return _link_response(link_id, detail=True)
