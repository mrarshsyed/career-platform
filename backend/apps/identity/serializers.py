"""Request serializers. Unknown fields are rejected to prevent mass assignment."""

from __future__ import annotations

from django.contrib.auth import password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers


def validated(serializer_class, request) -> dict:
    """Validate the request body with ``serializer_class`` (an absent body counts as ``{}``)."""
    serializer = serializer_class(data=request.data if request.data else {})
    serializer.is_valid(raise_exception=True)
    return serializer.validated_data


class StrictSerializer(serializers.Serializer):
    def to_internal_value(self, data):
        if not isinstance(data, dict):
            raise serializers.ValidationError({"non_field_errors": ["Expected a JSON object."]})
        unknown = sorted(set(data) - set(self.fields))
        if unknown:
            raise serializers.ValidationError({name: ["Unknown field."] for name in unknown})
        return super().to_internal_value(data)


def validate_password(password: str, user=None) -> str:
    try:
        password_validation.validate_password(password, user=user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(list(exc.messages)) from exc
    return password


class RegisterSerializer(StrictSerializer):
    """No password: the mailbox owner sets it when completing verification."""

    email = serializers.EmailField(max_length=254)
    full_name = serializers.CharField(min_length=1, max_length=150)
    # Launch preparation: the job a visitor was viewing, carried through verification
    # (docs/launch/PUBLIC_JOURNEYS.md). Optional; ignored unless the job is visible.
    job = serializers.UUIDField(required=False)

    def validate(self, attrs):
        from .models import normalize_email

        attrs["email"] = normalize_email(attrs["email"])
        return attrs


class EmailSerializer(StrictSerializer):
    email = serializers.EmailField(max_length=254)


class LoginSerializer(StrictSerializer):
    email = serializers.CharField(max_length=254)
    password = serializers.CharField(max_length=128, trim_whitespace=False)


class TokenSerializer(StrictSerializer):
    uid = serializers.CharField(max_length=64)
    token = serializers.CharField(max_length=128)


class VerifyEmailSerializer(TokenSerializer):
    """Completing verification sets the account's first password."""

    password = serializers.CharField(max_length=128, trim_whitespace=False)


class PasswordResetConfirmSerializer(TokenSerializer):
    new_password = serializers.CharField(max_length=128, trim_whitespace=False)


class EmptySerializer(StrictSerializer):
    """For endpoints with no body: an empty or absent body only."""


class TotpCodeSerializer(StrictSerializer):
    code = serializers.RegexField(r"^\d{6}$")


class MfaVerifySerializer(StrictSerializer):
    code = serializers.RegexField(r"^\d{6}$", required=False)
    recovery_code = serializers.CharField(max_length=32, required=False)

    def validate(self, attrs):
        if ("code" in attrs) == ("recovery_code" in attrs):
            raise serializers.ValidationError(
                {"non_field_errors": ["Provide exactly one of code or recovery_code."]}
            )
        return attrs
