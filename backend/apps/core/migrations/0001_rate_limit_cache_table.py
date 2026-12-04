"""Create the database cache table used for rate-limit counters, so ``migrate`` is enough.

``createcachetable`` is idempotent and does nothing for non-database caches (tests).
"""

from django.core.management import call_command
from django.db import migrations


def create_cache_table(apps, schema_editor):
    call_command("createcachetable", database=schema_editor.connection.alias, verbosity=0)


class Migration(migrations.Migration):
    operations = [migrations.RunPython(create_cache_table, migrations.RunPython.noop)]
