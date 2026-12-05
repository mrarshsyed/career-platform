from django.urls import path

from . import moderation_views, views

urlpatterns = [
    path("organization/jobs", views.EmployerJobListView.as_view()),
    path("organization/jobs/options", views.EmployerJobOptionsView.as_view()),
    path("organization/jobs/<uuid:job_id>", views.EmployerJobDetailView.as_view()),
    path("organization/jobs/<uuid:job_id>/publish", views.EmployerJobPublishView.as_view()),
    path("organization/jobs/<uuid:job_id>/close", views.EmployerJobCloseView.as_view()),
    path("jobs", views.PublicJobListView.as_view()),
    path("jobs/public-status", views.PublicJobsStatusView.as_view()),
    # Package 6D: job moderation (platform admins with the moderate_jobs grant).
    path("admin/jobs", moderation_views.ModerationJobListView.as_view()),
    path("admin/jobs/<uuid:job_id>", moderation_views.ModerationJobDetailView.as_view()),
    path("admin/jobs/<uuid:job_id>/hold", moderation_views.ModerationHoldView.as_view()),
    path("admin/jobs/<uuid:job_id>/lift", moderation_views.ModerationLiftView.as_view()),
    path("jobs/<uuid:job_id>", views.PublicJobDetailView.as_view()),
]
