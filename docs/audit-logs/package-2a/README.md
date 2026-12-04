# Package 2A evidence: Identity and Tenant Isolation

Scope, contracts and decisions: [`docs/package-2a/`](../../package-2a/README.md). Every log in this folder is real command output captured in the implementation environment on 2026-12-04, regenerated after the review checkpoint fixes. CI links are listed in the pull request.

## Implemented, simulated and missing

| Item | Status |
|---|---|
| Backend foundation, migrations, environment validation | Implemented |
| Registration (closed by default when deployed, D-062), verification that sets the first password, sign-in, sign-out with confirmed logout, recovery, session revocation, absolute session deadlines | Implemented |
| TOTP MFA with recovery codes for employer members and platform administrators; concurrency-safe verification and enrollment | Implemented |
| Organizations, memberships, active organization re-validated per request | Implemented |
| Protected `/career`, `/employer`, `/admin` (server boundary + API) | Implemented |
| Audit trail (append-only, request IDs, no secrets) | Implemented |
| Controlled provisioning (operator commands with invitations; invitation-only activation for unverified accounts) | Implemented |
| Email delivery | **Simulated** locally and in CI (console, in-memory and file backends). **Missing** in deployed environments: AWS SES is selected (D-061) but configuration and live sending need deployment approval (IMP-048, `docs/package-2a/EMAIL_DELIVERY.md`) |
| Shells in the studio | **Simulated** with a labelled fixture account, development builds only |
| Business modules, deployment, RLS, OpenAPI schema | **Missing** by design (later packages; IMP-047, IMP-049) |

## Acceptance evidence

| Requirement | Evidence |
|---|---|
| Candidate registers, verifies, signs in, reaches `/career`, recovers the account and signs out; expired and reused tokens fail | `apps/identity/tests/test_candidate_journey.py`, `test_tokens.py` (`backend-tests.log`); browser: `e2e-fullstack/candidate.spec.ts` (`frontend-e2e-fullstack-local.log`) |
| Employer and platform administrators need MFA before privileged areas; invalid roles and revoked memberships denied | `apps/identity/tests/test_mfa.py`, `apps/tenancy/tests/test_membership_access.py`, `apps/administration/tests/test_admin_access.py`; browser: `e2e-fullstack/privileged.spec.ts` |
| Two organizations: no list, read or modify across tenants, including changed organization IDs | `apps/tenancy/tests/test_isolation.py` (path, body, query and session tampering) |
| Employers cannot read private candidate records; candidates and employers cannot reach platform administration | `test_membership_access.py::test_candidate_private_data_not_reachable_by_employer`, `test_admin_access.py` |
| Audit: verification, session revocation, password resets, MFA changes, membership changes, with actor, organization, outcome, timestamp and request ID; no credentials or tokens | `apps/audit/tests/test_audit.py`, assertions in the journey, MFA, membership and provisioning tests |
| Backend checks and existing frontend CI pass | `backend-ruff.log`, `backend-checks.log`, `backend-migrations.log`, `backend-tests.log`, `frontend-quality.log`; CI run linked in the PR |
| Protected routes and development-only exclusion in staging and production builds | `frontend-builds.log` (route check for both), `e2e/protected-routes.spec.ts` and `e2e-fullstack/staging-build.spec.ts` |

### Review checkpoint (independent review of PR #8)

