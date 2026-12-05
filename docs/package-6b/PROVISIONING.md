# Provisioning the catalogue-management permission (operators)

Using `/admin/master-data` or any `/api/v1/admin/catalogue/*` route requires, at request time: an active account with `platform_role = platform_admin`, MFA verified in the current session, and a `manage_catalogue` grant. Provisioning a platform admin does **not** grant it, holding `verify_employers` does not grant it, and the migrations grant it to nobody (DEC-6B-1).

The commands are the Package 6A ones (`docs/package-6a/PROVISIONING.md`); they run on the backend host (`python manage.py …`; in the staging stack `infrastructure/staging/compose.sh exec backend python manage.py …`), each in one transaction with its own request ID and an audit event with the system as actor.

## Granting

1. If needed, provision the platform admin and let them accept the invitation and enroll MFA (6A *First authorized admin*, steps 1 and 2).
2. `python manage.py grant_platform_permission --email curator@example.test --permission manage_catalogue`
3. The admin reloads `/admin/master-data`; no new sign-in is needed.

Refuses unknown emails and accounts that are not platform admins; granting twice is a no-op.

## Removing

`python manage.py revoke_platform_permission --email curator@example.test --permission manage_catalogue`

Takes effect on the admin's next request, in open sessions too. A catalogue write and the removal are serialized on the admin's account row: if the removal commits first, a write already under way is refused (`403`, audited as `catalogue.access_denied`) and changes nothing; if the write started first, the removal waits for it to commit.

## After deploying Package 6B

Nobody can open the catalogue until granted. Grant `manage_catalogue` to the designated curators only, and review `platform_permission.granted` / `.revoked` events. The catalogue starts empty; production content needs separate approval (DEC-6B-11).

## Audit events

| Event | When |
|---|---|
| `platform_permission.granted` / `.revoked` (metadata `permission: manage_catalogue`) | grant or removal by command |
| `catalogue.access_denied` | a platform admin without the grant attempted a catalogue write |
| `catalogue.{occupation,skill,link}.{created,updated,approved,retired}` | catalogue changes (README *Audit*) |
