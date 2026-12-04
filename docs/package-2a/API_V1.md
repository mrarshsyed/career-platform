# `/api/v1` contracts (Package 2A)

**Base path:** `/api/v1`. The browser reaches it on the frontend origin (same-origin; see `IDENTITY_AND_SESSIONS.md`).

**Format:** JSON request and response bodies (`Content-Type: application/json`). Timestamps are ISO 8601 UTC. Identifiers are opaque UUID strings.

## Conventions

| Topic | Rule |
|---|---|
| Authentication | Session cookie `cp_session`. Endpoints marked **Session** return `401 not_authenticated` without a valid session. |
| CSRF | Every `POST`, `PUT`, `PATCH` and `DELETE` needs header `X-CSRFToken` matching cookie `cp_csrftoken` (obtained from `GET /auth/csrf`). A missing or wrong token returns `403 csrf_failed`. |
| Request ID | Every response has `X-Request-ID`. Error bodies repeat it. |
| Unknown fields | Request bodies with fields not listed in the contract are rejected with `400 invalid_request` (prevents mass assignment, e.g. a client-supplied `organization_id` or `role` where not allowed). |
| Ownership | Never taken from the client. The actor comes from the session, and the tenant from the server-validated active organization. |
| Concealment | Resources outside the caller's scope return `404 not_found`, not `403`, so that existence is not disclosed. |
| Pagination | Not needed in 2A: member lists are bounded by organization size, and the admin organization list is capped at 200 rows, newest first. Pagination arrives with the first unbounded resource. |

### Error envelope

```json
{
  "error": {
    "code": "invalid_request",
    "message": "Human-readable summary.",
    "request_id": "6f1c0e7e-1f5e-4c55-9d0e-1d1a8a2f3b4c",
    "fields": { "password": ["This password is too common."] }
  }
}
```

`fields` is present only for validation errors.

| HTTP | `code` | Meaning |
|---|---|---|
| 400 | `invalid_request` | Validation failed or unknown field (`fields` lists problems) |
| 400 | `invalid_token` | Verification, reset or invitation token is invalid, expired or already used |
| 400 | `invalid_credentials` | Sign-in failed (unknown email, wrong password or inactive account; indistinguishable) |
| 400 | `invalid_code` | MFA code or recovery code wrong |
| 401 | `not_authenticated` | No valid session (including a session past its absolute deadline) |
| 403 | `csrf_failed` | CSRF check failed |
| 403 | `email_not_verified` | Correct password, but the email is not verified yet. Unreachable for accounts created by the current flows, which have no usable password until they are verified; kept for older rows |
| 403 | `registration_closed` | `POST /auth/register` while public registration is switched off |
| 403 | `mfa_required` | Privileged access needs MFA in this session |
| 403 | `permission_denied` | Authenticated, but role or state does not allow the action |
| 403 | `no_active_organization` | Organization-scoped endpoint called without a valid active organization |
| 404 | `not_found` | Unknown resource or outside the caller's scope |
| 405 | `method_not_allowed` | Wrong method |
| 409 | `conflict` | State conflict (e.g. MFA already enrolled; last owner cannot be removed) |
| 429 | `throttled` | Rate limit exceeded; `Retry-After` header set |
| 500 | `server_error` | Unexpected failure (no details) |

### Shared object shapes

**`Me`**

```json
{
  "id": "uuid",
  "email": "ada@example.com",
  "full_name": "Ada Lovelace",
  "email_verified": true,
  "is_candidate": true,
  "platform_role": null,
  "mfa": { "required": false, "enrolled": false, "verified": false },
  "memberships": [
    {
      "id": "uuid",
      "organization": { "id": "uuid", "name": "Acme", "slug": "acme" },
      "role": "owner",
      "status": "active"
    }
  ],
  "active_organization": { "id": "uuid", "name": "Acme", "slug": "acme" },
  "access": { "career": true, "employer": false, "admin": false }
}
```

- `memberships` lists only active memberships in active organizations.
- `active_organization` is `null` unless a valid one is selected.
- `access` is computed server-side with the rules in `PERMISSIONS.md`. It is advisory for the UI; every endpoint enforces the rules itself.

**`Organization`:** `{ "id", "name", "slug" }`

**`Member`:**

```json
{
  "id": "membership-uuid",
  "user": { "id": "uuid", "full_name": "…", "email": "…" },
  "role": "recruiter",
  "status": "active",
  "created_at": "…",
  "updated_at": "…"
}
```

## Endpoints

### Health

| Method and path | Auth | Response |
|---|---|---|
| `GET /health` | Public | `200 {"status":"ok"}`. Process liveness only; no database query, so no data is exposed. |

