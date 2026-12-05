"""Authentication, MFA and /me endpoints (docs/package-2a/API_V1.md)."""

from __future__ import annotations

import base64
import io
import uuid

import qrcode
import qrcode.image.svg
from django.conf import settings
from django.contrib.auth import authenticate, login
from django.db import IntegrityError, transaction
from django.middleware.csrf import get_token
from django.utils import timezone
from django_otp import login as otp_login
from django_otp import verify_token
from django_otp.plugins.otp_static.models import StaticDevice, StaticToken
from django_otp.plugins.otp_totp.models import TOTPDevice
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.services import record
from apps.core.errors import ApiError
from apps.core.throttles import EmailThrottle, IpThrottle, UserThrottle, scoped

from . import emails, extensions, sessions
from .access import build_me, can_activate_by_verification, mfa_enrolled
from .models import User, normalize_email
from .permissions import IsPrivileged
from .serializers import (
    EmailSerializer,
    EmptySerializer,
    LoginSerializer,
    MfaVerifySerializer,
    PasswordResetConfirmSerializer,
    RegisterSerializer,
    TotpCodeSerializer,
    VerifyEmailSerializer,
    validate_password,
    validated,
)
from .tokens import decode_uid, email_verification_tokens, invitation_tokens, password_reset_tokens

RECOVERY_CODE_COUNT = 10
RECOVERY_DEVICE_NAME = "recovery"


def _invalid_token() -> ApiError:
    return ApiError(
        "invalid_token",
        "This link is invalid or has expired. Request a new one.",
        status.HTTP_400_BAD_REQUEST,
    )


def _invalid_code() -> ApiError:
    return ApiError("invalid_code", "The code is not valid.", status.HTTP_400_BAD_REQUEST)


def _conflict(message: str) -> ApiError:
    return ApiError("conflict", message, status.HTTP_409_CONFLICT)


def _invalid_password(exc: serializers.ValidationError, field: str) -> ApiError:
    return ApiError(
        "invalid_request",
        "The request is invalid.",
        status.HTTP_400_BAD_REQUEST,
        {field: exc.detail},
    )


_can_activate_by_verification = can_activate_by_verification


def _lock_user(user: User) -> User:
    """Lock the account row: serializes MFA enrollment and verification per user."""
    return User.objects.select_for_update().get(pk=user.pk)


def _user_for_uid(uid: str, *, lock: bool = False) -> User | None:
    pk = decode_uid(uid)
    if not pk:
        return None
    try:
        pk = uuid.UUID(pk)
    except ValueError:
        return None
    queryset = User.objects.select_for_update() if lock else User.objects
    return queryset.filter(pk=pk).first()


class PublicView(APIView):
    """Anonymous endpoints. CSRF is still enforced on unsafe methods."""

    permission_classes = [AllowAny]


class CsrfView(PublicView):
    def get(self, request):
        get_token(request._request)  # sets the cp_csrftoken cookie on the response
        return Response({"csrf": "issued"})


def _registration_closed() -> ApiError:
    return ApiError(
        "registration_closed",
        "Registration is not open.",
        status.HTTP_403_FORBIDDEN,
    )


class RegistrationStatusView(PublicView):
    """Lets the frontend gate the /register page with the same server-side switch."""

    def get(self, request):
        return Response({"open": bool(settings.PUBLIC_REGISTRATION_ENABLED)})


