from django.urls import path

from . import views

urlpatterns = [
    path("files/<uuid:file_id>/download-url", views.DownloadUrlView.as_view()),
]
