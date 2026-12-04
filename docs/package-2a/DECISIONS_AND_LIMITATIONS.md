# Package 2A: implementation decisions, architecture checks and open items

## Checked against the approved architecture before coding

None of the following is a material conflict. Each is a scoped implementation choice within the approved decisions, recorded here for review.

| Topic | Approved direction | 2A choice | Why it is consistent |
|---|---|---|---|
| Framework versions | D-021: exact versions pending | Django 5.2 LTS, DRF 3.18, PostgreSQL 16 | The owner's 2A approval asks for the versions to be recorded; LTS minimizes upgrade risk |
| Identity libraries | D-022: established Django libraries, no custom protocols | `django.contrib.auth` (users, hashing, validators, HMAC token generator, session login), django-otp (TOTP, recovery codes) | Both are established. Endpoints are thin DRF views over them. |
| Subdomains | D-001: employer and admin subdomains; cookie and session design pending | Path prefixes `/employer` and `/admin` (as in IMP-031); host-only cookies; same origin | Host routing is infrastructure work (Package 7). Server-side authorization does not depend on the host. |
| Row-level security | D-023: server authorization and **applicable** RLS | Application-level authorization on every query, plus two-tenant negative tests. **No RLS policies in 2A.** | The only tenant-owned table in 2A is `Membership`, read through one scoped code path. RLS needs a per-request PostgreSQL setting and pooling design, best introduced with the first tenant business records (jobs and applications, Package 5). Recorded as IMP-047. |
| Shared cache and queue | D-021: Redis/Celery | Database cache for rate-limit counters; synchronous email | Redis and Celery are Package 2B |
| Email delivery | D-054: SES proposed; D-061: SES selected | Console, in-memory and file backends in development and tests; SMTP settings required in staging and production (compatible with the SES SMTP interface) | Provider configuration and live sending need separate deployment approval, so no deployed environment sends email yet (IMP-048, `EMAIL_DELIVERY.md`) |
| Development simulation | D-006: excluded from production, fail closed | Shell preview harnesses move into the Design System Studio (`/design-system/previews/*`, `.studio.tsx`) with a labelled fixture viewer, so shell layout, navigation, accessibility and responsive tests keep running without a backend | Studio routes are compiled only in development builds and verified absent from staging and production builds |
| HTTP status of denied pages | API conventions: 401 and 403 | APIs return 401 and 403. Frontend pages redirect unauthenticated callers to sign-in, and render a `noindex` permission-denied page for authenticated callers without access. | Next.js `forbidden()` and `unauthorized()` are still experimental in the installed version, so they are not used |

## Implementation decisions

- **Tenant-scoped resource for isolation tests.**
  - Organization membership is the tenant-owned record in 2A.
  - Listing, reading and changing members is the minimal real tenant data needed to prove isolation and the loss of access on suspension or removal.
  - No business records (jobs, applications) are introduced.
- **Platform administration API.** A read-only organization list is the minimum real endpoint needed to prove that only `platform_admin` with MFA gets in.
- **MFA scope.** MFA is required for every employer role, including `hiring_manager`, because employer access is privileged. Candidate MFA is optional per D-022 and not offered in 2A.
- **Provisioning.** Done through management commands that send invitation links. There is no self-service employer sign-up (D-044 verification is Package 5).
- **Registration is closed by default in staging and production (D-062).** `PUBLIC_REGISTRATION_ENABLED` gates the API and the page (404 when closed). It is open in development and CI. The landing page still says registration is not open, and nothing links to `/register`.
- **Account menus** show the signed-in name and a working **Sign out**. The other omitted controls stay omitted (IMP-034).
- **Visual baselines.** The not-found and studio baselines are unchanged by design (IMP-030 is outside this authorization). The public header gets no "Sign in" link, because adding one would change the approved 404 baseline.

## Decisions made during implementation

| Topic | Decision | Why |
|---|---|---|
| Optimistic redirect | `frontend/src/proxy.ts` redirects requests for `/career`, `/employer` and `/admin` that carry **no** `cp_session` cookie to `/sign-in?next=<full path>` | Layouts cannot see the request path, so without it a deep link would lose its destination. It is a convenience only; the server route boundary and the API are the security checks |
| Route boundary in pages and layouts | Every area layout **and** page calls `requireArea`, which asks the backend `/me` (deduplicated per request with React `cache`) | Layouts are not re-rendered on client-side navigation |
| Full reload after auth changes | Sign-in, MFA and sign-out navigate with a full document load | Drops client-side caches of pages rendered for the previous session state |
| Shell previews | One dynamic studio route `/design-system/previews/[area]` replaces the three `.preview.tsx` route trees; the `preview.tsx` page extension is removed | Same exclusion mechanism as the studio (D-018); fewer files |
| `reset_mfa` | Also revokes the user's sessions (audited as `session.revoked`, reason `mfa_reset`) | A session verified with the lost device must not stay valid |
| MFA device throttling | django-otp's own per-device exponential delay after a wrong code is kept, in addition to the documented rate limits | Established library behaviour |
| Last-owner guard | Kept as an invariant although the API cannot currently trigger it (IMP-052) | Future "leave organization" flow |
| `check --deploy` | `security.W005`, `W008` and `W021` are silenced explicitly with reasons in `config/settings.py`; CI fails on any other warning | Host-only HSTS until the subdomain topology is decided (D-001); TLS redirect at the proxy |
| Rate-limit cache table | Created by migration `core.0001` (idempotent `createcachetable`) | `migrate` alone prepares a database |
| CI images | Backend job runs in `python:3.13.13-slim-bookworm` pinned by digest; PostgreSQL `16.11` pinned by digest | Same pinning policy as the Playwright image |

