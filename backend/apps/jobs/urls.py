from django.urls import path

from . import views

urlpatterns = [
    path("organization/jobs", views.EmployerJobListView.as_view()),
    path("organization/jobs/options", views.EmployerJobOptionsView.as_view()),
    path("organization/jobs/<uuid:job_id>", views.EmployerJobDetailView.as_view()),
    path("organization/jobs/<uuid:job_id>/publish", views.EmployerJobPublishView.as_view()),
    path("organization/jobs/<uuid:job_id>/close", views.EmployerJobCloseView.as_view()),
    path("jobs", views.PublicJobListView.as_view()),
    path("jobs/<uuid:job_id>", views.PublicJobDetailView.as_view()),
]
