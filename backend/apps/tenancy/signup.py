"""Employer self-signup (LP-6, docs/launch/EMPLOYER_SIGNUP.md).

``POST /auth/employer/register`` records a request and emails an activation link. No
organization or membership exists until the mailbox owner completes the link
(``POST /auth/employer/activate``), which sets the first password, marks the email
verified, and creates a new *unverified* organization with the person as its owner,
all in one transaction under the account lock. The person then signs in and must set
up MFA before the employer area opens (D-063), exactly as a provisioned owner does.

Rules:
- An organization is always created new. Nothing here looks up organizations by
  name, slug or email domain, so a signup can never join an existing organization.
- A verified account is never changed by a signup: the address receives a notice
  instead, and the response is identical. A provisioned account that has not
  completed its invitation also receives the notice: it activates only by invitation.
- The latest request supersedes earlier pending ones; only its link activates. Each
  link's token is bound to its signup ID when issued, rendered and checked.
- The whole flow is gated by ``PUBLIC_EMPLOYER_REGISTRATION_ENABLED``.
"""

from __future__ import annotations

import re
import secrets
import uuid

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from django.utils.text import slugify
from rest_framework import serializers, status
from rest_framework.response import Response

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.core.throttles import EmailThrottle, IpThrottle, scoped
from apps.identity import emails, sessions
from apps.identity.access import can_activate_employer
from apps.identity.models import User, normalize_email
from apps.identity.serializers import (
    StrictSerializer,
    TokenSerializer,
    validate_password,
    validated,
)
from apps.identity.tokens import employer_activation_tokens
from apps.identity.views import PublicView, _invalid_password, _invalid_token, _user_for_uid
from apps.notifications import outbox, registry
from apps.notifications.models import EmailMessage

from .models import EmployerSignup, Membership, Organization

Kind = EmailMessage.Kind
State = EmailMessage.State
CONTEXT_PREFIX = "employer-signup:"
SOURCE = "employer_signup"
# Names are shown in emails and admin screens: printable text only, no links.
_CONTROL = re.compile(r"[\x00-\x1f\x7f]")
_LINK = re.compile(r"(://|www\.)", re.IGNORECASE)


def _plain_text(value: str) -> str:
    value = value.strip()
    if _CONTROL.search(value):
        raise serializers.ValidationError("Use plain text only.")
    if _LINK.search(value):
        raise serializers.ValidationError("Do not include a web address.")
    return value


class EmployerRegisterSerializer(StrictSerializer):
    full_name = serializers.CharField(min_length=1, max_length=150)
    email = serializers.EmailField(max_length=254)
    organization_name = serializers.CharField(min_length=2, max_length=150)

    def validate_full_name(self, value):
        return _plain_text(value)

    def validate_organization_name(self, value):
        value = _plain_text(value)
        if len(value) < 2:
            raise serializers.ValidationError("Enter the organization's name.")
        return value

    def validate_email(self, value):
        return normalize_email(value)


class EmployerActivateSerializer(TokenSerializer):
    signup = serializers.UUIDField()
    password = serializers.CharField(max_length=128, trim_whitespace=False)


def _closed() -> ApiError:
    return ApiError("registration_closed", "Registration is not open.", status.HTTP_403_FORBIDDEN)


class _GatedView(PublicView):
    def initial(self, request, *args, **kwargs):
        # Checked before CSRF, throttling and validation: a closed endpoint reveals nothing.
        if not settings.PUBLIC_EMPLOYER_REGISTRATION_ENABLED:
            raise _closed()
        super().initial(request, *args, **kwargs)


class EmployerRegistrationStatusView(PublicView):
    """Lets the frontend gate /employer/register with the same server-side switch."""

    def get(self, request):
        return Response({"open": bool(settings.PUBLIC_EMPLOYER_REGISTRATION_ENABLED)})


class EmployerRegisterView(_GatedView):
    throttle_classes = [
        scoped(IpThrottle, "employer_register_ip"),
        scoped(EmailThrottle, "employer_register_email"),
    ]

    def post(self, request):
        data = validated(EmployerRegisterSerializer, request)
        with transaction.atomic():
            user = User.objects.select_for_update().filter(email=data["email"]).first()
            if user is None:
                try:
                    with transaction.atomic():
                        # No password and not a candidate: the mailbox owner sets the
                        # password when completing the activation link.
                        user = User.objects.create_user(
                            email=data["email"], password=None, full_name=data["full_name"]
                        )
                except IntegrityError:
                    # A concurrent request for the same address won; its link stands.
                    # The response is identical either way.
                    user = None
            if user is not None:
                if can_activate_employer(user):
                    _request_activation(user, data["organization_name"])
                elif user.is_active:
                    _notify_account_exists(user)
        return Response({"status": "activation_sent"}, status.HTTP_202_ACCEPTED)


def _request_activation(user: User, organization_name: str) -> None:
    """Supersede any pending request and queue a link for a new one. Runs under the
    account lock; the partial unique constraint backs the single pending request."""
    now = timezone.now()
    EmployerSignup.objects.filter(user=user, state=EmployerSignup.State.PENDING).update(
        state=EmployerSignup.State.SUPERSEDED, finished_at=now
    )
    signup = EmployerSignup.objects.create(user=user, organization_name=organization_name)
    emails.send_employer_activation(user, signup.id, context=f"{CONTEXT_PREFIX}{signup.id}")
    record("employer.signup_requested", "success", target_user=user, metadata={"source": SOURCE})


