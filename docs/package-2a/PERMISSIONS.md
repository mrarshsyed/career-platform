# Route and API permission matrix (Package 2A)

Default deny. Every rule is enforced by the **backend API** on every request. The frontend route boundary repeats the check on every page render, so no protected shell content is sent to a caller without access. It is not relied on as the security boundary.

## Access rules

| Area | Allowed when (all must hold) |
|---|---|
| Career (`/career`, candidate APIs) | Signed in; `is_active`; `is_candidate`; email verified |
| Employer (`/employer`, `/session/organization`, `/organization/*`) | Signed in; `is_active`; MFA verified in this session; at least one `active` membership in an `active` organization. Organization-scoped APIs also need a valid active organization, with role rules per action. |
| Platform administration (`/admin`, `/admin/*` APIs) | Signed in; `is_active`; `platform_role=platform_admin`; MFA verified in this session |

**Every area:**
- The session must be within its absolute deadline: 14 days from sign-in for candidates, 12 hours from sign-in while the account is privileged. Privilege is re-read on every request (`IDENTITY_AND_SESSIONS.md`).
- "Signed in" implies an activated account. Accounts get a usable password only by verification (candidates) or by invitation (provisioned accounts), so an unactivated account holds no session and no grant made to it is effective.
- MFA is required for **every** employer role (`owner`, `admin`, `recruiter`, `hiring_manager`) and for platform administrators, in every session. A new password sign-in always starts a new session without MFA verification, even from a session that was verified.

## Frontend routes by caller state

**Key:**
- **Sign in** = redirect to `/sign-in?next=<path>`.
- **MFA** = redirect to `/mfa?next=<path>`.
- **Denied** = permission-denied page. No area navigation or content is rendered, and the page is `noindex`.

| Caller | `/career/**` | `/employer/**` | `/admin/**` | Auth pages | `/design-system/**` |
|---|---|---|---|---|---|
| Anonymous | Sign in | Sign in | Sign in | Allowed | Development builds only; 404 in staging and production |
| Candidate, email unverified | Sign in (cannot sign in: no password until verification) | Sign in | Sign in | Allowed | Same |
| Provisioned account, invitation not completed | Sign in (cannot sign in: no usable password) | Sign in | Sign in | Allowed | Same |
| Session past its absolute deadline | Sign in | Sign in | Sign in | Allowed | Same |
| Candidate, verified | **Allowed** | Denied | Denied | Allowed | Same |
| Employer member, before MFA | Denied (unless also a candidate) | MFA | Denied | Allowed | Same |
| Employer member, after MFA | Denied (unless also a candidate) | **Allowed** | Denied | Allowed | Same |
| Member with only suspended or removed memberships | Denied | Denied, from the next request | Denied | Allowed | Same |
| Platform admin, before MFA | Denied | Denied (unless also a member) | MFA | Allowed | Same |
| Platform admin, after MFA | Denied | Denied (unless also a member) | **Allowed** | Allowed | Same |
| Backend unreachable or unexpected error | Service unavailable page (fail closed) | Same | Same | Forms show an error | Same |

**Auth pages:** `/sign-in`, `/verify-email`, `/password-reset`, `/password-reset/confirm`, `/mfa`. They are public in every environment and contain no account data until signed in.

**`/register`:** rendered per request and gated by the backend's `PUBLIC_REGISTRATION_ENABLED` switch through `GET /api/v1/auth/registration`. Closed (the default in staging and production) or unreachable gives `404`. The API (`POST /auth/register`) applies the same switch itself (`403 registration_closed`), so the page is never the only gate.

## Organization roles (employer API)

| Action | `owner` | `admin` | `recruiter` | `hiring_manager` | Candidate | Platform admin |
|---|---|---|---|---|---|---|
| List or read members of the active organization | yes | yes | yes | yes | no | no (not by role alone) |
| Change a member's role or status | yes | yes, except owner memberships and granting `owner` | no | no | no | no |
| Change own membership | no | no | no | no | no | no |
| Leave the organization without an active owner | no (`409`) | no | no | no | no | no |
| Read or modify another organization's records (any id substitution) | no (`404`) | no | no | no | no | no |
| Read private candidate records | no | no | no | no | own only (`/me`) | no (no endpoint in 2A) |
| List organizations (platform view) | no | no | no | no | no | yes, with MFA |

## Tenant isolation rules

1. **Tenant source:**
   - The organization comes only from the server-side active organization in the session.
   - That selection is accepted only after verifying an active membership.
   - It is re-verified on every request.
2. **Body and query fields:**
   - No endpoint accepts an organization identifier in a request body or query string, except `PUT /session/organization`, which validates membership.
   - Unknown body fields are rejected (`400`), and query parameters are ignored.
3. **Every query is scoped:**
   - Organization-scoped queries filter on the active organization.
   - An identifier from another organization behaves exactly like a non-existent one (`404`).
4. **Suspension and removal:**
   - A suspended or removed membership, or a suspended organization, loses access on the next request.
   - No cache of membership state exists.
5. **Candidate identities:**
   - They are global and belong to no organization.
   - No employer endpoint returns users who are not members of the caller's active organization.
6. **Platform role is separate:**
   - Platform administration needs the explicit `platform_admin` role and MFA.
   - Organization roles never grant it, and `platform_admin` grants no organization access by itself.
