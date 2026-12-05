from django.urls import path

from . import views

urlpatterns = [
    path("me/career/analysis", views.AnalysisView.as_view()),
]