class RegisterView(PublicView):
    throttle_classes = [scoped(IpThrottle, "register_ip"), scoped(EmailThrottle, "register_email")]

    def initial(self, request, *args, **kwargs):
        # Checked before CSRF, throttling and validation: a closed endpoint reveals nothing.
        if not settings.PUBLIC_REGISTRATION_ENABLED:
            raise _registration_closed()
        super().initial(request, *args, **kwargs)

    def post(self, request):
        data = validated(RegisterSerializer, request)
        return_job = _visible_job_id(data.get("job"))
        existing = User.objects.filter(email=data["email"]).first()
        if existing is not None:
            if _can_activate_by_verification(existing):
                # A new link; the password is set there.
                emails.send_verification(existing, return_job=return_job)
            else:
                emails.send_account_exists(existing)
        else:
            try:
                with transaction.atomic():
                    # No password: the mailbox owner sets it when completing verification.
                    user = User.objects.create_user(
                        email=data["email"],
                        password=None,
                        full_name=data["full_name"],
                        is_candidate=True,
                    )
            except IntegrityError:
                user = None  # a concurrent registration won; respond identically
            if user is not None:
                emails.send_verification(user, return_job=return_job)
        return Response({"status": "verification_sent"}, status.HTTP_202_ACCEPTED)


def _visible_job_id(job_id):
    """The job to return to after verification, only if candidates can see it now. The
    response never depends on it, so registration reveals nothing about jobs."""
    if job_id is None:
        return None
    from apps.jobs.models import Job

    return job_id if Job.objects.visible().filter(id=job_id).exists() else None


class VerifyEmailView(PublicView):
    throttle_classes = [scoped(IpThrottle, "verify_ip")]

    def post(self, request):
        data = validated(VerifyEmailSerializer, request)
        with transaction.atomic():
            user = _user_for_uid(data["uid"], lock=True)
            valid = (
                user is not None
                and email_verification_tokens.check_token(user, data["token"])
                and _can_activate_by_verification(user)
            )
            if valid:
                # Validated only after the token, so policy errors reveal nothing to a
                # caller without a valid link, and a policy failure does not use the link.
                try:
                    validate_password(data["password"], user=user)
                except serializers.ValidationError as exc:
                    raise _invalid_password(exc, "password") from exc
                user.set_password(data["password"])
                user.email_verified_at = timezone.now()
                user.save(update_fields=["password", "email_verified_at"])
                revoked = sessions.revoke(user)
                record(
                    "email.verified",
                    "success",
                    actor=user,
                    target_user=user,
                    metadata={"source": "verification"},
                )
                if revoked:
                    record(
                        "session.revoked",
                        "success",
                        actor=user,
                        target_user=user,
                        metadata={"reason": "activation", "count": revoked},
                    )
        if not valid:
            if user is not None:
                record("email.verification_failed", "failure", target_user=user)
            raise _invalid_token()
        return Response({"status": "verified"})


class ResendVerificationView(PublicView):
    throttle_classes = [
        scoped(IpThrottle, "verify_ip"),
        scoped(EmailThrottle, "verify_resend_email"),
    ]

    def post(self, request):
        data = validated(EmailSerializer, request)
        user = User.objects.filter(email=normalize_email(data["email"])).first()
        if user is not None and _can_activate_by_verification(user):
            emails.send_verification(user)
        return Response({"status": "verification_sent"}, status.HTTP_202_ACCEPTED)


class LoginView(PublicView):
    throttle_classes = [scoped(IpThrottle, "login_ip"), scoped(EmailThrottle, "login_email")]

    def post(self, request):
        data = validated(LoginSerializer, request)
        user = authenticate(
            request._request, username=normalize_email(data["email"]), password=data["password"]
        )
        if user is None:
            raise ApiError(
                "invalid_credentials",
                "The email or password is incorrect.",
                status.HTTP_400_BAD_REQUEST,
            )
        if not user.email_verified:
            raise ApiError(
                "email_not_verified",
                "Verify your email address before signing in.",
                status.HTTP_403_FORBIDDEN,
            )
        # Always start from a fresh, empty session: Django's login() keeps the existing
        # session (and its MFA verification) when the same user signs in again.
        sessions.discard_current(request._request)
        login(request._request, user)  # new session key; registers the session
        sessions.start(request._request, user)  # absolute deadline from now
        request.user = user
        return Response({"user": build_me(request)})


