"""All routes live under /api/v1. The Django admin site is deliberately not mounted."""

from django.urls import include, path

from apps.core.views import HealthView

handler404 = "apps.core.errors.json_404"
handler500 = "apps.core.errors.json_500"

api_v1 = [
    path("health", HealthView.as_view()),
    path("", include("apps.identity.urls")),
    path("", include("apps.tenancy.urls")),
    path("", include("apps.administration.urls")),
    path("", include("apps.files.urls")),
    path("", include("apps.candidates.urls")),
    path("", include("apps.documents.urls")),
    path("", include("apps.careers.urls")),
    path("", include("apps.jobs.urls")),
    path("", include("apps.applications.urls")),
    path("", include("apps.catalogue.urls")),
    path("", include("apps.ai.urls")),
]

urlpatterns = [path("api/v1/", include(api_v1))]