def _notify_account_exists(user: User) -> None:
    outbox.enqueue(Kind.EMPLOYER_ACCOUNT_EXISTS, user)


def _unique_slug(name: str) -> str:
    base = (slugify(name)[:48].strip("-")) or "organization"
    while True:
        slug = f"{base}-{secrets.token_hex(3)}"
        if not Organization.objects.filter(slug=slug).exists():
            return slug


def _create_organization(name: str) -> Organization:
    """A new, unverified organization. Retries on the rare slug collision."""
    for _ in range(5):
        try:
            with transaction.atomic():
                organization = Organization(name=name, slug=_unique_slug(name))
                organization.full_clean()
                organization.save()
                return organization
        except IntegrityError:
            continue
    raise ApiError("conflict", "Try again.", status.HTTP_409_CONFLICT)


class EmployerActivateView(_GatedView):
    throttle_classes = [scoped(IpThrottle, "verify_ip")]

    def post(self, request):
        data = validated(EmployerActivateSerializer, request)
        with transaction.atomic():
            user = _user_for_uid(data["uid"], lock=True)
            signup = None
            if user is not None:
                signup = (
                    EmployerSignup.objects.select_for_update()
                    .filter(id=data["signup"], user=user, state=EmployerSignup.State.PENDING)
                    .first()
                )
            valid = (
                signup is not None
                # Bound to the signup named in the link: a token issued for another
                # signup of this account (superseded or not) never matches.
                and employer_activation_tokens.for_signup(signup.id).check_token(
                    user, data["token"]
                )
                and can_activate_employer(user)
            )
            if valid:
                # Validated only after the token, so policy errors reveal nothing to a
                # caller without a valid link, and a policy failure does not use it.
                try:
                    validate_password(data["password"], user=user)
                except serializers.ValidationError as exc:
                    raise _invalid_password(exc, "password") from exc
                organization = _activate(user, signup, data["password"])
        if not valid:
            if user is not None:
                record("email.verification_failed", "failure", target_user=user)
            raise _invalid_token()
        return Response({"status": "activated", "organization": {"name": organization.name}})


def _activate(user: User, signup: EmployerSignup, password: str) -> Organization:
    now = timezone.now()
    user.set_password(password)
    user.email_verified_at = now
    user.save(update_fields=["password", "email_verified_at"])
    organization = _create_organization(signup.organization_name)
    membership = Membership.objects.create(
        user=user, organization=organization, role=Membership.Role.OWNER
    )
    signup.state = EmployerSignup.State.ACTIVATED
    signup.organization = organization
    signup.finished_at = now
    signup.save(update_fields=["state", "organization", "finished_at"])
    revoked = sessions.revoke(user)
    record("email.verified", "success", actor=user, target_user=user, metadata={"source": SOURCE})
    record(
        "organization.created",
        "success",
        actor=user,
        organization=organization,
        metadata={"slug": organization.slug, "source": SOURCE},
    )
    record(
        "membership.created",
        "success",
        actor=user,
        target_user=user,
        organization=organization,
        metadata={"role": membership.role, "status": membership.status, "source": SOURCE},
    )
    if revoked:
        record(
            "session.revoked",
            "success",
            actor=user,
            target_user=user,
            metadata={"reason": "activation", "count": revoked},
        )
    return organization


# Rendering (worker side) -------------------------------------------------------------


def _pending_signup(message, user) -> EmployerSignup:
    raw = message.context.removeprefix(CONTEXT_PREFIX)
    try:
        signup_id = uuid.UUID(raw)
    except ValueError:
        raise registry.Skip(State.SUPERSEDED, "signup_closed") from None
    signup = EmployerSignup.objects.filter(
        id=signup_id, user=user, state=EmployerSignup.State.PENDING
    ).first()
    if signup is None:
        raise registry.Skip(State.SUPERSEDED, "signup_closed")
    return signup


def render_employer_activation(message) -> registry.Rendered:
    user = emails._current_user(message)
    signup = _pending_signup(message, user)
    link = emails._link(
        message,
        user,
        extra={"signup": str(signup.id)},
        generator=employer_activation_tokens.for_signup(signup.id),
    )
    return registry.Rendered(
        emails._subject("activate your employer account"),
        f"Hello {user.full_name},\n\nYou asked to register the organization "
        f'"{signup.organization_name}". Confirm your email address and choose your password '
        f"to create it:\n\n{link}\n\nThe link expires in 24 hours and works once. You will "
        "then be asked to set up two-factor authentication. The organization can draft jobs "
        "straight away and can publish them once our team has verified it.\n\nIf you did not "
        "ask for this, ignore this email: nothing is created unless the link is used.\n",
    )


def render_employer_account_exists(message) -> registry.Rendered:
    user = emails._current_user(message)
    if timezone.now() - message.created_at > emails.ACCOUNT_EXISTS_MAX_AGE:
        raise registry.Skip(State.EXPIRED, "too_old")
    return registry.Rendered(
        emails._subject("employer registration with your email"),
        f"Hello {user.full_name},\n\nSomeone asked to register an employer organization with "
        "this email address, which already has an account. Nothing was created and your "
        "account is unchanged.\n\nAdding a new organization to an existing account is not "
        "available yet. If this was you, register with a different work email address, or "
        "ask the owner of your organization to invite you.\n",
    )


def register_renderers() -> None:
    registry.register(Kind.EMPLOYER_ACTIVATION, render_employer_activation)
    registry.register(Kind.EMPLOYER_ACCOUNT_EXISTS, render_employer_account_exists)
