"""Factories for privileged accounts, organizations and MFA-verified clients."""

from __future__ import annotations

from django.utils import timezone
from django_otp.plugins.otp_totp.models import TOTPDevice

from apps.core.testing import DEFAULT_PASSWORD, ApiClient, totp_code
from apps.identity.models import User

from .models import Membership, Organization


def make_user(email: str, *, candidate=False, platform_admin=False, verified=True) -> User:
    user = User.objects.create_user(
        email=email,
        password=DEFAULT_PASSWORD,
        full_name=email.split("@")[0].title(),
        is_candidate=candidate,
        platform_role=User.PlatformRole.PLATFORM_ADMIN if platform_admin else "",
    )
    if verified:
        user.email_verified_at = timezone.now()
        user.save(update_fields=["email_verified_at"])
    return user


def grant_verify_employers(user) -> User:
    """The explicit Package 6A grant an admin needs to verify or revoke employers."""
    from apps.identity.models import PlatformPermissionGrant

    PlatformPermissionGrant.objects.get_or_create(
        user=user, permission=PlatformPermissionGrant.Permission.VERIFY_EMPLOYERS
    )
    return user


def grant_manage_catalogue(user) -> User:
    """The explicit Package 6B grant an admin needs for the occupation and skill catalogue."""
    from apps.identity.models import PlatformPermissionGrant

    PlatformPermissionGrant.objects.get_or_create(
        user=user, permission=PlatformPermissionGrant.Permission.MANAGE_CATALOGUE
    )
    return user


def grant_manage_ai(user) -> User:
    """The explicit Package 6C grant an admin needs for the AI controls and usage."""
    from apps.identity.models import PlatformPermissionGrant

    PlatformPermissionGrant.objects.get_or_create(
        user=user, permission=PlatformPermissionGrant.Permission.MANAGE_AI
    )
    return user


def grant_moderate_jobs(user) -> User:
    """The explicit Package 6D grant an admin needs to place and lift job holds."""
    from apps.identity.models import PlatformPermissionGrant

    PlatformPermissionGrant.objects.get_or_create(
        user=user, permission=PlatformPermissionGrant.Permission.MODERATE_JOBS
    )
    return user


def make_org(slug: str, **extra) -> Organization:
    return Organization.objects.create(name=slug.title(), slug=slug, **extra)


def add_member(user, organization, role="recruiter", status="active") -> Membership:
    return Membership.objects.create(user=user, organization=organization, role=role, status=status)


def enroll_totp(user) -> TOTPDevice:
    return TOTPDevice.objects.create(user=user, name="authenticator", confirmed=True)


def signed_in(user) -> ApiClient:
    client = ApiClient()
    response = client.post("/auth/login", {"email": user.email, "password": DEFAULT_PASSWORD})
    assert response.status_code == 200, response.content
    return client


def mfa_client(user) -> ApiClient:
    """Signed in and MFA-verified (enrolls a TOTP device if needed)."""
    device = TOTPDevice.objects.filter(user=user, confirmed=True).first() or enroll_totp(user)
    # Allow reusing the current time step across helpers in one test (django-otp
    # rejects a step it has already accepted, which is tested separately).
    device.last_t = -1
    device.save(update_fields=["last_t"])
    client = signed_in(user)
    response = client.post("/auth/mfa/verify", {"code": totp_code(device)})
    assert response.status_code == 200, response.content
    return client
