"""Career intelligence API (docs/package-4/API_V1.md). Every route is under /me/ and
reads only the caller's own profile."""

from __future__ import annotations

from rest_framework import serializers, status
from rest_framework.response import Response

from apps.ai.schemas import StrictSerializer
from apps.candidates import services as profiles
from apps.candidates.views import CandidateView
from apps.core.errors import ApiError
from apps.core.throttles import UserThrottle, scoped

from . import agent, analysis


class AnalysisView(CandidateView):
    def get(self, request):
        profile = profiles.get_profile(request.user)
        return Response(analysis.analyse(profile))


class QuestionInput(StrictSerializer):
    question = serializers.CharField(min_length=1, max_length=agent.QUESTION_MAX)


UNAVAILABLE = {
    "ai_disabled": "The Career Agent is switched off at the moment.",
    "ai_budget_exceeded": "The Career Agent has no AI budget left this month.",
    "ai_unavailable": "The Career Agent could not get an answer just now. Try again.",
    "ai_invalid_output": "The Career Agent produced an answer that failed our checks, so it "
    "was not shown. Try again.",
}


class AgentView(CandidateView):
    def get(self, request):
        return Response(agent.availability(request.user))


class AgentQuestionView(CandidateView):
    def get_throttles(self):
        return [*super().get_throttles(), scoped(UserThrottle, "career_agent")()]

    def post(self, request):
        data = QuestionInput(data=request.data)
        if not data.is_valid():
            raise ApiError(
                "invalid_request",
                "Check the question.",
                status.HTTP_400_BAD_REQUEST,
                fields=data.errors,
            )
        profile = profiles.get_profile(request.user)
        try:
            body = agent.ask(request.user, profile, data.validated_data["question"])
        except agent.AgentUnavailable as exc:
            raise ApiError(
                "agent_unavailable",
                UNAVAILABLE[exc.reason],
                status.HTTP_503_SERVICE_UNAVAILABLE,
                fields={"reason": exc.reason},
            ) from None
        return Response(body)
