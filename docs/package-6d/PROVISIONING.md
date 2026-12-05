# Provisioning the job-moderation permission (operators)

The job moderation screen (`/admin/jobs`) and its API need, on every request: an active account with `platform_role = platform_admin`, MFA verified in the current session, and a `moderate_jobs` grant. Provisioning a platform admin grants nothing; the migration grants it to nobody; `verify_employers`, `manage_catalogue` and `manage_ai` do not imply it.

Commands run on the backend host (`python manage.py …`; staging stack: `infrastructure/staging/compose.sh exec backend python manage.py …`). Each is audited with the system as actor.

## Grant

1. If needed, provision the admin: `python manage.py provision_platform_admin --email admin@example.test --name "Admin"`; the admin accepts the invitation and enrolls MFA.
2. `python manage.py grant_platform_permission --email admin@example.test --permission moderate_jobs`
3. The admin signs in, verifies MFA and opens *Jobs*.

## Remove

`python manage.py revoke_platform_permission --email admin@example.test --permission moderate_jobs`

Takes effect on the admin's next request, including in open sessions. Removal and a hold or lift are serialized on the admin's account row: if the removal commits first, a hold or lift already under way is refused and audited (`job.moderation_denied`) and nothing changes; otherwise the removal waits for it to commit. Holds the admin placed stay in force after removal; another moderator lifts them.

## After deploying Package 6D

- Nobody can moderate jobs until an operator grants `moderate_jobs`.
- No job changes on deploy: the new table starts empty, and every job keeps its visibility.
- There is no operator command to place or lift a hold; use the screen or API.
- Employers are not notified of a hold (out of scope); they see it on their job screens, without the reason.
