from django.apps import AppConfig


class CareersConfig(AppConfig):
    """Package 4: career analysis and the read-only Career Agent."""

    name = "apps.careers"
    default_auto_field = "django.db.models.BigAutoField"

    def ready(self):
        from . import agent  # registers the career.agent_answer gateway task

        agent.register()
