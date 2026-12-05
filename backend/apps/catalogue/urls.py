from django.urls import path

from . import views

# Link routes first: "links" is not an entry kind.
urlpatterns = [
    path("admin/catalogue/links", views.LinkListView.as_view()),
    path("admin/catalogue/links/<uuid:link_id>", views.LinkDetailView.as_view()),
    path("admin/catalogue/links/<uuid:link_id>/<str:action>", views.LinkActionView.as_view()),
    path("admin/catalogue/<str:kind>", views.EntryListView.as_view()),
    path("admin/catalogue/<str:kind>/<uuid:entry_id>", views.EntryDetailView.as_view()),
    path(
        "admin/catalogue/<str:kind>/<uuid:entry_id>/<str:action>",
        views.EntryActionView.as_view(),
    ),
]
