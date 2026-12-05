from django.apps import AppConfig


class DocumentsConfig(AppConfig):
    name = "apps.documents"
    default_auto_field = "django.db.models.BigAutoField"

    def ready(self):
        from . import ai_task  # registers the cv.extract gateway task

        ai_task.register()
