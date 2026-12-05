from django.urls import path

from . import views

urlpatterns = [
    path("me/documents/cv", views.UploadView.as_view()),
    path("me/documents", views.DocumentListView.as_view()),
    path("me/documents/<uuid:document_id>", views.DocumentView.as_view()),
    path("me/documents/<uuid:document_id>/download-url", views.DocumentDownloadView.as_view()),
    path("me/documents/<uuid:document_id>/extraction/retry", views.RetryView.as_view()),
    path("me/documents/<uuid:document_id>/draft", views.DraftView.as_view()),
    path("me/documents/<uuid:document_id>/draft/confirm", views.DraftConfirmView.as_view()),
    path("me/documents/<uuid:document_id>/draft/reject", views.DraftRejectView.as_view()),
    path("me/cv-versions/preview", views.VersionPreviewView.as_view()),
    path("me/cv-versions", views.VersionListView.as_view()),
    path("me/cv-versions/<uuid:version_id>", views.VersionView.as_view()),
    path("me/cv-versions/<uuid:version_id>/download-url", views.VersionDownloadView.as_view()),
]
