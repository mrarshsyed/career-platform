"""Shared helpers for provisioning commands."""

from __future__ import annotations

from django.core.management.base import CommandError

from .models import User, normalize_email


def get_or_create_provisioned_user(email: str, full_name: str) -> tuple[User, bool]:
    """Provisioned accounts are not candidates and start with an unusable password."""
    email = normalize_email(email)
    user = User.objects.filter(email=email).first()
    if user is not None:
        if not user.is_active:
            raise CommandError(f"Account {user.pk} is inactive.")
        return user, False
    if not full_name.strip():
        raise CommandError("--name is required for a new account.")
    return User.objects.create_user(email=email, password=None, full_name=full_name.strip()), True