class LogoutView(PublicView):
    def post(self, request):
        # Ends the logical session, including a replacement issued by a concurrent
        # MFA rotation (docs/package-2a/IDENTITY_AND_SESSIONS.md).
        sessions.end(request._request)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PasswordResetRequestView(PublicView):
    throttle_classes = [
        scoped(IpThrottle, "reset_request_ip"),
        scoped(EmailThrottle, "reset_request_email"),
    ]

    def post(self, request):
        data = validated(EmailSerializer, request)
        user = User.objects.filter(email=normalize_email(data["email"])).first()
        if user is not None and user.is_active:
            if user.email_verified:
                emails.send_password_reset(user)
            elif _can_activate_by_verification(user):
                # Not activated yet: the verification link is where the password is set.
                emails.send_verification(user)
            # An unverified privileged account activates only through its invitation.
        return Response({"status": "reset_requested"}, status.HTTP_202_ACCEPTED)


class PasswordResetConfirmView(PublicView):
    throttle_classes = [scoped(IpThrottle, "reset_confirm_ip")]

    def post(self, request):
        data = validated(PasswordResetConfirmSerializer, request)
        with transaction.atomic():
            user = _user_for_uid(data["uid"], lock=True)
            source = None
            if user is not None and user.is_active:
                # A reset link never activates an unverified account; only the
                # verification link (candidates) or the invitation link (provisioned
                # accounts) prove mailbox control at activation.
                if user.email_verified and password_reset_tokens.check_token(user, data["token"]):
                    source = "reset"
                elif invitation_tokens.check_token(user, data["token"]):
                    source = "invitation"
            if source is None:
                raise _invalid_token()
            # Validated only after the token, so policy errors never reveal anything
            # to a caller without a valid link.
            try:
                validate_password(data["new_password"], user=user)
            except serializers.ValidationError as exc:
                raise _invalid_password(exc, "new_password") from exc
            user.set_password(data["new_password"])
            fields = ["password"]
            if user.email_verified_at is None:
                user.email_verified_at = timezone.now()  # the invitation proves mailbox control
                fields.append("email_verified_at")
            user.save(update_fields=fields)
            revoked = sessions.revoke(user)
            record(
                "password.reset_completed",
                "success",
                actor=user,
                target_user=user,
                metadata={"source": source},
            )
            record(
                "session.revoked",
                "success",
                actor=user,
                target_user=user,
                metadata={"reason": "password_reset", "count": revoked},
            )
        return Response({"status": "password_reset"})


class RevokeOtherSessionsView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        validated(EmptySerializer, request)
        current = request._request.session.session_key
        revoked = sessions.revoke(request.user, except_key=current)
        record(
            "session.revoked",
            "success",
            actor=request.user,
            target_user=request.user,
            metadata={"reason": "user_request", "count": revoked},
        )
        return Response({"revoked": revoked})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(build_me(request))


# MFA -----------------------------------------------------------------------------------

MFA_THROTTLES = [scoped(IpThrottle, "mfa_ip"), scoped(UserThrottle, "mfa_user")]


def _session_ended() -> ApiError:
    return ApiError(
        "not_authenticated", "Authentication is required.", status.HTTP_401_UNAUTHORIZED
    )


def _complete_mfa(request, device) -> None:
    """Rotate the session key, mark the new session MFA-verified and run provider hooks.

    Called inside the view's transaction, which already holds the account lock. If the
    session was revoked while this request was in flight, nothing is recreated: the
    error rolls back the whole transaction (the code is not consumed) and the request
    ends unauthenticated."""
    try:
        sessions.rotate(request._request)
    except sessions.SessionRevoked:
        request._request.session.flush()
        raise _session_ended() from None
    otp_login(request._request, device)
    for provider in extensions.providers():
        provider.on_mfa_verified(request)


def _qr_svg(uri: str) -> str:
    image = qrcode.make(uri, image_factory=qrcode.image.svg.SvgPathImage)
    buffer = io.BytesIO()
    image.save(buffer)
    return buffer.getvalue().decode()


