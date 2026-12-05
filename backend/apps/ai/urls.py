from django.urls import path

from . import views

urlpatterns = [
    path("admin/ai", views.AiOverviewView.as_view()),
    path("admin/ai/gateway", views.AiSwitchView.as_view()),
    path("admin/ai/limits/platform", views.AiPlatformLimitView.as_view()),
    path("admin/ai/limits/candidate", views.AiCandidateLimitView.as_view()),
]
