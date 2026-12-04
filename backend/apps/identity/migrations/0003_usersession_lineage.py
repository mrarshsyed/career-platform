"""Logical session lineage on the session registry.

Each existing entry becomes its own lineage (a callable default on AddField would
give every existing row the same value), then the column becomes non-null.
"""

import uuid

from django.db import migrations, models


def assign_lineages(apps, schema_editor):
    UserSession = apps.get_model("identity", "UserSession")
    for entry in UserSession.objects.filter(lineage__isnull=True).only("pk"):
        UserSession.objects.filter(pk=entry.pk).update(lineage=uuid.uuid4())


class Migration(migrations.Migration):
    dependencies = [("identity", "0002_one_confirmed_mfa_device_per_user")]

    operations = [
        migrations.AddField(
            model_name="usersession",
            name="lineage",
            field=models.UUIDField(null=True),
        ),
        migrations.RunPython(assign_lineages, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="usersession",
            name="lineage",
            field=models.UUIDField(db_index=True, default=uuid.uuid4),
        ),
        migrations.AddField(
            model_name="usersession",
            name="replaced_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
    ]