class TotpSetupView(APIView):
    permission_classes = [IsAuthenticated, IsPrivileged]

    def post(self, request):
        validated(EmptySerializer, request)
        with transaction.atomic():
            user = _lock_user(request.user)
            if mfa_enrolled(user):
                raise _conflict("Two-factor authentication is already set up.")
            TOTPDevice.objects.filter(user=user, confirmed=False).delete()
            device = TOTPDevice.objects.create(user=user, name="authenticator", confirmed=False)
        uri = device.config_url
        return Response(
            {
                "secret": base64.b32encode(device.bin_key).decode().rstrip("="),
                "otpauth_uri": uri,
                "qr_svg": _qr_svg(uri),
            }
        )


class TotpConfirmView(APIView):
    permission_classes = [IsAuthenticated, IsPrivileged]
    throttle_classes = MFA_THROTTLES

    def post(self, request):
        data = validated(TotpCodeSerializer, request)
        user = request.user
        codes = None
        with transaction.atomic():
            # The account row lock serializes enrollment: a concurrent confirmation waits,
            # then sees the device confirmed below and gets 409. The partial unique
            # indexes (identity.0002) back this with a database guarantee.
            _lock_user(user)
            if mfa_enrolled(user):
                raise _conflict("Two-factor authentication is already set up.")
            device = TOTPDevice.objects.filter(user=user, confirmed=False).order_by("-id").first()
            if device is None:
                raise _conflict("Start two-factor setup first.")
            # django-otp's transaction-safe API: locks the device row while verifying.
            # A failed attempt's throttle increment commits with this transaction.
            if verify_token(user, device.persistent_id, data["code"]) is not None:
                device.refresh_from_db()
                device.confirmed = True
                device.save(update_fields=["confirmed"])
                StaticDevice.objects.filter(user=user).delete()
                recovery = StaticDevice.objects.create(
                    user=user, name=RECOVERY_DEVICE_NAME, confirmed=True
                )
                codes = [StaticToken.random_token() for _ in range(RECOVERY_CODE_COUNT)]
                StaticToken.objects.bulk_create(
                    [StaticToken(device=recovery, token=code) for code in codes]
                )
                record(
                    "mfa.enrolled",
                    "success",
                    actor=user,
                    target_user=user,
                    metadata={"method": "totp"},
                )
                _complete_mfa(request, device)  # still under the account lock
        if codes is None:
            record(
                "mfa.verification_failed",
                "failure",
                actor=user,
                target_user=user,
                metadata={"method": "totp_setup"},
            )
            raise _invalid_code()
        return Response({"recovery_codes": codes, "user": build_me(request)})


class MfaVerifyView(APIView):
    permission_classes = [IsAuthenticated, IsPrivileged]
    throttle_classes = MFA_THROTTLES

    def post(self, request):
        data = validated(MfaVerifySerializer, request)
        user = request.user
        if "code" in data:
            method, model, token = "totp", TOTPDevice, data["code"]
        else:
            method, model = "recovery_code", StaticDevice
            token = data["recovery_code"].strip().lower().replace("-", "").replace(" ", "")
        device = None
        remaining = 0
        with transaction.atomic():
            # Serialize per account, then verify with django-otp's transaction-safe API,
            # which locks the device row: two concurrent submissions of one recovery code
            # cannot both find it, and a TOTP step cannot be accepted twice.
            _lock_user(user)
            if not mfa_enrolled(user):
                raise _conflict("Two-factor authentication is not set up.")
            for candidate in model.objects.filter(user=user, confirmed=True).order_by("id"):
                device = verify_token(user, candidate.persistent_id, token)
                if device is not None:
                    break
            if device is not None:
                if method == "recovery_code":
                    remaining = device.token_set.count()
                    record(
                        "mfa.recovery_code_used",
                        "success",
                        actor=user,
                        target_user=user,
                        metadata={"count": remaining},
                    )
                _complete_mfa(request, device)  # still under the account lock
        if device is None:
            record(
                "mfa.verification_failed",
                "failure",
                actor=user,
                target_user=user,
                metadata={"method": method},
            )
            raise _invalid_code()
        return Response({"user": build_me(request)})
