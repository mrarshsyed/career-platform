from django.urls import path

from . import views

urlpatterns = [
    path("auth/csrf", views.CsrfView.as_view()),
    path("auth/registration", views.RegistrationStatusView.as_view()),
    path("auth/register", views.RegisterView.as_view()),
    path("auth/verify-email", views.VerifyEmailView.as_view()),
    path("auth/verify-email/resend", views.ResendVerificationView.as_view()),
    path("auth/login", views.LoginView.as_view()),
    path("auth/logout", views.LogoutView.as_view()),
    path("auth/password-reset/request", views.PasswordResetRequestView.as_view()),
    path("auth/password-reset/confirm", views.PasswordResetConfirmView.as_view()),
    path("auth/sessions/revoke-others", views.RevokeOtherSessionsView.as_view()),
    path("auth/mfa/totp/setup", views.TotpSetupView.as_view()),
    path("auth/mfa/totp/confirm", views.TotpConfirmView.as_view()),
    path("auth/mfa/verify", views.MfaVerifyView.as_view()),
    path("me", views.MeView.as_view()),
]
