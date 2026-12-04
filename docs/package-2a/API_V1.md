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
| 401 | `not_authenticated` | No valid session |
| 403 | `csrf_failed` | CSRF check failed |
| 403 | `email_not_verified` | Correct password, but the email is not verified yet |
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
| `POST /auth/register` | Public | `{"email","password","full_name"}` | `202 {"status":"verification_sent"}`, always the same | `400 invalid_request` (email format, password policy, `full_name` 1–150 characters); `429` |
| `POST /auth/verify-email` | Public | `{"uid","token"}` | `200 {"status":"verified"}` | `400 invalid_token` (expired, reused, tampered, unknown `uid`); `429` |
| `POST /auth/verify-email/resend` | Public | `{"email"}` | `202 {"status":"verification_sent"}`, always the same | `400 invalid_request`; `429` |
| `POST /auth/login` | Public | `{"email","password"}` | `200 {"user": Me}`; session created and rotated | `400 invalid_credentials`; `403 email_not_verified`; `429` |
| `POST /auth/logout` | Public (idempotent) | none | `204`; current session ended | `403 csrf_failed` |
| `POST /auth/password-reset/request` | Public | `{"email"}` | `202 {"status":"reset_requested"}`, always the same | `400 invalid_request` (malformed email only); `429` |
| `POST /auth/password-reset/confirm` | Public | `{"uid","token","new_password"}` | `200 {"status":"password_reset"}`; all of the user's sessions revoked; the caller is **not** signed in | `400 invalid_token`; `400 invalid_request` (password policy); `429` |
| `POST /auth/sessions/revoke-others` | Session | none | `200 {"revoked": <int>}` | `401` |

**Registration:**
- Creates an unverified candidate and emails a verification link.
- If the email already exists, no account is created, and the existing owner receives a notice instead.
- The response is identical in both cases.

**Sign-in:**
- Sign-in is refused (`email_not_verified`) until verification.
- Privileged users receive a session that is authenticated but not MFA-verified.

### MFA (privileged users only)

| Method and path | Auth | Request | Success | Errors |
|---|---|---|---|---|
| `POST /auth/mfa/totp/setup` | Session, privileged, not enrolled | none | `200 {"secret","otpauth_uri","qr_svg"}` | `401`; `403 permission_denied` (not privileged); `409 conflict` (already enrolled) |
| `POST /auth/mfa/totp/confirm` | Session, privileged, setup started | `{"code"}` (6 digits) | `200 {"recovery_codes":["…" ×10], "user": Me}`; session MFA-verified and rotated | `400 invalid_code`; `409 conflict` (no pending setup, or already enrolled); `429` |
| `POST /auth/mfa/verify` | Session, privileged, enrolled | `{"code"}` or `{"recovery_code"}`, exactly one | `200 {"user": Me}`; session MFA-verified and rotated | `400 invalid_code`; `400 invalid_request` (both or neither field); `409 conflict` (not enrolled); `429` |

**MFA flow (privileged user):**

```
POST /auth/login ──► Me.mfa = {required:true, verified:false}
   ├─ enrolled=false ─► POST /auth/mfa/totp/setup ─► scan QR ─► POST /auth/mfa/totp/confirm {code}
   │                                                           └─► recovery codes shown once; session verified
   └─ enrolled=true  ─► POST /auth/mfa/verify {code | recovery_code} ─► session verified
Employer/admin endpoints before verification ─► 403 mfa_required
```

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
| `provision_organization --name --slug --owner-email --owner-name` | Creates the organization, and the owner account if it does not exist (password unusable). Emails a 72 h invitation link to set a password. Audits `organization.created` and `membership.created`. |
| `provision_member --organization <slug> --email --name --role` | Adds a membership, creating the account if needed, and sends an invitation link if the account has no password. Audits `membership.created`. |
| `provision_platform_admin --email --name` | Grants `platform_admin`, creating the account if needed, and sends an invitation link. Audits `platform_role.granted`. |
| `reset_mfa --email` | Deletes the user's MFA devices and revokes their sessions. Audits `mfa.reset` and `session.revoked` (reason `mfa_reset`). |

Provisioned accounts are not candidates. Public registration with an existing email never creates or upgrades an account.
