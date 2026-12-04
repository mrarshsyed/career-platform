from django.urls import path

from . import views

urlpatterns = [path("admin/organizations", views.OrganizationListView.as_view())]