### Authentication

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `GET /auth/csrf` | Public | none | `200 {"csrf":"issued"}` and cookie `cp_csrftoken` | none |
| `GET /auth/registration` | Public | none | `200 {"open": true or false}`: the server-side registration switch, used by the `/register` page | none |
| `POST /auth/register` | Public, **only while registration is open** | `{"email","full_name"}`. No password. | `202 {"status":"verification_sent"}`, always the same | `403 registration_closed` (checked before CSRF, throttling and validation); `400 invalid_request` (email format, `full_name` 1–150 characters, any other field such as `password`); `429` |
| `POST /auth/verify-email` | Public | `{"uid","token","password"}` | `200 {"status":"verified"}`; the account's first password is set and the email verified; any sessions are revoked | `400 invalid_token` (expired, reused, tampered, unknown `uid`, or an account that activates by invitation instead); `400 invalid_request` (`password` missing or failing the policy, checked only after the token is valid; the link stays usable); `429` |
| `POST /auth/verify-email/resend` | Public | `{"email"}` | `202 {"status":"verification_sent"}`, always the same | `400 invalid_request`; `429` |
| `POST /auth/login` | Public | `{"email","password"}` | `200 {"user": Me}`; any existing session in the browser is ended and a **new** session is created, never MFA-verified | `400 invalid_credentials`; `403 email_not_verified`; `429` |
| `POST /auth/logout` | Public (idempotent) | none | `204`; the current logical session ended, including a replacement key issued by a concurrent MFA verification; other sessions of the account stay signed in | `403 csrf_failed` |
| `POST /auth/password-reset/request` | Public | `{"email"}` | `202 {"status":"reset_requested"}`, always the same | `400 invalid_request` (malformed email only); `429` |
| `POST /auth/password-reset/confirm` | Public | `{"uid","token","new_password"}`, with a reset or an invitation token | `200 {"status":"password_reset"}`; all of the user's sessions revoked; the caller is **not** signed in | `400 invalid_token` (also: a reset token for an unverified account); `400 invalid_request` (password policy); `429` |
| `POST /auth/sessions/revoke-others` | Session | none | `200 {"revoked": <int>}` | `401` |

**Registration switch:**
- `PUBLIC_REGISTRATION_ENABLED` (backend environment) gates `POST /auth/register` and, through `GET /auth/registration`, the `/register` page.
- Default: closed in staging and production, open in development and test (CI). An explicit `true` or `false` always wins; any other value stops the backend at startup.
- While closed, existing accounts are unaffected: verification of already-registered accounts, sign-in, recovery and invitations keep working.

**Registration and activation (review finding 1):**
- Registration creates an unverified candidate **without a usable password** and emails a verification link. A password cannot be supplied: the field is rejected.
- The mailbox owner sets the first password when completing verification (`POST /auth/verify-email` with `password`). Any password an account held before verification is replaced, so a password chosen by someone who does not control the mailbox never becomes a credential.
- If the email already exists, no account is created. An unverified candidate receives a fresh verification link; any other account receives an "account already exists" notice. The response is identical in every case.
- Only plain candidate accounts activate by verification. A privileged account (any active membership or the platform-admin role) activates only by completing its invitation; its verification links are refused and no new ones are sent.

**Password recovery:**
- For a verified account, the request emails a reset link (1 h, single-use).
- For an unverified candidate, it emails the verification link instead, because that is where the first password is set. For an unverified privileged account it sends nothing (the invitation is the only activation path).
- A reset token never activates an unverified account. The response is always the same.

**Sign-in:**
- Accounts cannot sign in before activation, because they have no usable password.
- The session receives an absolute deadline from sign-in (14 days, or 12 hours while privileged; see `IDENTITY_AND_SESSIONS.md`).
- Privileged users receive a session that is authenticated but not MFA-verified. This includes signing in again from a session that was already MFA-verified: the earlier session is ended, so fresh MFA is required.

### MFA (privileged users only)

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `POST /auth/mfa/totp/setup` | Session, privileged, not enrolled | none | `200 {"secret","otpauth_uri","qr_svg"}` | `401`; `403 permission_denied` (not privileged); `409 conflict` (already enrolled) |
| `POST /auth/mfa/totp/confirm` | Session, privileged, setup started | `{"code"}` (6 digits) | `200 {"recovery_codes":["…" ×10], "user": Me}`; session MFA-verified and rotated | `400 invalid_code`; `401 not_authenticated` (session revoked while the request was in flight; enrollment rolled back); `409 conflict` (no pending setup, or already enrolled); `429` |
| `POST /auth/mfa/verify` | Session, privileged, enrolled | `{"code"}` or `{"recovery_code"}`, exactly one | `200 {"user": Me}`; session MFA-verified and rotated | `400 invalid_code`; `400 invalid_request` (both or neither field); `401 not_authenticated` (session revoked while the request was in flight; code not consumed); `409 conflict` (not enrolled); `429` |

**MFA flow (privileged user):**

```
POST /auth/login ──► Me.mfa = {required:true, verified:false}
   ├─ enrolled=false ─► POST /auth/mfa/totp/setup ─► scan QR ─► POST /auth/mfa/totp/confirm {code}
   │                                                           └─► recovery codes shown once; session verified
   └─ enrolled=true  ─► POST /auth/mfa/verify {code | recovery_code} ─► session verified
Employer/admin endpoints before verification ─► 403 mfa_required
```

