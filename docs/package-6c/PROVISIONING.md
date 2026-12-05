# Provisioning the AI-management permission (operators)

The AI controls screen (`/admin/ai`) and its API need, on every request: an active account with `platform_role = platform_admin`, MFA verified in the current session, and a `manage_ai` grant. Provisioning a platform admin grants nothing; the migration grants it to nobody; `verify_employers` and `manage_catalogue` do not imply it.

Commands run on the backend host (`python manage.py …`; staging stack: `infrastructure/staging/compose.sh exec backend python manage.py …`). Each is audited with the system as actor.

## Grant

1. If needed, provision the admin: `python manage.py provision_platform_admin --email admin@example.test --name "Admin"`; the admin accepts the invitation and enrolls MFA.
2. `python manage.py grant_platform_permission --email admin@example.test --permission manage_ai`
3. The admin signs in, verifies MFA and opens *AI management*.

## Remove

`python manage.py revoke_platform_permission --email admin@example.test --permission manage_ai`

Takes effect on the admin's next request, including in open sessions. Removal and a settings change are serialized on the admin's account row: if the removal commits first, a change already under way is refused and audited (`ai.controls_access_denied`) and nothing changes; otherwise the removal waits for the change to commit.

## After deploying Package 6C

- Nobody can open the AI controls until an operator grants `manage_ai`. Keep holders few: the permission can stop all AI features and change budgets.
- Nothing about AI behaviour changes on deploy: the emergency switch keeps its state, and the candidate budget keeps following `AI_CANDIDATE_MONTHLY_TOKENS` until an admin sets a value.
- The operator commands keep working and use the same service: `ai_gateway enable|disable --reason …` and `ai_budget set …` now audit old and new values, and report `(unchanged)` for a no-op.
- The environment switch (`AI_GATEWAY_ENABLED`, `AI_PROVIDER`) is still set only in the deployment configuration; the screen cannot turn it on.
- Set each month's platform budget before the month starts (screen: *next month*; or `ai_budget set --scope platform --month YYYY-MM --limit …`); without it every AI request that month is refused.
