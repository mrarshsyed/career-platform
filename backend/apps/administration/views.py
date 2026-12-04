"""Platform administration API (read-only organization list in 2A)."""

from __future__ import annotations

from django.db.models import Count, Q
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.permissions import IsPlatformAdmin
from apps.tenancy.models import Membership, Organization

MAX_ROWS = 200


class OrganizationListView(APIView):
    permission_classes = [IsAuthenticated, IsPlatformAdmin]

    def get(self, request):
        organizations = Organization.objects.annotate(
            member_count=Count(
                "memberships", filter=Q(memberships__status=Membership.Status.ACTIVE)
            )
        ).order_by("-created_at")[:MAX_ROWS]
        return Response(
            {
                "organizations": [
                    {
                        "id": str(o.id),
                        "name": o.name,
                        "slug": o.slug,
                        "status": o.status,
                        "member_count": o.member_count,
                        "created_at": o.created_at.isoformat(),
                    }
                    for o in organizations
                ]
            }
        )
