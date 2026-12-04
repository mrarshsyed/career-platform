"""Active organization and organization-scoped member endpoints (docs/package-2a/API_V1.md)."""

from __future__ import annotations

from django.db import transaction
from django.http import Http404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.identity.permissions import permission_denied
from apps.identity.serializers import validated

from . import context
from .models import Membership, Organization
from .permissions import HasActiveOrganization, IsEmployer
from .serializers import MemberUpdateSerializer, SelectOrganizationSerializer, member_body

MANAGER_ROLES = {Membership.Role.OWNER, Membership.Role.ADMIN}


def _context_body(membership) -> dict:
    if membership is None:
        return {"active_organization": None, "role": None}
    return {
        "active_organization": context.organization_body(membership.organization),
        "role": membership.role,
    }


class SessionOrganizationView(APIView):
    def get_permissions(self):
        if self.request.method == "DELETE":
            return [IsAuthenticated()]
        return [IsAuthenticated(), IsEmployer()]

    def get(self, request):
        return Response(_context_body(context.resolve_active_membership(request)))

    def put(self, request):
        data = validated(SelectOrganizationSerializer, request)
        membership = context.select(request, data["organization_id"])
        if membership is None:
            raise Http404
        return Response(_context_body(membership))

    def delete(self, request):
        context.clear(request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class OrganizationScopedView(APIView):
    permission_classes = [IsAuthenticated, IsEmployer, HasActiveOrganization]

    def scoped_members(self):
        # The only way to reach membership rows: always filtered on the active organization.
        return Membership.objects.select_related("user").filter(
            organization_id=self.request.membership.organization_id
        )


class MemberListView(OrganizationScopedView):
    def get(self, request):
        members = self.scoped_members().order_by("created_at")
        return Response(
            {
                "organization": context.organization_body(request.membership.organization),
                "members": [member_body(m) for m in members],
            }
        )


class MemberDetailView(OrganizationScopedView):
    def get(self, request, membership_id):
        member = self.scoped_members().filter(id=membership_id).first()
        if member is None:
            raise Http404
        return Response(member_body(member))

    def patch(self, request, membership_id):
        data = validated(MemberUpdateSerializer, request)
        with transaction.atomic():
            # Serialize membership changes per organization, then re-read the caller and
            # the target under the lock, so concurrent changes cannot both pass the rules.
            Organization.objects.select_for_update().get(id=request.membership.organization_id)
            caller = Membership.objects.filter(
                id=request.membership.id, status=Membership.Status.ACTIVE
            ).first()
            member = self.scoped_members().filter(id=membership_id).first()
            if member is None:
                raise Http404
            if caller is None or caller.role not in MANAGER_ROLES or member.id == caller.id:
                raise permission_denied()
            if caller.role == Membership.Role.ADMIN and (
                member.role == Membership.Role.OWNER or data.get("role") == Membership.Role.OWNER
            ):
                raise permission_denied()
            new_role = data.get("role", member.role)
            new_status = data.get("status", member.status)
            if self._removes_last_owner(member, new_role, new_status):
                raise ApiError(
                    "conflict",
                    "An organization must keep at least one active owner.",
                    status.HTTP_409_CONFLICT,
                )
            changes = {}
            if new_role != member.role:
                changes["role"] = [member.role, new_role]
            if new_status != member.status:
                changes["status"] = [member.status, new_status]
            if changes:
                member.role, member.status = new_role, new_status
                member.save(update_fields=["role", "status", "updated_at"])
                record(
                    "membership.updated",
                    "success",
                    actor=request.user,
                    target_user=member.user,
                    organization=member.organization,
                    metadata={"changes": changes},
                )
        return Response(member_body(member))

    @staticmethod
    def _removes_last_owner(member, new_role, new_status) -> bool:
        """Defence in depth: with self-changes refused and admins unable to change owners,
        the caller is always another active owner, so this cannot trigger through the API
        today. It stays as an invariant check for future flows (e.g. leaving)."""
        is_owner = (
            member.role == Membership.Role.OWNER and member.status == Membership.Status.ACTIVE
        )
        stays = new_role == Membership.Role.OWNER and new_status == Membership.Status.ACTIVE
        if not is_owner or stays:
            return False
        return not (
            Membership.objects.filter(
                organization_id=member.organization_id,
                role=Membership.Role.OWNER,
                status=Membership.Status.ACTIVE,
            )
            .exclude(id=member.id)
            .exists()
        )
