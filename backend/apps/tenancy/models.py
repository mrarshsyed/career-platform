"""Organizations and memberships (docs/package-2a/IDENTITY_AND_SESSIONS.md)."""

from __future__ import annotations

import uuid

from django.conf import settings
from django.db import models
from django.db.models import Q


class Organization(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active"
        SUSPENDED = "suspended"

    class Verification(models.TextChoices):
        """Package 5A (docs/package-5a/README.md, DEC-5A-2): manual verification by a
        platform administrator. Only verified organizations may publish jobs."""

        UNVERIFIED = "unverified"
        VERIFIED = "verified"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150)
    slug = models.SlugField(max_length=64, unique=True)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    verification_status = models.CharField(
        max_length=16, choices=Verification.choices, default=Verification.UNVERIFIED
    )
    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(verification_status="verified")
                    & Q(verified_at__isnull=False)
                    & Q(verified_by__isnull=False)
                )
                | (
                    Q(verification_status="unverified")
                    & Q(verified_at__isnull=True)
                    & Q(verified_by__isnull=True)
                ),
                name="tenancy_organization_verification_recorded",
            ),
        ]

    def __str__(self) -> str:
        return self.slug

    @property
    def is_verified(self) -> bool:
        return self.verification_status == self.Verification.VERIFIED


class Membership(models.Model):
    class Role(models.TextChoices):
        OWNER = "owner"
        ADMIN = "admin"
        RECRUITER = "recruiter"
        HIRING_MANAGER = "hiring_manager"

    class Status(models.TextChoices):
        ACTIVE = "active"
        SUSPENDED = "suspended"
        REMOVED = "removed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="memberships"
    )
    organization = models.ForeignKey(
        Organization, on_delete=models.PROTECT, related_name="memberships"
    )
    role = models.CharField(max_length=32, choices=Role.choices)
    status = models.CharField(max_length=16, choices=Status.choices, default=Status.ACTIVE)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "organization"], name="tenancy_membership_one_per_user_org"
            ),
        ]
        indexes = [models.Index(fields=["organization", "status"])]

    def __str__(self) -> str:
        return f"{self.user_id} in {self.organization_id}"


class EmployerSignup(models.Model):
    """A self-service employer registration waiting for mailbox verification (LP-6,
    docs/launch/EMPLOYER_SIGNUP.md).

    Nothing employer-related exists until the mailbox owner completes the activation
    link: only then are the organization and the owner membership created, together,
    under the account lock. A new request for the same account supersedes the pending
    one, so only the latest link can activate. An organization is always new: an
    email domain or a company name never joins an existing organization."""

    class State(models.TextChoices):
        PENDING = "pending"
        ACTIVATED = "activated"
        SUPERSEDED = "superseded"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="employer_signups"
    )
    organization_name = models.CharField(max_length=150)
    state = models.CharField(max_length=16, choices=State.choices, default=State.PENDING)
    organization = models.OneToOneField(
        Organization, null=True, blank=True, on_delete=models.PROTECT, related_name="signup"
    )
    created_at = models.DateTimeField(auto_now_add=True)
    finished_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user"],
                condition=Q(state="pending"),
                name="tenancy_employer_signup_one_pending",
            ),
            models.CheckConstraint(
                condition=(Q(state="activated") & Q(organization__isnull=False))
                | (~Q(state="activated") & Q(organization__isnull=True)),
                name="tenancy_employer_signup_organization_when_activated",
            ),
        ]

    def __str__(self) -> str:
        return f"employer signup {self.pk} ({self.state})"


class VerificationRequest(models.Model):
    """Business details an organization submits for manual verification (LP-6,
    DEC-L-8). Reviewed by a platform admin holding ``verify_employers``. Verifying the
    organization approves the open request; an admin may also decline it, after which
    the organization may submit again. Document upload is not part of this contract
    (separate owner decision)."""

    class State(models.TextChoices):
        PENDING = "pending"
        APPROVED = "approved"
        DECLINED = "declined"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    organization = models.ForeignKey(
        Organization, on_delete=models.PROTECT, related_name="verification_requests"
    )
    website = models.URLField(max_length=200)
    trade_licence_number = models.CharField(max_length=64)
    contact_name = models.CharField(max_length=150)
    contact_email = models.EmailField(max_length=254)
    contact_phone = models.CharField(max_length=32)
    state = models.CharField(max_length=16, choices=State.choices, default=State.PENDING)
    submitted_by = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="+"
    )
    submitted_at = models.DateTimeField(auto_now_add=True)
    reviewed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="+",
    )
    reviewed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["organization"],
                condition=Q(state="pending"),
                name="tenancy_verification_request_one_pending",
            ),
            models.CheckConstraint(
                condition=(
                    Q(state="pending") & Q(reviewed_by__isnull=True) & Q(reviewed_at__isnull=True)
                )
                | (
                    ~Q(state="pending")
                    & Q(reviewed_by__isnull=False)
                    & Q(reviewed_at__isnull=False)
                ),
                name="tenancy_verification_request_reviewed_when_closed",
            ),
        ]
        indexes = [models.Index(fields=["state", "submitted_at"])]

    def __str__(self) -> str:
        return f"verification request {self.pk} ({self.state})"
