"""Applications keep their submitted data: the database rejects any UPDATE that
changes it, and any status change other than submitted → withdrawn
(docs/package-5b/README.md, *Immutability*)."""

from django.db import migrations

FORWARD = """
CREATE FUNCTION applications_application_immutable() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.job_id IS DISTINCT FROM OLD.job_id
       OR NEW.candidate_id IS DISTINCT FROM OLD.candidate_id
       OR NEW.snapshot IS DISTINCT FROM OLD.snapshot
       OR NEW.job_snapshot IS DISTINCT FROM OLD.job_snapshot
       OR NEW.profile_revision IS DISTINCT FROM OLD.profile_revision
       OR NEW.submitted_at IS DISTINCT FROM OLD.submitted_at THEN
        RAISE EXCEPTION 'applications_application submitted data is immutable'
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NOT (OLD.status = 'submitted' AND NEW.status = 'withdrawn') THEN
        RAISE EXCEPTION 'applications_application status % -> % rejected', OLD.status, NEW.status
            USING ERRCODE = 'insufficient_privilege';
    END IF;
    RETURN NEW;
END;
$$;

CREATE TRIGGER applications_application_immutable
    BEFORE UPDATE ON applications_application
    FOR EACH ROW EXECUTE FUNCTION applications_application_immutable();
"""

REVERSE = """
DROP TRIGGER IF EXISTS applications_application_immutable ON applications_application;
DROP FUNCTION IF EXISTS applications_application_immutable();
"""


class Migration(migrations.Migration):
    dependencies = [("applications", "0001_initial")]
    operations = [migrations.RunSQL(FORWARD, REVERSE)]
