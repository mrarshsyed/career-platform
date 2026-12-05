"""Package 5C: the employer pipeline (docs/package-5c/README.md, *Data model and
migration*).

Existing rows are preserved: submitted stays submitted and withdrawn stays withdrawn,
``revision`` starts at 1 and ``status_changed_at`` is backfilled from the withdrawal or
submission time. The trigger keeps every Package 5B immutability check and allows only
the pipeline transitions.

Rollback: do not reverse this migration on data that matters. Reversing it drops the
``applications_applicationnote`` table, so every employer note is lost even when every
application status is still compatible with Package 5B, and it fails outright once any
row has a 5C status. Restore the pre-migration backup instead
(docs/infrastructure/STAGING.md, *Rollback across a migration*)."""

import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

IMMUTABLE_CHECK = """
    IF NEW.job_id IS DISTINCT FROM OLD.job_id
       OR NEW.candidate_id IS DISTINCT FROM OLD.candidate_id
       OR NEW.snapshot IS DISTINCT FROM OLD.snapshot
       OR NEW.job_snapshot IS DISTINCT FROM OLD.job_snapshot
       OR NEW.profile_revision IS DISTINCT FROM OLD.profile_revision
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
        RAISE EXCEPTION 'applications_application submitted data is immutable'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
"""

PIPELINE_FUNCTION = (
    """
CREATE OR REPLACE FUNCTION applications_application_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
"""
    + IMMUTABLE_CHECK
    + """
    IF NEW.status IS DISTINCT FROM OLD.status AND NOT (
           (OLD.status = 'submitted' AND NEW.status IN ('in_review', 'rejected', 'withdrawn'))
        OR (OLD.status = 'in_review' AND NEW.status IN ('shortlisted', 'rejected', 'withdrawn'))
        OR (OLD.status = 'shortlisted' AND NEW.status IN ('rejected', 'withdrawn'))
    ) THEN
        RAISE EXCEPTION 'applications_application status % -> % rejected', OLD.status, NEW.status
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NEW.revision < OLD.revision THEN
        RAISE EXCEPTION 'applications_application revision cannot decrease'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
END;
$$;
"""
)

# The Package 5B function body (migration 0002), restored on reverse.
PACKAGE_5B_FUNCTION = (
    """
CREATE OR REPLACE FUNCTION applications_application_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
"""
    + IMMUTABLE_CHECK
    + """
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NOT (OLD.status = 'submitted' AND NEW.status = 'withdrawn') THEN
        RAISE EXCEPTION 'applications_application status % -> % rejected', OLD.status, NEW.status
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
END;
$$;
"""
)

BACKFILL = """
UPDATE applications_application
   SET status_changed_at = COALESCE(withdrawn_at, submitted_at)
 WHERE status_changed_at IS NULL;
"""


class Migration(migrations.Migration):
    dependencies = [
        ("applications", "0002_immutable_snapshot_trigger"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.RemoveConstraint(
            model_name="application", name="applications_status_withdrawn_at"
        ),
        migrations.AlterField(
            model_name="application",
            name="status",
            field=models.CharField(
                choices=[
                    ("submitted", "Submitted"),
                    ("in_review", "In Review"),
                    ("shortlisted", "Shortlisted"),
                    ("rejected", "Rejected"),
                    ("withdrawn", "Withdrawn"),
                ],
                default="submitted",
                max_length=16,
            ),
        ),
        migrations.AddField(
            model_name="application",
            name="revision",
            field=models.PositiveIntegerField(default=1),
        ),
        migrations.AddField(
            model_name="application",
            name="status_changed_at",
            field=models.DateTimeField(null=True),
        ),
        migrations.AddField(
            model_name="application",
            name="status_changed_by",
            field=models.ForeignKey(
                blank=True,
                null=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name="+",
                to=settings.AUTH_USER_MODEL,
            ),
        ),
        migrations.RunSQL(PIPELINE_FUNCTION, PACKAGE_5B_FUNCTION),
        migrations.RunSQL(BACKFILL, migrations.RunSQL.noop),
        migrations.AlterField(
            model_name="application",
            name="status_changed_at",
            field=models.DateTimeField(),
        ),
        migrations.AddConstraint(
            model_name="application",
            constraint=models.CheckConstraint(
                condition=models.Q(
                    status__in=["submitted", "in_review", "shortlisted", "rejected", "withdrawn"]
                ),
                name="applications_status_valid",
            ),
        ),
        migrations.AddConstraint(
            model_name="application",
            constraint=models.CheckConstraint(
                condition=models.Q(
                    models.Q(
                        models.Q(("status", "withdrawn"), _negated=True),
                        ("withdrawn_at__isnull", True),
                    ),
                    models.Q(("status", "withdrawn"), ("withdrawn_at__isnull", False)),
                    _connector="OR",
                ),
                name="applications_status_withdrawn_at_v2",
            ),
        ),
        migrations.CreateModel(
            name="ApplicationNote",
            fields=[
                (
                    "id",
                    models.UUIDField(
                        default=uuid.uuid4, editable=False, primary_key=True, serialize=False
                    ),
                ),
                ("body", models.TextField(max_length=2000)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                (
                    "application",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="notes",
                        to="applications.application",
                    ),
                ),
                (
                    "author",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.PROTECT,
                        related_name="+",
                        to=settings.AUTH_USER_MODEL,
                    ),
                ),
            ],
            options={
                "indexes": [
                    models.Index(
                        fields=["application", "created_at"],
                        name="application_applica_2efad0_idx",
                    )
                ],
            },
        ),
    ]
