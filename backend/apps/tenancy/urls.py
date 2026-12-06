from django.urls import path

from . import signup, verification, views

urlpatterns = [
    path("session/organization", views.SessionOrganizationView.as_view()),
    path("organization/members", views.MemberListView.as_view()),
    path(
        "organization/verification",
        verification.OrganizationVerificationRequestView.as_view(),
    ),
    # Employer self-signup (LP-6), gated by PUBLIC_EMPLOYER_REGISTRATION_ENABLED.
    path("auth/employer/registration", signup.EmployerRegistrationStatusView.as_view()),
    path("auth/employer/register", signup.EmployerRegisterView.as_view()),
    path("auth/employer/activate", signup.EmployerActivateView.as_view()),
    path("organization/members/<uuid:membership_id>", views.MemberDetailView.as_view()),
]
