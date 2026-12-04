from django.urls import path

from . import views

urlpatterns = [
    path("session/organization", views.SessionOrganizationView.as_view()),
    path("organization/members", views.MemberListView.as_view()),
    path("organization/members/<uuid:membership_id>", views.MemberDetailView.as_view()),
]
