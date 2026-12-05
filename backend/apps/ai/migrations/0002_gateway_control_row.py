"""Create the emergency switch row (enabled). The gateway stays off until the
environment enables it (AI_GATEWAY_ENABLED and AI_PROVIDER); a missing row would
count as disabled."""

from django.db import migrations


def create(apps, schema_editor):
    apps.get_model("ai", "GatewayControl").objects.get_or_create(pk=1, defaults={"enabled": True})


class Migration(migrations.Migration):
    dependencies = [("ai", "0001_initial")]

    operations = [migrations.RunPython(create, migrations.RunPython.noop)]