| Finding | Evidence |
|---|---|
| 1. A password supplied before verification never becomes a credential; privileged accounts activate only by invitation | `apps/identity/tests/test_activation.py`; `apps/tenancy/tests/test_provisioning.py::ExistingUnverifiedAccountTests` (member, organization owner, platform admin, session revocation, `resend_invitation`); `e2e-fullstack/candidate.spec.ts` (no password field at registration; sign-in fails before verification; verification sets the password) |
| 2. MFA verification and enrollment are concurrency-safe on PostgreSQL | `apps/identity/tests/test_mfa_concurrency.py`. Four simultaneous submissions, 5 repetitions per scenario: one recovery code, one TOTP code, one enrollment confirmation, concurrent setup, plus database uniqueness of confirmed devices. Check that the tests detect races: with the row locks removed and a 50 ms delay injected between reading and using the code, all four race scenarios failed locally (one recovery code accepted up to 4 times; enrollment confirmed 4 times). The run was not kept as a log because it used temporarily modified code |
| 3. Absolute 14-day and 12-hour deadlines that no session write extends; privilege gained later is capped from the original sign-in | `apps/identity/tests/test_sessions.py::AbsoluteDeadlineTests`. With `SessionDeadlineMiddleware` removed, 6 of these tests fail; the rotation test still passes because the fixed expiry is set at sign-in |
| 4. Sign-out redirects only after confirmed logout; failure shows an error and allows retry | `src/components/layout/account-menu.test.tsx` (`frontend-quality.log`); `e2e-fullstack/candidate.spec.ts` (logout request aborted, error shown, still signed in, retry succeeds) |
| Re-review: fresh MFA at sign-in | `apps/identity/tests/test_sessions.py::FreshSignInTests`. All 3 failed before the fix: same session key kept, `otp_device_id` and the active organization still present |
| Re-review: rotation cannot revive a revoked session | `apps/identity/tests/test_mfa_concurrency.py::RotationAfterRevocationTests`. Both failed before the fix: the MFA request returned `200` with `mfa.verified=true` after its session was revoked, and revocation did not wait for rotation. After the fix, 10 consecutive runs of the concurrency and fresh-sign-in classes passed locally |
| Re-review: sign-out ends the same logical session even if MFA rotates its key | `apps/identity/tests/test_mfa_concurrency.py::SignOutDuringRotationTests`, through `POST /auth/logout`: (a) logout commits before rotation: MFA gets `401`, no replacement, code not consumed; (b) logout arrives mid-rotation: it waits for the account lock, then ends the replacement; (c) rotation committed, logout still carries the original key: the replacement is ended. Each checks that the original key and every replacement get `401` on `/me` and that an unrelated session of the account stays signed in. With the previous logout (the request's own key only), (b) and (c) failed: the replacement stayed registered and signed in. (a) passed, because the 46d852d pre-rotation check already covers it. After the fix, 10 consecutive runs of the concurrency and session test modules passed locally |
| Registration switch (D-062) | `apps/identity/tests/test_activation.py::RegistrationClosedTests`, `apps/core/tests/test_env.py::RegistrationSwitchTests`, `src/lib/auth/registration.test.ts`, `e2e/protected-routes.spec.ts` (404 without a backend), `e2e-fullstack/staging-build.spec.ts` (`/register` follows the switch at request time); `frontend-builds.log` shows `/register` as dynamic (`ƒ`) |

## Logs

| File | Command |
|---|---|
| `backend-ruff.log` | `ruff check . && ruff format --check .` |
| `backend-checks.log` | `check --deploy --fail-level WARNING` (staging-like synthetic settings) and the refused incomplete production start |
| `backend-migrations.log` | `makemigrations --check --dry-run`, `showmigrations` |
| `backend-tests.log` | `manage.py test --verbosity 2` on PostgreSQL 16 (136 tests) |
| `frontend-quality.log` | format, lint, type check, unit tests |
| `frontend-builds.log` | staging and production builds with `verify:studio-excluded` |
| `frontend-e2e-chromium-local.log` | Chromium desktop and mobile browser tests without the visual project (local Chromium; visual baselines are authoritative only in the CI container) |
| `frontend-e2e-fullstack-local.log` | Full-stack suite: staging build + Django + PostgreSQL |

## Migrations

| App | Migration | Content |
|---|---|---|
| `core` | `0001_rate_limit_cache_table` | Database cache table for rate-limit counters |
| `identity` | `0001_initial` | `User` (UUID, case-insensitive unique email), `UserSession` |
| `tenancy` | `0001_initial` | `Organization`, `Membership` with unique (`user`, `organization`) |
| `audit` | `0001_initial` | `AuditEvent` |
| `audit` | `0002_append_only_trigger` | PostgreSQL trigger rejecting `UPDATE`, `DELETE` and `TRUNCATE` |
| `identity` | `0002_one_confirmed_mfa_device_per_user` | Partial unique indexes: at most one confirmed TOTP device and one confirmed recovery-code device per user (on django-otp's tables; reversible) |
| `identity` | `0003_usersession_lineage` | `UserSession.lineage` (logical session kept across MFA rotation; existing rows each get their own) and `UserSession.replaced_at` (reversible) |

## Visual baselines

Unchanged (IMP-030 is outside this authorization). The public header and the studio index page were not modified, so the approved `not-found` and `studio` baselines remain valid.

## Security notes

- No secrets, `.env` files or real personal data are committed. Test and CI database passwords are throwaway values for disposable databases. All accounts in tests are synthetic `example.test` addresses.
- Tokens are never stored or logged; audit metadata is allow-listed.
- The browser never sees the session cookie (`HttpOnly`); CSRF is enforced on every unsafe request, including anonymous sign-in and registration.
