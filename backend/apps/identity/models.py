"""Accounts and the session registry (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

import uuid

from django.contrib.auth.base_user import AbstractBaseUser, BaseUserManager
from django.db import models
from django.db.models.functions import Lower
from django.utils import timezone


def normalize_email(email: str) -> str:
    return email.strip().lower()


class UserManager(BaseUserManager):
    use_in_migrations = True

    def create_user(self, email: str, password: str | None = None, **extra) -> User:
        if not email:
            raise ValueError("Email is required.")
        user = self.model(email=normalize_email(email), **extra)
        if password is None:
            user.set_unusable_password()
        else:
            user.set_password(password)
        user.full_clean(exclude=["password"])
        user.save(using=self._db)
        return user

    def get_by_natural_key(self, username):
        return self.get(email=normalize_email(username))


class User(AbstractBaseUser):
    """Global identity. Email is the username. No Django staff or superuser access exists."""

    class PlatformRole(models.TextChoices):
        NONE = "", "None"
        PLATFORM_ADMIN = "platform_admin", "Platform administrator"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(max_length=254, unique=True)
    full_name = models.CharField(max_length=150)
    email_verified_at = models.DateTimeField(null=True, blank=True)
    is_candidate = models.BooleanField(default=False)
    platform_role = models.CharField(
        max_length=32, choices=PlatformRole.choices, default="", blank=True
    )
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(default=timezone.now)

    objects = UserManager()

    USERNAME_FIELD = "email"
    EMAIL_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        constraints = [
            models.UniqueConstraint(Lower("email"), name="identity_user_email_ci_unique"),
        ]

    def __str__(self) -> str:
        return str(self.id)

    @property
    def email_verified(self) -> bool:
        return self.email_verified_at is not None

    @property
    def is_platform_admin(self) -> bool:
        return self.platform_role == self.PlatformRole.PLATFORM_ADMIN


class UserSession(models.Model):
    """Maps Django session keys to users so a user's sessions can be revoked.

    ``lineage`` identifies the logical session: it is assigned at sign-in and carried
    over when MFA rotates the key. The rotated-away key stays recorded with
    ``replaced_at`` set, so a request still carrying it (a sign-out racing the
    rotation) can find and end the replacement."""

    session_key = models.CharField(max_length=40, unique=True)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sessions")
    lineage = models.UUIDField(default=uuid.uuid4, db_index=True)
    replaced_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self) -> str:
        return f"session for {self.user_id}"


class PlatformPermissionGrant(models.Model):
    """A named platform permission held by one account (Package 6A, DEC-6A-1;
    ``manage_catalogue`` added in Package 6B, DEC-6B-1; ``manage_ai`` in Package 6C,
    DEC-6C-1; ``moderate_jobs`` in Package 6D, DEC-6D-1).

    Granted and removed only by operator commands. Effective only while the account
    is active, is a platform admin and has verified MFA in the session
    (``access.has_platform_permission``)."""

    class Permission(models.TextChoices):
        VERIFY_EMPLOYERS = "verify_employers", "Verify and revoke employer organizations"
        # Package 6B: occupation and skill master data (docs/package-6b/README.md).
        MANAGE_CATALOGUE = "manage_catalogue", "Manage occupation and skill master data"
        # Package 6C: AI gateway controls and usage (docs/package-6c/README.md).
        MANAGE_AI = "manage_ai", "Manage AI gateway controls and view AI usage"
        # Package 6D: job moderation holds (docs/package-6d/README.md).
        MODERATE_JOBS = "moderate_jobs", "Place and lift moderation holds on jobs"

    user = models.ForeignKey(User, on_delete=models.PROTECT, related_name="platform_grants")
    permission = models.CharField(max_length=64, choices=Permission.choices)
    granted_at = models.DateTimeField(default=timezone.now)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "permission"], name="identity_platform_grant_unique"
            ),
            models.CheckConstraint(
                condition=models.Q(
                    permission__in=[
                        "verify_employers",
                        "manage_catalogue",
                        "manage_ai",
                        "moderate_jobs",
                    ]
                ),
                name="identity_platform_grant_permission_valid",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.permission} for {self.user_id}"
