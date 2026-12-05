"""Career intelligence API (docs/package-4/API_V1.md). Every route is under /me/ and
reads only the caller's own profile."""

from __future__ import annotations

from rest_framework.response import Response

from apps.candidates import services as profiles
from apps.candidates.views import CandidateView

from . import analysis


class AnalysisView(CandidateView):
    def get(self, request):
        profile = profiles.get_profile(request.user)
        return Response(analysis.analyse(profile))
