# Package 6A: Admin Permissions and Employer Verification (design record)

Written and committed **before implementation**. Base: `main` at `ae39d70` (Package 5C merge, PR #15). Branch: `milestone/6a-admin-permissions`.

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Changed and added responses and error codes |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests for this package |
| [PROVISIONING.md](PROVISIONING.md) | How operators grant and remove the verification permission, and provision the first authorized admin |
| [REVIEW_FIXES.md](REVIEW_FIXES.md) | Independent review findings on PR #16 and their fixes |

## Scope (as approved)

1. **Restrict verification authority.** Verifying or revoking an employer requires an active platform admin, MFA verified in the session, **and an explicit `verify_employers` permission grant**. Enforced on the backend; the admin screen shows the verify and revoke controls only to admins holding the grant. Being a platform admin no longer suffices, and provisioning a platform admin grants nothing.
2. **Pause employer applicant access while an organization is not verified.** Reuses `Organization.verification_status` (5A). Job visibility is unchanged. Every employer applicant route (list, detail, status change, note) returns `403 organization_unverified` until the organization is verified again. Checked on every request, so existing sessions are paused at once. Candidates keep reading their own applications and can withdraw active ones.
3. **Audit.** Verification and revocation record the actor, the time, and the prior and new verification state; grants and removals of the permission are audited. No snapshot, profile or note content in any metadata.

**Not in scope:** master data, broader admin role redesign (Super Admin, moderation, AI admin roles), granting through the admin UI, notifications to the employer, deployment, live candidate data.

## Decisions taken in this record (flagged for review)

| # | Decision | Why |
|---|---|---|
| DEC-6A-1 | **One named permission, `verify_employers`, stored as a grant row** (`identity.PlatformPermissionGrant`: user, permission, `granted_at`; unique per user and permission). It is effective only while the account is active, holds `platform_role = platform_admin` and has verified MFA in the session. | The matrix asks for a "designated trust role + MFA". A grant table names the permission explicitly without redesigning `platform_role` (out of scope); later admin permissions can reuse the table. |
| DEC-6A-2 | **Granted and removed only by operators** through audited management commands (`grant_platform_permission`, `revoke_platform_permission`). No API or screen can grant it. | No self-escalation; matches how platform admins are provisioned today (2A). |
| DEC-6A-3 | **Applicant access is paused whenever the organization is not `verified`**, whatever the job's state. `403 organization_unverified` after the job and role checks. | Reuses the existing state; the role check stays first so recruiters still see `403 permission_denied` and out-of-scope jobs still `404`. |
| DEC-6A-4 | **Every applicant route, read or write, takes `FOR SHARE` on the organization row** and builds its whole response (list rows, or the detail with snapshot and notes) in that same transaction; writes then take `FOR UPDATE` on the application (lock order organization → application). Verification changes take `FOR UPDATE` on the organization (5A). Reads were added in review fix 2. | Serializes reads and writes against a concurrent revocation: whichever commits first wins; the other sees the committed state. A revoked organization's applicant data is never returned once the revocation has committed. Same pattern as 5B submissions. |
| DEC-6A-9 | **The verification change rechecks the grant inside its transaction**, after `FOR UPDATE` on the admin's own user row, the lock `grant_platform_permission` and `revoke_platform_permission` take (review fix 1). Lock order: user row, then organization row. | A grant removal and a verification change cannot interleave: if the removal commits first the attempt is denied and audited without changing the organization; otherwise the removal waits for the change to commit. |
| DEC-6A-5 | **Reverification restores access only through the existing 5C checks**, re-evaluated on every request (active organization, active membership, MFA, owner or admin role, job in the organization). Nothing is cached or copied at revocation. | A member removed or demoted during the pause stays without access. |
| DEC-6A-6 | **Supersedes part of DEC-5C-3**: employers no longer keep reviewing after revocation. A job closing or expiring still does not pause review. | As instructed for 6A. |
| DEC-6A-7 | **Refused verification attempts by a platform admin without the grant are audited** (`organization.verification_denied`, outcome `denied`, `reason: permission`). | An attempted privileged action by an admin is worth recording; other refusals (`401`, non-admins, missing MFA) are unchanged from 5A. |
| DEC-6A-8 | **Existing platform admins lose the ability to verify** until an operator grants the permission. The migration grants nothing. | "Avoid granting it automatically to every admin." Operators must grant it explicitly after deploying (PROVISIONING.md). |

## Order of checks

Verification route: authentication (`401`), `platform_admin` (`403 permission_denied`), MFA (`403 mfa_required`), `verify_employers` grant (`403 permission_denied`, audited), then inside the transaction: lock the admin's user row and recheck active account, role and grant (`403 permission_denied`, audited, organization unchanged), organization lookup and lock (`404`), state (`409 invalid_transition`).

Employer applicant routes: authentication, employer membership, MFA, active organization, job in the active organization (`404`), owner or admin (`403 permission_denied`), organization verified (`403 organization_unverified`), application within that job (`404`), then state rules (`409`).

## Data model and migration

`identity.0004_platformpermissiongrant` creates the table only. No row is created; nothing changes for existing data. Reversible (drops the table and with it all grants; re-grant after re-applying).

| Field | Notes |
|---|---|
| `id` | big auto |
| `user` | FK user, `PROTECT` |
| `permission` | `verify_employers` (check constraint) |
| `granted_at` | datetime |

Unique `(user, permission)`.

## Audit

| Event | Actor | Target / organization | Metadata |
|---|---|---|---|
| `organization.verified`, `organization.verification_revoked` | admin | organization | `from_status`, `to_status`, `changes` (5A, kept) |
| `organization.verification_denied` | admin | organization if it exists | `reason: permission` |
| `platform_permission.granted`, `platform_permission.revoked` | system (operator command) | target user | `permission`, `source` |

`permission` is added to the metadata allow-list. The event's `created_at` is the time.

## Screens

| Route | Change |
|---|---|
| `/admin/organizations` | Action column and confirmation only when `permissions.verify_organizations`; otherwise a notice that verification needs the employer-verification permission |
| `/employer/jobs`, `/employer/jobs/<id>` | Unverified notice says applicant review is paused; the *Applicants* link is replaced by a paused note |
| `/employer/jobs/<id>/applicants[/<applicationId>]` | `organization_unverified` shows a paused state instead of the data |
| `/career/applications` | Unchanged |

No background task, AI call, notification or new dependency.

## Implementation status

| Area | Status |
|---|---|
| Verification permission | **Implemented:** `identity.PlatformPermissionGrant` (`identity.0004`); `has_platform_permission` re-reads the grant, role, active flag and MFA on every request; `HasPlatformPermission` on `POST /admin/organizations/<id>/verification`; refused attempts by admins without the grant audited (`organization.verification_denied`) |
| Grant and removal | **Implemented:** `grant_platform_permission` (refuses unknown accounts and non-admins; idempotent) and `revoke_platform_permission`, each audited (`platform_permission.granted` / `.revoked`); `provision_platform_admin` unchanged and grants nothing |
| Admin screen | **Implemented:** `/admin/organizations` shows the Action column and confirmation only when `permissions.verify_organizations` is true; otherwise a *View only* notice |
| Applicant pause | **Implemented:** `apps/applications/pipeline.py` checks verification after the job and role checks on every applicant route (`403 organization_unverified`); list, detail, status changes and notes hold `FOR SHARE` on the organization row while the check runs and the response is built (`employer_views.py`, review fix 2); tested with real concurrent transactions in both orders, and shown to fail without the lock |
| Grant removal ordering | **Implemented (review fix 1):** the verification change rechecks the grant under the admin's user-row lock; tested in both orders and shown to fail without the lock |
| Employer screens | **Implemented:** paused state (with page heading) on the applicant list and detail, including when a write is refused mid-session; paused note instead of the *Applicants* link in the job editor; unverified notice mentions applicant review |
| Candidate | **Unchanged and tested:** list, detail and withdrawal work during the pause; a withdrawal is not blocked by an in-flight revocation |
| Audit | **Implemented:** verification events gain `from_status` and `to_status` (the 5A `changes` entry is kept); `permission` added to the allow-list; no applicant, profile or note content (tested) |
| Simulated | Nothing. Synthetic data in tests only |
| Broader admin roles, granting through the UI, notifications, master data, deployment | **Missing (not in scope)** |

## Migration notes

- `identity.0004_platformpermissiongrant` only creates a table. It is safe to apply with the application running and is reversible (`migrate identity 0003` drops the table and every grant; re-grant afterwards).
- **After deploying, nobody can verify or revoke employers** until an operator grants `verify_employers` (PROVISIONING.md, *After deploying Package 6A*). Existing platform admins keep read access to `/admin/organizations`.
- No data migration: organizations keep their verification state. Any organization currently `unverified` that has applications (verification was revoked under 5C) is paused immediately on deploy.

## Limitations

- Grants are managed only through operator commands; there is no screen listing who holds the permission (use the audit events or the `identity_platformpermissiongrant` table). Grants are not time-limited.
- No command removes the `platform_admin` role itself; removing it (directly in the database today) makes any grant inert.
- Employers are not notified when verification is revoked or restored; they see the paused state on their next request.
- Reads and writes are serialized with revocation (DEC-6A-4, review fix 2). A request that started before the revocation committed returns its data (the revocation waited for it); a page already rendered in the browser keeps its content until it is reloaded or the next action is refused.
- Applicant reads now hold a share lock for the length of the request, so a revocation waits for in-flight reads (at most 200 rows or 200 notes each). Share locks do not block one another, so employer reads do not block each other.
- The verification change locks the admin's own user row; a sign-in, MFA step or session operation on that same account waits briefly for it, and vice versa.
- An unknown organization ID returns `403` (not `404`) to an admin without the grant, because the grant is checked first.
- The pause also applies to organizations that were never verified; they cannot have applications, so nothing changes for them in practice.
