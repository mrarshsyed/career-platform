"""The candidate profile and onboarding API (docs/package-3/API_V1.md).

Every route is under ``/me/``: the owner is always the session's account, and no
route accepts an owner or profile ID. Another candidate's entry IDs resolve within
the caller's own rows, so they are ``404``, identical to an unknown ID."""

from __future__ import annotations

from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.errors import ApiError, error_body
from apps.core.throttles import UserThrottle, scoped
from apps.identity.access import can_access_career
from apps.identity.serializers import validated

from . import codes, services, strength
from .serializers import OnboardingSerializer, ProfilePatchSerializer


def not_found() -> ApiError:
    return ApiError("not_found", "Not found.", status.HTTP_404_NOT_FOUND)


class IsCareerCandidate(permissions.BasePermission):
    """A signed-in account that can enter the candidate area (active, verified
    candidate). Anonymous: 401; any other account: 403 ``not_candidate``."""

    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        if not can_access_career(request.user):
            raise ApiError(
                "not_candidate",
                "This is available to candidate accounts only.",
                status.HTTP_403_FORBIDDEN,
            )
        return True


class CandidateView(APIView):
    permission_classes = [IsCareerCandidate]

    def get_throttles(self):
        if self.request.method in ("GET", "HEAD", "OPTIONS"):
            return []
        return [scoped(UserThrottle, "candidate_write")()]


def _field_errors(exc: services.FieldErrors) -> ApiError:
    return ApiError(
        "invalid_request", "The request is invalid.", status.HTTP_400_BAD_REQUEST, exc.errors
    )


class ProfileView(CandidateView):
    def get(self, request):
        return Response(services.profile_data(services.get_profile(request.user)))

    def patch(self, request):
        values = dict(validated(ProfilePatchSerializer, request))
        try:
            profile = services.update_profile(request.user, values)
        except services.StaleRevision:
            body = error_body(
                "stale_revision", "Your profile changed elsewhere. Reload to see the latest."
            )
            body["profile"] = services.profile_data(services.get_profile(request.user))
            return Response(body, status.HTTP_409_CONFLICT)
        except services.FieldErrors as exc:
            raise _field_errors(exc) from None
        return Response(services.profile_data(profile))


class StrengthView(CandidateView):
    def get(self, request):
        return Response(strength.for_profile(services.get_profile(request.user)))


class OptionsView(CandidateView):
    """The fixed code lists the profile accepts, so the UI and the validation share
    one source."""

    def get(self, request):
        def rows(table):
            return [{"code": code, "name": name} for code, name in table.items()]

        return Response(
            {"countries": rows(codes.countries()), "currencies": rows(codes.currencies())}
        )


def _section(name: str) -> services.Section:
    section = services.SECTIONS.get(name)
    if section is None:
        raise not_found()
    return section


def _entry_response(section, entry, revision, user, http_status=status.HTTP_200_OK):
    profile = services.get_profile(user)
    return Response(
        {
            "entry": services.entry_data(section, entry),
            "revision": revision,
            "strength": strength.for_profile(profile),
        },
        http_status,
    )


def _limit() -> ApiError:
    return ApiError(
        "limit_reached", "You have reached the limit for this section.", status.HTTP_409_CONFLICT
    )


def _duplicate() -> ApiError:
    return ApiError(
        "invalid_request",
        "The request is invalid.",
        status.HTTP_400_BAD_REQUEST,
        {"name": ["duplicate"]},
    )


class SectionView(CandidateView):
    def post(self, request, section):
        spec = _section(section)
        values = dict(validated(spec.serializer, request))
        try:
            entry, revision = services.add_entry(request.user, spec, values)
        except services.FieldErrors as exc:
            raise _field_errors(exc) from None
        except services.LimitReached:
            raise _limit() from None
        except services.Duplicate:
            raise _duplicate() from None
        return _entry_response(spec, entry, revision, request.user, status.HTTP_201_CREATED)


class SectionEntryView(CandidateView):
    def patch(self, request, section, entry_id):
        spec = _section(section)
        serializer = spec.serializer(data=request.data if request.data else {}, partial=True)
        serializer.is_valid(raise_exception=True)
        try:
            entry, revision = services.update_entry(
                request.user, spec, entry_id, dict(serializer.validated_data)
            )
        except services.FieldErrors as exc:
            raise _field_errors(exc) from None
        except services.Duplicate:
            raise _duplicate() from None
        if entry is None:
            raise not_found()
        return _entry_response(spec, entry, revision, request.user)

    def delete(self, request, section, entry_id):
        spec = _section(section)
        if not services.delete_entry(request.user, spec, entry_id):
            raise not_found()
        return Response(status=status.HTTP_204_NO_CONTENT)


class OnboardingView(CandidateView):
    def get(self, request):
        return Response(services.onboarding_data(services.get_profile(request.user)))

    def put(self, request):
        values = validated(OnboardingSerializer, request)
        try:
            profile = services.save_progress(request.user, dict(values))
        except services.InvalidStep:
            raise ApiError(
                "invalid_step",
                "That step is not part of this onboarding path.",
                status.HTTP_400_BAD_REQUEST,
            ) from None
        return Response(services.onboarding_data(profile))


class OnboardingCompleteView(CandidateView):
    def post(self, request):
        try:
            profile = services.complete(request.user)
        except services.ProfileIncomplete as exc:
            raise ApiError(
                "profile_incomplete",
                "Some required profile details are missing.",
                status.HTTP_409_CONFLICT,
                {"missing": exc.missing},
            ) from None
        return Response(services.onboarding_data(profile))
