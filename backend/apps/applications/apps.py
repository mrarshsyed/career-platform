from django.apps import AppConfig


class ApplicationsConfig(AppConfig):
    """Package 5B: candidate applications with immutable snapshots."""

    name = "apps.applications"
    label = "applications"
    default_auto_field = "django.db.models.BigAutoField"
