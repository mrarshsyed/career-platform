# Package 2A evidence: Identity and Tenant Isolation

Scope, contracts and decisions: [`docs/package-2a/`](../../package-2a/README.md). Every log in this folder is real command output captured in the implementation environment on 2026-12-04. CI links are listed in the pull request.

## Implemented, simulated and missing

| Item | Status |
|---|---|
| Backend foundation, migrations, environment validation | Implemented |
| Registration, verification, sign-in, sign-out, recovery, session revocation | Implemented |
| TOTP MFA with recovery codes for employer members and platform administrators | Implemented |
| Organizations, memberships, active organization re-validated per request | Implemented |
| Protected `/career`, `/employer`, `/admin` (server boundary + API) | Implemented |
| Audit trail (append-only, request IDs, no secrets) | Implemented |
| Controlled provisioning (operator commands with invitations) | Implemented |
| Email delivery | **Simulated** locally and in CI (console, in-memory and file backends). **Missing** in deployed environments until a provider is approved (IMP-048) |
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

## Logs

| File | Command |
|---|---|
| `backend-ruff.log` | `ruff check . && ruff format --check .` |
| `backend-checks.log` | `check --deploy --fail-level WARNING` (staging-like synthetic settings) and the refused incomplete production start |
| `backend-migrations.log` | `makemigrations --check --dry-run`, `showmigrations` |
| `backend-tests.log` | `manage.py test --verbosity 2` on PostgreSQL 16 (94 tests) |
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

## Visual baselines

Unchanged (IMP-030 is outside this authorization). The public header and the studio index page were not modified, so the approved `not-found` and `studio` baselines remain valid.

## Security notes

- No secrets, `.env` files or real personal data are committed. Test and CI database passwords are throwaway values for disposable databases. All accounts in tests are synthetic `example.test` addresses.
- Tokens are never stored or logged; audit metadata is allow-listed.
- The browser never sees the session cookie (`HttpOnly`); CSRF is enforced on every unsafe request, including anonymous sign-in and registration.
