from rest_framework import serializers

from apps.identity.serializers import StrictSerializer

from .models import Membership


class SelectOrganizationSerializer(StrictSerializer):
    organization_id = serializers.UUIDField()


class MemberUpdateSerializer(StrictSerializer):
    role = serializers.ChoiceField(choices=Membership.Role.choices, required=False)
    status = serializers.ChoiceField(choices=Membership.Status.choices, required=False)

    def validate(self, attrs):
        if not attrs:
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide role, status or both."]}
            )
        return attrs


def member_body(membership: Membership) -> dict:
    user = membership.user
    return {
        "id": str(membership.id),
        "user": {"id": str(user.id), "full_name": user.full_name, "email": user.email},
        "role": membership.role,
        "status": membership.status,
        "created_at": membership.created_at.isoformat(),
        "updated_at": membership.updated_at.isoformat(),
    }
