from django.urls import path

from . import views

urlpatterns = [
    path("jobs/<uuid:job_id>/application-preview", views.ApplicationPreviewView.as_view()),
    path("jobs/<uuid:job_id>/applications", views.ApplicationSubmitView.as_view()),
    path("me/applications", views.MyApplicationListView.as_view()),
    path("me/applications/<uuid:application_id>", views.MyApplicationDetailView.as_view()),
    path(
        "me/applications/<uuid:application_id>/withdraw",
        views.MyApplicationWithdrawView.as_view(),
    ),
]
