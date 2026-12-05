from django.urls import path

from . import employer_views, views

urlpatterns = [
    path("jobs/<uuid:job_id>/application-preview", views.ApplicationPreviewView.as_view()),
    path("jobs/<uuid:job_id>/applications", views.ApplicationSubmitView.as_view()),
    path("me/applications", views.MyApplicationListView.as_view()),
    path("me/applications/<uuid:application_id>", views.MyApplicationDetailView.as_view()),
    path(
        "me/applications/<uuid:application_id>/withdraw",
        views.MyApplicationWithdrawView.as_view(),
    ),
    # Package 5C: employer applicant pipeline.
    path(
        "organization/jobs/<uuid:job_id>/applications",
        employer_views.EmployerApplicationListView.as_view(),
    ),
    path(
        "organization/jobs/<uuid:job_id>/applications/<uuid:application_id>",
        employer_views.EmployerApplicationDetailView.as_view(),
    ),
    path(
        "organization/jobs/<uuid:job_id>/applications/<uuid:application_id>/status",
        employer_views.EmployerApplicationStatusView.as_view(),
    ),
    path(
        "organization/jobs/<uuid:job_id>/applications/<uuid:application_id>/notes",
        employer_views.EmployerApplicationNoteView.as_view(),
    ),
]
