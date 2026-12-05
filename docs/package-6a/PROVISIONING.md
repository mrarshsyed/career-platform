# Provisioning the employer-verification permission (operators)

Verifying or revoking an employer requires three things at request time: an active account with `platform_role = platform_admin`, MFA verified in the current session, and a `verify_employers` grant. Provisioning a platform admin does **not** grant it, and the migration grants it to nobody.

All commands run on the backend host (`python manage.py …`; in the staging stack `infrastructure/staging/compose.sh exec backend python manage.py …`). Each runs in one transaction with its own request ID and writes an audit event with the system as actor.

## First authorized admin

1. Provision the platform admin (sends a 72-hour invitation):
   `python manage.py provision_platform_admin --email admin@example.test --name "Admin"`
2. The admin accepts the invitation, sets a password and enrolls MFA.
3. Grant the permission:
   `python manage.py grant_platform_permission --email admin@example.test --permission verify_employers`
   (Step 3 may run before step 2; the grant is inert until the account is active, is a platform admin and has verified MFA.)
4. The admin signs in, verifies MFA and sees Verify/Revoke on `/admin/organizations`.

The command refuses an unknown email and an account that is not a platform admin. Granting twice is a no-op (no second audit event).

## Removing the permission

`python manage.py revoke_platform_permission --email admin@example.test --permission verify_employers`

Takes effect on the admin's next request, including in sessions already open; no sign-out is needed. Removal and a verification change are serialized on the admin's account row: if the removal commits first, an attempt already under way is denied and audited (`organization.verification_denied`) and the organization is unchanged; if the verification change started first, the command waits until it has committed, then removes the grant. Removing an account's `platform_admin` role (no command exists today) also makes any grant inert.

## After deploying Package 6A

Existing platform admins can still list organizations but can no longer verify or revoke until granted. Grant the permission to each designated admin with step 3. Keep the number of holders small and review `platform_permission.granted` / `platform_permission.revoked` audit events.

## Audit events

| Event | When |
|---|---|
| `platform_permission.granted` | grant command created a grant (metadata: `permission`, `source`) |
| `platform_permission.revoked` | revoke command removed a grant |
| `organization.verification_denied` | an admin without the grant tried to verify or revoke |
