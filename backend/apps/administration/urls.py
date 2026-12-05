from django.urls import path

from . import views

urlpatterns = [
    path("admin/organizations", views.OrganizationListView.as_view()),
    path(
        "admin/organizations/<uuid:organization_id>/verification",
        views.OrganizationVerificationView.as_view(),
    ),
]
