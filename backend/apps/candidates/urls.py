from django.urls import path

from . import views

urlpatterns = [
    path("me/profile", views.ProfileView.as_view()),
    path("me/profile/strength", views.StrengthView.as_view()),
    path("me/profile/options", views.OptionsView.as_view()),
    path("me/profile/<slug:section>", views.SectionView.as_view()),
    path("me/profile/<slug:section>/<uuid:entry_id>", views.SectionEntryView.as_view()),
    path("me/onboarding", views.OnboardingView.as_view()),
    path("me/onboarding/complete", views.OnboardingCompleteView.as_view()),
]
