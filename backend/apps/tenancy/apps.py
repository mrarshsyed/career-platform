from django.apps import AppConfig


class TenancyConfig(AppConfig):
    name = "apps.tenancy"
    label = "tenancy"

    def ready(self) -> None:
        from apps.identity import extensions

        from . import context

        extensions.register(context.PROVIDER)

        from . import signup

        signup.register_renderers()