**Concurrency (review finding 2):**
- Setup, confirmation and verification each run in one transaction that first locks the account row (`SELECT … FOR UPDATE`), so they are serialized per user.
- Codes are checked with django-otp's transaction-safe `verify_token`, which also locks the device row. One recovery code or one TOTP time step is accepted by at most one request; simultaneous duplicates get `400 invalid_code`.
- Concurrent confirmations produce exactly one confirmed TOTP device and one recovery-code set; the others get `409 conflict`.
- Partial unique indexes allow at most one confirmed TOTP device and one confirmed recovery-code device per user, even without the lock (migration `identity.0002`).
- A failed attempt's django-otp throttle increment commits; the failure is audited after the transaction.
- Rotation and revocation share the account lock. An MFA request whose session was revoked in flight gets `401 not_authenticated` and recreates nothing.

### Current user and organization context

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `GET /me` | Session | none | `200 Me` | `401` |
| `GET /session/organization` | Session, privileged, MFA | none | `200 {"active_organization": Organization or null, "role": "owner" or null}` | `401`; `403 mfa_required` |
| `PUT /session/organization` | Session, privileged, MFA | `{"organization_id"}` | `200 {"active_organization": Organization, "role": "…"}` | `404 not_found` (no active membership, suspended or removed membership, suspended organization, or unknown id; indistinguishable); `403 mfa_required`; `400 invalid_request` |
| `DELETE /session/organization` | Session | none | `204` | `401` |

**Active organization rules:**
- At MFA verification, the active organization is set automatically when the user has exactly one active membership.
- Every organization-scoped request re-reads the membership and organization from the database. If either is no longer active, the stored selection is cleared and the request fails with `403 no_active_organization`.

### Organization-scoped (employer)

Every request here requires all of:
- a session;
- MFA verified in this session;
- an active organization whose membership and organization are both active, re-checked on every request.

| Method and path | Roles | Request | Success | Errors |
|---|---|---|---|---|
| `GET /organization/members` | any active role | none | `200 {"organization": Organization, "members": [Member]}` (all statuses, active organization only) | `401`; `403 mfa_required`, `no_active_organization` |
| `GET /organization/members/{membership_id}` | any active role | none | `200 Member` | `404 not_found` (other organization or unknown) |
| `PATCH /organization/members/{membership_id}` | `owner`, `admin` | `{"role"?, "status"?}` (at least one) | `200 Member` | `403 permission_denied` (role not allowed; `admin` modifying an `owner` or granting `owner`; changing one's own membership); `404 not_found`; `409 conflict` (would leave no active owner; a defensive invariant that the current role rules make unreachable, IMP-052); `400 invalid_request` (unknown field such as `organization_id`, invalid value) |

`status` values: `active`, `suspended`, `removed`. `role` values: `owner`, `admin`, `recruiter`, `hiring_manager`. Each change is audited as `membership.updated`.

### Platform administration

| Method and path | Auth | Success | Errors |
|---|---|---|---|
| `GET /admin/organizations` | Session, `platform_role=platform_admin`, MFA | `200 {"organizations": [{"id","name","slug","status","member_count","created_at"}]}` (max 200, newest first) | `401`; `403 permission_denied` (not a platform admin); `403 mfa_required` |

Membership in an organization, any organization role, and being a candidate grant **no** platform administration access.

## Controlled provisioning (operator commands, not HTTP)

Run by an operator with server access. Each command is audited, with the actor recorded as the system.

| Command | Effect |
|---|---|
| `provision_organization --name --slug --owner-email --owner-name` | Creates the organization, and the owner account if it does not exist (password unusable). Sends an invitation unless the account is already verified with its own password. Audits `organization.created` and `membership.created`. |
| `provision_member --organization <slug> --email --name --role` | Adds a membership, creating the account if needed. Same invitation rule. Audits `membership.created`. |
| `provision_platform_admin --email --name` | Grants `platform_admin`, creating the account if needed. Same invitation rule. Audits `platform_role.granted`. |
| `resend_invitation --email` | Sends a new invitation to a provisioned account that has not completed one; the previous link stops working. Audits `invitation.resent`. |
| `reset_mfa --email` | Deletes the user's MFA devices and revokes their sessions, under the same account lock as enrollment. Audits `mfa.reset` and `session.revoked` (reason `mfa_reset`). |

**Invitation rule (review finding 1).** An account that is not yet verified, or has no usable password, must complete an invitation (72 h, single-use) before it can sign in. For an existing unverified account, provisioning:
- discards any password set before verification;
- invalidates outstanding verification and invitation links, which are bound to the password hash;
- revokes any sessions.

The privileges granted are therefore not effective until the mailbox owner completes the invitation, and MFA is still required after that. An existing **verified** account that set its own password (for example a candidate added to an employer) needs no invitation; it must still pass MFA before any privileged access.

Provisioned accounts are not candidates. Public registration with an existing email never creates or upgrades an account.
