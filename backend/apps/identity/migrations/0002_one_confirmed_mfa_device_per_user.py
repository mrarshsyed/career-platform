"""At most one confirmed TOTP device and one confirmed recovery-code device per user.

Enrollment is serialized by locking the account row (apps/identity/views.py); these
partial unique indexes make conflicting confirmed devices impossible even if a future
code path forgets the lock. The tables belong to django-otp, so plain SQL is used.
"""

from django.db import migrations

INDEXES = (
    ("identity_one_confirmed_totp_per_user", "otp_totp_totpdevice"),
    ("identity_one_confirmed_static_per_user", "otp_static_staticdevice"),
)


class Migration(migrations.Migration):
    dependencies = [
        ("identity", "0001_initial"),
        ("otp_totp", "0003_add_timestamps"),
        ("otp_static", "0003_add_timestamps"),
    ]

    operations = [
        migrations.RunSQL(
            sql=f'CREATE UNIQUE INDEX "{name}" ON "{table}" ("user_id") WHERE "confirmed";',
            reverse_sql=f'DROP INDEX "{name}";',
        )
        for name, table in INDEXES
    ]
