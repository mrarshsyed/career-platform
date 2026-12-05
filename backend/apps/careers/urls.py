from django.urls import path

from . import views

urlpatterns = [
    path("me/career/analysis", views.AnalysisView.as_view()),
    path("me/career/agent", views.AgentView.as_view()),
    path("me/career/agent/questions", views.AgentQuestionView.as_view()),
]
