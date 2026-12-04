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
| Email delivery | D-054: SES proposed, provider pending | Console, in-memory and file backends in development and tests; SMTP settings required in staging and production | No provider is approved, so email is not delivered from any deployed environment until it is (IMP-048) |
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
- **Registration is not linked from the public site.** The landing page still says registration is not open. The `/register` page works but is reachable only by URL. Opening registration publicly is an owner decision (DEC-2A-1).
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

## Limitations (known at design time)

| Limitation | Follow-up |
|---|---|
| No email provider: verification, recovery and invitation emails are not delivered from staging or production | Provider approval (D-054); IMP-048 |
| Emails are sent synchronously, so response timing can hint at account existence | Asynchronous outbox with Celery (Package 2B) |
| No generated OpenAPI schema; contract tests are integration tests | Add drf-spectacular after a dependency review (IMP-049) |
| Requirements pinned by version, not by hash | Supply-chain hardening (IMP-049) |
| No deployment pipeline. The deployment verification in `SECURITY_RELEASE_GATES.md` is unimplemented. | Package 7 |
| Rate limits key on `REMOTE_ADDR` until `TRUSTED_PROXY_COUNT` is set for the real proxy chain | Package 7 |
| No RLS policies | IMP-047, Package 5 |
| Denied and unavailable area pages return HTTP 200 | IMP-046 |
| A stale session cookie redirects to the area home rather than the deep link | IMP-051 |
| Full-stack browser tests run Chromium only, against Django's development server | IMP-053 |

## Owner decisions requested

| ID | Decision |
|---|---|
| DEC-2A-1 | When to open public candidate registration, and link it from the landing page and header. The header change needs a re-approved not-found baseline (IMP-030). |
| DEC-2A-2 | Approve a transactional email provider (SES proposed, D-054) for staging and production |
| DEC-2A-3 | Confirm the session lifetimes (candidate 14 days; privileged 12 hours) and the MFA-for-every-employer-role rule |