## Review checkpoint changes (independent review of PR #8)

| Finding | Change | Evidence |
|---|---|---|
| 1. Activation | Registration takes no password; completing verification sets the first password. Any pre-verification password is replaced. Reset links never activate an unverified account. Privileged accounts activate only by invitation: provisioning an existing unverified account discards its password, invalidates earlier links (verification tokens now include the password hash) and revokes sessions. `resend_invitation` added | `test_activation.py`, `ExistingUnverifiedAccountTests` in `test_provisioning.py`, full-stack candidate journey |
| 2. MFA concurrency | Setup, confirm, verify and `reset_mfa` lock the account row in a transaction. Codes are checked with django-otp's transaction-safe `verify_token` (device row lock). Partial unique indexes: at most one confirmed TOTP and one confirmed recovery-code device per user (`identity.0002`) | `test_mfa_concurrency.py` (PostgreSQL, simultaneous threads). With the locks removed and a 50 ms delay injected, all four race scenarios fail |
| 3. Absolute deadlines | Sign-in records its time and sets a fixed expiry datetime. `SessionDeadlineMiddleware` re-evaluates 14 days or 12 hours against current privilege on every request; tightens, never extends | `AbsoluteDeadlineTests` in `test_sessions.py`. With the middleware removed, six of the deadline tests fail |
| 4. Sign-out | Navigates to sign-in only after the backend confirms logout; otherwise a persistent error alert with "Try again" | `account-menu.test.tsx`; full-stack candidate journey (logout request aborted, then retried) |
| Registration switch (D-062) | `PUBLIC_REGISTRATION_ENABLED`; `GET /auth/registration`; `/register` rendered per request and fails closed | `RegistrationClosedTests`, `RegistrationSwitchTests`, `registration.test.ts`, browser and full-stack specs |
| SES (D-061) | Decision recorded; staging delivery checks written | `EMAIL_DELIVERY.md` |
| Re-review: fresh MFA at sign-in (IMP-060) | A successful password sign-in ends the existing session (`sessions.discard_current`) before `login()`, so MFA verification, the active organization and the old deadline never carry forward | `test_sessions.py::FreshSignInTests` (employer and platform admin start MFA-verified, sign in again, are denied until fresh MFA succeeds). All 3 tests failed before the fix |
| Re-review: rotation cannot revive a revoked session (IMP-061) | `rotate` and `revoke` share the account row lock; rotation re-checks the original session under it immediately before creating the replacement; MFA completion runs in the same locked transaction as code verification | `test_mfa_concurrency.py::RotationAfterRevocationTests` (PostgreSQL, two threads, deterministic pause points). Both tests failed before the fix (the revoked session came back MFA-verified) |
| Re-review: sign-out racing MFA rotation (IMP-062) | Sign-out ends the logical session: registry entries carry a `lineage` kept across rotation, the replaced key stays recorded, and `sessions.end` deletes the whole lineage under the account row lock that rotation also holds. Migration `identity.0003_usersession_lineage` | `test_mfa_concurrency.py::SignOutDuringRotationTests` through `POST /auth/logout` (PostgreSQL): logout first, logout during rotation, logout with the original key after rotation. Each checks that neither the original nor any replacement key authenticates and that an unrelated session stays signed in. Without the fix, the two rotation-first orderings failed |

## Limitations (known at design time)

| Limitation | Follow-up |
|---|---|
| No provider configuration: verification, recovery and invitation emails are not delivered from staging or production | SES selected (D-061); configuration and live sending need deployment approval; IMP-048 |
| Emails are sent synchronously, so response timing can hint at account existence | Asynchronous outbox with Celery (Package 2B) |
| No generated OpenAPI schema; contract tests are integration tests | Add drf-spectacular after a dependency review (IMP-049) |
| Requirements pinned by version, not by hash | Supply-chain hardening (IMP-049) |
| No deployment pipeline. The deployment verification in `SECURITY_RELEASE_GATES.md` is unimplemented. | Package 7 |
| Rate limits key on `REMOTE_ADDR` until `TRUSTED_PROXY_COUNT` is set for the real proxy chain | Package 7 |
| No RLS policies | IMP-047, Package 5 |
| Denied and unavailable area pages return HTTP 200 | IMP-046 |
| A stale session cookie redirects to the area home rather than the deep link | IMP-051 |
| Full-stack browser tests run Chromium only, against Django's development server | IMP-053 |

## Owner decisions

| ID | Decision | Status |
|---|---|---|
| DEC-2A-1 | When to open public candidate registration | Closed by default in staging and production behind a server-side switch (D-062). Opening it (public registration launch) and linking it from the landing page and header need separate approval; the header change also needs a re-approved not-found baseline (IMP-030) |
| DEC-2A-2 | Transactional email provider | AWS SES selected (D-061). Configuration and live sending need deployment approval |
| DEC-2A-3 | Session lifetimes and MFA for every employer role | Confirmed: 14-day candidate and 12-hour privileged absolute limits; MFA for every employer role and platform administrators (D-063) |
