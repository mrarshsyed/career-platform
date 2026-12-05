from django.apps import AppConfig


class IdentityConfig(AppConfig):
    name = "apps.identity"
    label = "identity"

    def ready(self) -> None:
        from . import emails, signals  # noqa: F401  (signals: session registry handlers)

        emails.register_renderers()
