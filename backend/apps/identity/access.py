"""Access rules shared by identity and later apps (docs/package-2a/PERMISSIONS.md)."""

from __future__ import annotations

from django_otp import user_has_device

from . import extensions


def is_privileged(user) -> bool:
    if not (user and user.is_authenticated):
        return False
    return user.is_platform_admin or any(p.is_privileged(user) for p in extensions.providers())


def can_activate_by_verification(user) -> bool:
    """Only plain candidate accounts activate through email verification. Privileged
    accounts (any active membership or the platform-admin role) activate only by
    completing their invitation."""
    return (
        user.is_active and user.is_candidate and not user.email_verified and not is_privileged(user)
    )


def can_activate_employer(user) -> bool:
    """Employer self-signup (LP-6): an account that has not proven mailbox control and
    holds no privilege may be activated by the employer activation link. A verified
    account is never taken over by a signup, and a provisioned (privileged) account
    activates only through its invitation."""
    return user.is_active and not user.email_verified and not is_privileged(user)


def mfa_verified(user) -> bool:
    is_verified = getattr(user, "is_verified", None)
    return bool(is_verified and is_verified())


def mfa_enrolled(user) -> bool:
    return user_has_device(user, confirmed=True)


def can_access_career(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and user.is_active
        and user.is_candidate
        and user.email_verified
    )


def can_access_admin(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and user.is_active
        and user.is_platform_admin
        and mfa_verified(user)
    )


def has_platform_permission(user, permission: str) -> bool:
    """A platform admin with MFA verified in this session and an explicit grant
    (Package 6A, DEC-6A-1). Read from the database on every call, so a removed
    grant takes effect on the next request, including in open sessions."""
    if not can_access_admin(user):
        return False
    from .models import PlatformPermissionGrant

    return PlatformPermissionGrant.objects.filter(user=user, permission=permission).exists()


def build_me(request) -> dict:
    user = request.user
    privileged = is_privileged(user)
    me = {
        "id": str(user.pk),
        "email": user.email,
        "full_name": user.full_name,
        "email_verified": user.email_verified,
        "is_candidate": user.is_candidate,
        "platform_role": user.platform_role or None,
        "mfa": {
            "required": privileged,
            "enrolled": mfa_enrolled(user) if privileged else False,
            "verified": mfa_verified(user),
        },
        "memberships": [],
        "active_organization": None,
    }
    access = {
        "career": can_access_career(user),
        "employer": False,
        "admin": can_access_admin(user),
    }
    for provider in extensions.providers():
        me.update(provider.me_fields(request))
        access.update(provider.access_flags(request))
    me["access"] = access
    return me
