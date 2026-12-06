# Current status (D-060)

| | |
|---|---|
| Current task | **Public launch preparation, employer self-signup checkpoint (LP-6):** `/employer/register`, activation link, mandatory MFA, organization verification requests and their review in `/admin/organizations` |
| Status | **Implemented; in review.** Not merged, not deployed. Two additive migrations (`tenancy.0003`, `notifications.0002`). Gated by the new `PUBLIC_EMPLOYER_REGISTRATION_ENABLED`, off by default in staging and production. The publish gate, MFA and tenant isolation are unchanged. Public registration and public job browsing stay closed in deployed environments. |
| Branch / base | `claude/employer-self-signup` from `main` at `2148690` (employer and Super Admin checkpoint merge, PR #23) |
| Date | 2026-12-06 |
| Next | Owner review of this PR and of DEC-L-22 to DEC-L-28 (`docs/launch/EMPLOYER_SIGNUP.md`). Opening employer signup when deployed needs separate approval (DEC-L-28). Open: DEC-L-1 to DEC-L-21. |

| Package | Status |
|---|---|
| 0–6D | ✅ Merged (6D: PR #20, `8b79453`) |
| Launch preparation, increment 1 | ✅ Merged (PR #21, `0240155`) |
| Launch preparation, onboarding and profile checkpoint | ✅ Merged (PR #22, `f27bcc2`) |
| Launch preparation, employer and Super Admin checkpoint | ✅ Merged (PR #23, `2148690`) |
| Launch preparation, employer self-signup (LP-6) | **Implemented; in review** |
| 6 (rest: entitlements, notifications, privacy operations, abuse reports, operations reporting) | Proposals ready (`docs/launch/PROPOSALS.md`); not started |
| 7 | Not started |

## Launch preparation increment 1 summary

| Area | Status |
|---|---|
| Launch checklist | **Documented:** `docs/launch/LAUNCH_CHECKLIST.md` (journeys, Package 6 classification, CV and AI readiness, Package 7 and production checklists, decisions) |
| Figma parity | **Documented:** `docs/launch/FIGMA_PARITY.md`; screenshots in `docs/screenshots/launch/` (Figma, before and after, desktop and mobile) |
| Candidate polish | **Implemented:** authentication split layout, Career Home hero and strength ring, Opportunities card grid, two-column job detail, applications stage tracker, shared status badge |
| Defect | **Fixed:** job list and detail showed in-review, shortlisted and not-selected applications as withdrawn (IMP-109) |
| Public job browsing | **Implemented:** `/jobs` pages and anonymous `/api/v1/jobs` behind `PUBLIC_JOBS_ENABLED` (off when deployed); public fields only; per-IP throttle (`docs/launch/PUBLIC_JOURNEYS.md`) |
| Return to job | **Implemented:** sign-in `next`, and `job` on registration rebuilt server-side into the verification link |
| Migrations | None |
| Simulated | Nothing; synthetic data in development and tests only |
| Not done | Employer signup, entitlements, notifications, privacy operations, abuse reports, operations dashboard, live providers, Package 7 (each listed with its decision) |

Register: IMP-108 to IMP-114.

---

The following is the earlier status (Package 6D), kept as history, not current authorization:

## Package 6D summary (history)

_Superseded: Package 6D was later merged (PR #20, `8b79453`)._

| Area | Status |
|---|---|
| Moderation screen | **Implemented:** `/admin/jobs` finds published and held jobs (title or organization search, hold filter), shows candidate visibility and what else would hide a job, the description and hold history; *Place hold* needs a reason and confirmation, *Lift hold* a confirmation |
| Hold model | **Implemented:** separate `jobs.JobModerationHold` table, one active hold per job; placing or lifting never changes the job's status or revision; employer edits and closing do not clear it (tested) |
| Visibility | **Implemented:** the shared `Job.objects.visible()` rule excludes held jobs, so the candidate list, direct links (existing `404`), application preview and submission all refuse; lifting restores visibility only if every other rule holds (expiry, closure, verification, organization status; tested) |
| Ordering with submission | **Tested:** the hold takes `FOR UPDATE` on the job row that submission locks `FOR SHARE`; hold first ⇒ submission refused; submission first ⇒ application stands (real PostgreSQL transactions, both orders) |
| Existing applications | **Unchanged:** candidates read them (`job_available: false`) and withdraw; employer applicant review is not paused |
| Employer view | **Implemented:** job list badge and editor notice *On hold by platform moderation*, without the reason or the moderator |
| Permission | **Implemented:** explicit `moderate_jobs` grant + MFA on every route (6A pattern, operator commands); grant rechecked under the admin's row lock in each write (both orders tested); refused writes audited |
| Audit | **Implemented:** `job.moderation_hold_placed` / `_lifted` with moderator, organization, time, job, hold and reason, and visibility after a lift; reasons never in candidate responses (tested) |
| Migrations | `identity.0007` (permission choice), `jobs.0002` (empty hold table); grant nothing, change no job |
| Not in scope | Notifications, appeals, entitlements, deployment |
| Design and contracts | `docs/package-6d/` (README with decisions and migration notes; API_V1; ACCEPTANCE_TESTS; PROVISIONING) |
| Evidence | `audit-logs/package-6d/` |

Register: IMP-106 (6D open points), IMP-107 (review fix 1). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 6D PR, then merge approval.
2. Decide DEC-6D-1 to DEC-6D-11, in particular employers seeing that a job is held but not why (DEC-6D-8) and applicant review continuing during a hold (DEC-6D-7).
3. After merge on any provisioned environment: grant `moderate_jobs` to designated moderators.
4. Separately: employer notification and appeal flow for holds.

---

The following is the earlier status (Package 6C), kept as history, not current authorization:

## Package 6C summary (history)

Merged as PR #19 (`8a5f347`). Required CI passed on the final head `ee3fcf2` (https://github.com/mrarshsyed/career-platform/actions/runs/47561731843); the earlier note that CI had not run because of GitHub billing is superseded.

| Area | Status |
|---|---|
| Gateway state | **Implemented:** `/admin/ai` shows the effective state with the environment configuration and the emergency switch separately, and what blocks it |
| Emergency switch | **Implemented:** reuses `ai.GatewayControl`; reason and confirmation required; turning it on never overrides a disabled configuration (tested) |
| Limits | **Implemented:** platform monthly token budget (global, shared by all features) for this and next month; candidate monthly budget (per candidate, shared by all features) as an admin override of `AI_CANDIDATE_MONTHLY_TOKENS`, applying to budgets created after the change; no per-feature budgets (IMP-103) |
| Enforcement | **Tested:** a disabled gateway or an exhausted budget refuses before any provider call; requests already in progress finish and are charged. Review fix 1: the final switch check and the reservation are atomic with respect to disabling (`FOR SHARE` on the switch row), locks released before the provider call |
| Usage | **Implemented:** per feature from the gateway ledger (requests, succeeded, refused by reason, failed by kind, in progress, tokens); shared budgets labelled shared; candidate budgets in aggregate only; no cost |
| Permission | **Implemented:** explicit `manage_ai` grant + MFA on every route (6A pattern, operator commands); grant rechecked under the admin's row lock in every write; existing admins get nothing |
| Audit | **Implemented:** actor, time, old and new values for every setting change (screen and operator commands); no prompts, CV text, answers or credentials (tested) |
| Migrations | `identity.0006` (permission choice), `ai.0003` (two nullable columns on the switch row); grant nothing, change no behaviour |
| Simulated | AI test provider only (labelled on the screen); no live Kimi call |
| Design and contracts | `docs/package-6c/` (README with decisions, limit table, migration notes, limitations; API_V1; ACCEPTANCE_TESTS; PROVISIONING) |
| Evidence | `audit-logs/package-6c/` |

Register: IMP-103 (per-feature budgets proposal), IMP-104 (6C open points), IMP-105 (review fix 1). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 6C PR, then merge approval.
2. Decide DEC-6C-1 to DEC-6C-12, in particular the candidate limit applying only to new budgets (DEC-6C-5), not interrupting in-flight requests (DEC-6C-7) and per-feature budgets (IMP-103).
3. After merge on any provisioned environment: grant `manage_ai` to designated AI admins and set next month's platform budget.
4. Separately: live Kimi setup, model benchmark, pricing and deployment.

---

The following is the earlier status (Package 6B), kept as history, not current authorization:

## Package 6B summary (history)

_Superseded: Package 6B was later merged (PR #17, `7253845`)._

| Area | Status |
|---|---|
| Occupations and skills | **Implemented:** `/admin/master-data` and `/admin/catalogue/*`: create, edit, approve, retire; stable UUIDs across renames; aliases |
| Duplicates | **Implemented:** normalized names and aliases unique per kind among draft and approved entries (database partial unique index); `409 duplicate_name` names the conflict; ambiguous aliases impossible |
| Links | **Implemented:** occupation-to-skill links with a basis, required (and database-checked) before approval; both ends must be approved; retiring an entry retires its open links |
| Read interface | **Implemented:** `apps.catalogue.published` returns approved data only; **not connected** to Career Intelligence or the job form |
| Permission | **Implemented:** explicit `manage_catalogue` grant + MFA on every route (6A pattern, operator commands); existing admins get nothing; write/removal race serialized on the admin's row |
| Audit | **Implemented:** create, edit (before and after), approve, retire; refused writes; no candidate data |
| Candidate data | **Unchanged:** titles and skills as entered; no relation to the catalogue |
| Migrations | `identity.0005` (permission choice), `catalogue.0001_initial` (empty tables); grant nothing |
| Simulated | Nothing; synthetic data in tests only; no catalogue content shipped |
| Career-path production gate (IMP-086) | **Unchanged, still in place** |
| Design and contracts | `docs/package-6b/` (README with decisions, migration notes, limitations; API_V1; ACCEPTANCE_TESTS; PROVISIONING) |
| Evidence | `audit-logs/package-6b/` |

Register: IMP-100, IMP-101 (review fix: server-side skill search in the link picker). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 6B PR, then merge approval.
2. Decide DEC-6B-1 to DEC-6B-11, in particular editing approved entries without re-approval (DEC-6B-7), the Python-only read interface (DEC-6B-9) and whether approval needs a second curator (IMP-100).
3. After merge on any provisioned environment: grant `manage_catalogue` to designated curators.
4. Separately: production catalogue content and reference-data licensing (D-052); connecting the catalogue to Career Intelligence and the job form.

---

The following is the earlier status (Package 6A), kept as history, not current authorization:

## Package 6A summary (history)

_Superseded: Package 6A was later merged (PR #16, `c92e984`)._

| Area | Status |
|---|---|
| Verification authority | **Implemented:** verify and revoke need an active platform admin, MFA in the session and an explicit `verify_employers` grant (`identity.PlatformPermissionGrant`), checked on every request; refused attempts by admins without it are audited; `provision_platform_admin` grants nothing |
| Grant and removal | **Implemented:** operator commands `grant_platform_permission` and `revoke_platform_permission`, audited; no API or screen can grant it (`docs/package-6a/PROVISIONING.md`) |
| Admin screen | **Implemented:** verify and revoke controls only when the API reports `verify_organizations`; otherwise *View only* |
| Applicant pause | **Implemented:** every employer applicant route returns `403 organization_unverified` while the organization is not verified, in open sessions too; reads and writes serialized against revocation (organization share lock; real-transaction tests in both orders); reverification restores access only through the 5C checks |
| Candidates | **Unchanged and tested:** read and withdraw their own applications during the pause |
| Audit | Verification events record actor, time, `from_status`, `to_status`; grant events record the permission; no applicant, profile or note content |
| Migration | `identity.0004_platformpermissiongrant` (table only; grants nobody). **After deploy, nobody can verify until an operator grants the permission** |
| Simulated | Nothing; synthetic data in tests only |
| Broader admin roles, grant UI, notifications, master data, deployment | **Missing (not in scope)** |
| Design and contracts | `docs/package-6a/` (README with decisions, migration notes and limitations; API_V1; ACCEPTANCE_TESTS; PROVISIONING) |
| Evidence | `audit-logs/package-6a/` |

Register: IMP-098, IMP-099 (review fixes: grant recheck under the admin's account lock; applicant reads under the organization share lock). DEC-5C-3 partly superseded by DEC-6A-6. Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 6A PR, then merge approval.
2. Decide DEC-6A-1 to DEC-6A-9, in particular the grant model (DEC-6A-1) and operator-only granting (DEC-6A-2).
3. After merge on any provisioned environment: grant `verify_employers` to the designated admins.

---

The following is the earlier status (Package 5C), kept as history, not current authorization:

## Package 5C summary (history)

_Superseded: Package 5C was later merged (PR #15, `ae39d70`)._

| Area | Status |
|---|---|
| Applicant inbox | **Implemented:** list and detail under `/employer/jobs/<id>/applicants`, showing only the immutable application snapshot |
| Access | **Implemented:** active organization, active membership, MFA and job scope on every read and write; out of scope `404`; **owners and admins only**, recruiters and hiring managers `403` until job assignments exist (DEC-5C-1) |
| Pipeline | **Implemented:** submitted → in review → shortlisted; rejection from any active stage; rejection and withdrawal terminal; service, database trigger and UI agree |
| Withdrawal and concurrency | **Implemented:** candidate withdrawal from any active stage, including on closed jobs; row lock plus application revision; stale updates `409`; a concurrent employer change cannot revive a withdrawn application (real-transaction tests in both orders) |
| Candidate status | **Implemented:** My Applications shows the current status (rejection reads *Not selected*); no notes, revision or employer identity in candidate responses |
| Internal notes | **Implemented:** append-only, owners and admins only; never in candidate responses or audit metadata |
| Audit | `application.status_changed` with actor, application ID, prior and new status; `application.note_added` with IDs only |
| Migration | `applications.0003_pipeline`; existing submitted and withdrawn records preserved (tested). Rollback is the pre-migration backup and restore; reversing the migration loses all notes (review fix 2) |
| Simulated | Nothing; synthetic data in tests only |
| Structured requirements, notifications, interviews, offers, live candidate data, deployment | **Missing (not in scope)** |
| Design and contracts | `docs/package-5c/` (README with decisions and limitations, API_V1, ACCEPTANCE_TESTS) |
| Evidence | `audit-logs/package-5c/` |

Register: IMP-095 (owner/admin-only applicant access), IMP-096 (pipeline scope gaps), IMP-097 (review fixes). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 5C PR, then merge approval.
2. Decide DEC-5C-1 to DEC-5C-6, in particular the job assignment model that would open applicant access to recruiters and hiring managers (IMP-095).
3. Separately: structured requirements (IMP-091), notifications, snapshot retention (IMP-093).

---

The following is the earlier status (Package 5B), kept as history, not current authorization:

## Package 5B summary (history)

_Superseded: Package 5B was later approved and merged (PR #14, `3ff48ed`)._

| Area | Status |
|---|---|
| Comparison | **Implemented:** each stated job condition (employment type, workplace, location, salary, title) compared with the candidate's saved profile, with the facts used and the missing information; requirements shown as *not stated*; no score, rank, probability or AI call |
| Applications | **Implemented:** review step showing every shared item, explicit confirmation, immutable snapshot (model guard and database trigger), one per job (unique constraint, concurrent duplicates `409`), ordering with close and revocation by share locks |
| Own applications | **Implemented:** list, detail with the stored snapshot, withdraw with confirmation; audited without profile contents |
| Migrations | `applications.0001_initial`, `applications.0002_immutable_snapshot_trigger` |
| Simulated | Nothing; synthetic data in tests only |
| Structured requirements | **Missing:** contract proposed (`docs/package-5b/REQUIREMENTS_PROPOSAL.md`), owner decision needed (IMP-091); employer job form unchanged |
| Employer pipeline (5C), notifications, CV attachments, deployment | **Missing (not in scope)** |
| Design and contracts | `docs/package-5b/` (README with decisions and limitations, API_V1, ACCEPTANCE_TESTS, REQUIREMENTS_PROPOSAL) |
| Evidence | `audit-logs/package-5b/` |

Register: IMP-091 (requirements contract), IMP-092 (application scope rules), IMP-093 (snapshot retention). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 5B PR, then merge approval.
2. Answer the three questions in `docs/package-5b/REQUIREMENTS_PROPOSAL.md` and decide DEC-5B-1 to DEC-5B-5.
3. Approve Package 5C (employer applicant pipeline) separately.

---

The following is the earlier status (Package 5A), kept as history, not current authorization:

## Package 5A summary (history)

_Superseded: Package 5A was later approved and merged (PR #13, `c7be8f1`)._

| Area | Status |
|---|---|
| Employer verification | **Implemented:** manual verify and revoke by a platform admin with MFA; who and when recorded; audited; `/admin/organizations` |
| Job management | **Implemented:** draft → published → closed for the active organization; owners and admins publish, edit published jobs and close; recruiters draft; hiring managers read; MFA, CSRF, revisions, audit; `/employer/jobs` |
| Job visibility | **Implemented:** `/jobs` list and detail for candidates return only published, unexpired jobs of verified, active organizations, evaluated on every read; `/career/opportunities` (listing only, no matching) |
| Migrations | `tenancy.0002_organization_verification` (existing organizations start unverified), `jobs.0001_initial` |
| Simulated | Nothing; synthetic data in tests only |
| Matching, applications, pipeline, moderation, public job pages, deployment | **Missing (not in scope)** |
| Design and contracts | `docs/package-5a/` (README with transitions and limitations, API_V1, PERMISSIONS, ACCEPTANCE_TESTS) |
| Evidence | `audit-logs/package-5a/` |

Register: IMP-089 (provisional role grants) and IMP-090 (scope gaps). Public registration stays closed (D-062).

### Next owner actions

1. Independent review of the Package 5A PR, then merge approval.
2. Decide the role grants (DEC-5A-1, DEC-5A-3; IMP-089) and whether to open anonymous job pages (DEC-5A-4).
3. After merge on any provisioned environment: verify existing organizations before they can publish.

---

The following is the earlier status (Package 4), kept as history, not current authorization:

## Package 4 summary (history)

_Superseded: Package 4 was later approved and merged (PR #12, `8ab0002`)._

| Area | Status |
|---|---|
| Career Home | **Implemented:** evidence-based career-level estimate, strengths and missing profile information from saved Digital Twin facts (manual and candidate-confirmed CV extraction), each with its basis; "insufficient information" when unsupported; no score or hiring probability; Profile Strength unchanged |
| Paths, gaps, next steps | **Implemented** on `/career/grow`: up to 4 paths with fit reasons, requirements separating gaps from facts the profile does not mention, the basis of each requirement, and a prioritized plan linking to profile screens |
| Role catalogue | **Fixture data** (`fixture-roles-v1`), labelled in the API and on every role; must not reach production (IMP-086) |
| Career Agent | **Implemented, simulated output:** read-only, through the existing AI gateway (authorization, minimization, budgets, emergency switch, output validation); test provider only; unavailable state in the UI; no stored history |
| Staleness | Analysis computed on every read; agent answers marked once the profile revision changes |
| Live Kimi, S3, SES; public registration | **Off** (unchanged) |
| Design and contracts | `docs/package-4/` (README, ANALYSIS, API_V1, AGENT, PERMISSIONS, ACCEPTANCE_TESTS) |
| Evidence | `audit-logs/package-4/` |

Register: IMP-086 (fixture catalogue and provisional rules) from the design record; IMP-087 and IMP-088 record two pre-existing full-stack test reliability issues found during local runs.

### Next owner actions

1. Independent review of the Package 4 PR, then merge approval.
2. Separately: approved role master data to replace the fixture catalogue (IMP-086); live Kimi for the agent (budgets are 0 when deployed until set); deployment, Nginx and Cloudflare; Package 5.

---

The following is the earlier status (staging stack), kept as history, not current authorization:

## Staging stack summary (history)

_Superseded: the staging stack was later approved and merged (PR #11, `d53a22b`)._

| Area | Status |
|---|---|
| Images and Compose | **Implemented:** `backend/Dockerfile` (API with gunicorn 27.0.1, Celery worker and beat; CI Python pin), `frontend/Dockerfile` (`node:22.23.5-bookworm-slim` by digest; refuses any environment except staging or production), `infrastructure/staging/compose.yaml` with the CI-pinned PostgreSQL, Redis and ClamAV images and a standard-library SMTP sink |
| Isolation | **Implemented:** frontend on `127.0.0.1` only; Django and all dependencies on an internal network with no published ports and no outbound route; non-root, read-only app containers; secrets only in env files outside the repository (templates committed with placeholders) |
| Release gates | **Implemented:** `NEXT_PUBLIC_APP_ENV=staging` fixed at build; route check in the build and again on the exact image (`verify-artifact.sh`); registration closed; AI provider disabled; SMTP test sink only |
| Runbook | **Documented:** startup, migrations, health checks, logs, rollback, synthetic accounts (`infrastructure/STAGING.md`) |
| Verification | **Local only:** full lifecycle, smoke test and rollback in the development sandbox (`audit-logs/staging-stack/`); CI job *Staging stack* runs build, artifact check, migrations and smoke test |
| Deployment, Nginx, Cloudflare, TLS, live SES, S3 and Kimi, real candidate files | **Missing (not authorized)** |

Register: new entries IMP-082 to IMP-085. The ClamAV signature updates (IMP-082) and the parser sandbox (IMP-081) block real candidate files. The forwarding headers and client IP (IMP-083) and interactive sign-in, which needs TLS (IMP-084), wait for the Nginx and Cloudflare task. The operations gaps (IMP-085) are Package 7 work.

### Next owner actions

1. Independent review of the staging stack PR, then merge approval.
2. Separately: deployment on `hotowo-server-01`, Nginx and Cloudflare configuration, live SES, S3 and Kimi, retention periods (IMP-063), Arabic PDF support (IMP-075), the parser sandbox (IMP-081), Package 4.

---

The following is the earlier status (Package 3), kept as history, not current authorization:

## Package 3 summary (history)

_Superseded: Package 3 was later approved and merged (PR #10, `4a25747`)._

| Area | Status |
|---|---|
| Candidate profile and onboarding | **Implemented:** candidate-owned profile and sections with server-side validation and optimistic revisions; resumable onboarding saved on the server (CV or manual path, any device); deterministic profile strength with the fields still needed; the getting-started area is reachable before onboarding is complete (`package-3/ONBOARDING.md`) |
| CV upload and scan | **Implemented:** private PDF and DOCX uploads through the Package 2B storage and ClamAV pipeline; only clean files reach extraction; no request path touches the broker (IMP-069 resolved); per-candidate serialized deduplication and limits, with S3 cleanup and an hourly orphan sweep (IMP-080, IMP-076) (`package-3/CV_PIPELINE.md`) |
| Extraction and review | **Implemented with the test provider only:** background extraction through the AI gateway, CV text treated as untrusted (resource-limited parser subprocess with an explicit minimal environment and no worker credentials, IMP-081; delimited prompt, strict output validation); results stored as a draft the candidate edits, rejects or confirms, against the profile revision they reviewed (IMP-079); confirmed data never overwritten without explicit approval; bounded, duplicate-safe retries. **Simulated:** extraction output comes from the deterministic synthetic test provider; live Kimi is not configured (IMP-068, IMP-077) |
| Digital Twin and CV versions | **Implemented:** the confirmed profile is the editable Digital Twin (`/career/profile`); basic CV (template `basic-v1`) generated from confirmed facts as PDF (embedded Noto Sans) or DOCX, previewed and downloaded, generated only from the preview revision the candidate saw (IMP-079); immutable versions; the original upload kept separately (`package-3/CV_VERSIONS.md`) |
| Employer access | **None by default:** every route is under `/me/`; employers and admins get `403`, other candidates `404`, and the Package 2B file endpoint `404` (`package-3/PERMISSIONS.md`) |
| Retention and deletion | **Designed, not implemented:** policy awaits the owner (IMP-063); proposals in `package-3/RETENTION_AND_DELETION.md` |
| Parser filesystem and network isolation | **Missing; deployment gate** before real candidate files are processed (IMP-081) |
| Live S3, Kimi, public registration, deployment | **Missing (not authorized)** |

Design record (committed before coding): `package-3/`. Evidence: `audit-logs/package-3/README.md`. Register: IMP-069 resolved pending review; new entries IMP-074–IMP-078; review findings IMP-079–IMP-081; IMP-076 resolved; IMP-075 moved to before launch.

### Next owner actions

1. Independent re-review of PR #10, then merge approval.
2. Separately: retention periods (IMP-063), live S3 and Kimi configuration (IMP-068, IMP-077), excluded profile fields (IMP-074), Arabic PDF support before launch (IMP-075), parser sandbox with the worker hosting decision (IMP-081), deployment, Package 4.

---

The following is the earlier status (Package 2B), kept as history, not current authorization:

## Package 2B status (history)

_Superseded: Package 2B was later approved and merged (PR #9, `322bafe`)._

| | |
|---|---|
| Current package | **Package 2B: Background Jobs, Private Storage, and AI Gateway** |
| Status | **Independent review findings addressed (IMP-071–IMP-073). Awaiting independent re-review and owner approval.** Not merged, not deployed. |
| Branch / base | `milestone/package-2b-jobs-storage-ai` from `main` at `053786d` (Package 2A, PR #8) |
| Date | 2026-12-05 |
| Next | Package 3. **Not started; requires explicit approval.** |

| Package | Status |
|---|---|
| 0 Blueprint consolidation | ✅ Approved and merged (PR #6, `32a47e5`) |
| 1 Shared application foundation | ✅ Approved and merged (PR #7, `8dc4a4f`) |
| 2A Identity and tenant isolation | ✅ Approved and merged (PR #8, `053786d`) |
| 2B Background jobs, private storage, AI gateway | **Implemented; in review** |
| 3–7 | Not started |

## Package 2B summary

| Area | Status |
|---|---|
| Background jobs | **Implemented:** Celery 5.7 with a Redis broker; worker and beat processes; JSON tasks, late acknowledgement, no result backend |
| Transactional email | **Implemented:** a durable PostgreSQL outbox. Verification, recovery and invitation emails are queued in the request transaction (no broker call on the request path) and delivered by a separate dispatcher (beat every 5 seconds, run by a worker), with bounded retry, leases, claim tokens and operator commands. 2A recipient rules, expiries, single use and generic responses are preserved (`package-2b/EMAIL_OUTBOX.md`) |
| Private storage | **Implemented:** private S3 adapter (SSE, presigned GET for `clean/` only, 60 s), server-side ownership and tenant checks, quarantine, ClamAV scanning workflow with retries, promotion bound to the scanned object (conditional copy plus digest check), operator commands (`package-2b/PRIVATE_STORAGE.md`) |
| AI gateway | **Implemented:** provider interface, test provider, configurable Kimi adapter (one attempt per call, no automatic retries), emergency switches, atomic token budgets, timeouts, strict output validation, content-free ledger (`package-2b/AI_GATEWAY.md`) |
| Upload and AI endpoints | **Missing (not authorized):** candidate CV upload and parsing need separate approval (IMP-069) |
| Live SES, S3 and Kimi | **Missing (not authorized):** verified only against local test infrastructure (IMP-068) |
| Deployment | **Missing:** Package 7 |

Design record (committed before coding): `package-2b/`. Evidence: `audit-logs/package-2b/README.md`. Register: new entries IMP-063–IMP-073 (IMP-071–IMP-073 are the independent review findings, resolved pending re-review). IMP-050 stays open until CI and the re-review accept its checks.

### Next owner actions

1. Independent re-review of PR #9, then merge approval.
2. Separately: live SES, S3 and Kimi configuration, retention policy (IMP-063), ClamAV hosting (IMP-066), AI cost units (IMP-067), Package 3.

---

The following is the earlier status (Package 2A), kept as history, not current authorization:

## Package 2A summary

| Area | Status |
|---|---|
| Backend foundation | **Implemented:** Django 5.2 LTS / DRF modular monolith (`backend/`), PostgreSQL migrations, startup environment validation, development/test/staging/production settings, request IDs, uniform error envelope |
| Identity | **Implemented:** candidate-only registration (closed by default in staging and production behind a server-side switch, D-062), email verification that sets the first password, sign-in, sign-out (redirects only after confirmed logout), password recovery (24 h / 1 h / 72 h single-use tokens), invitation-only activation for privileged accounts, session registry and revocation, absolute session deadlines (14 days / 12 hours, D-063), rate limits, identical recovery responses, cookie sessions with CSRF on every write |
| MFA | **Implemented:** TOTP with recovery codes (django-otp) required for every employer member and platform administrator before privileged access; per-session verification; verification and enrollment serialized with row locks and backed by unique indexes |
| Tenancy | **Implemented:** users, organizations, memberships (one per user per organization), active organization re-validated on every request, member list/read/update scoped to it |
| Protected areas | **Implemented:** `/career`, `/employer`, `/admin` require a session confirmed by the backend on every request; sign-in and MFA redirects; permission-denied and fail-closed pages |
| Audit | **Implemented:** append-only (model guard and PostgreSQL trigger), allow-listed metadata, request IDs |
| Provisioning | **Implemented:** operator commands for organizations, members and platform administrators, with invitation links |
| Email delivery from deployed environments | **Missing:** AWS SES selected (D-061); configuration and live sending need deployment approval (IMP-048, `package-2a/EMAIL_DELIVERY.md`) |
| Deployment | **Missing:** Package 7 |
| Shell previews | Moved to `/design-system/previews/<area>`, development builds only |

Design record and contracts: `package-2a/`. Evidence: `audit-logs/package-2a/README.md`. New register entries: IMP-046–IMP-059 (IMP-055–IMP-058 are the independent review findings, all resolved).

### Owner decisions at the review checkpoint

- D-061: AWS SES is the transactional email provider (configuration and live sending need deployment approval).
- D-062: public candidate registration closed by default in staging and production, behind a server-side switch.
- D-063: 14-day candidate and 12-hour privileged absolute session limits; MFA for every employer role.

### Next owner actions

1. Independent re-review of PR #8, then merge approval.
2. Separately: deployment, SES configuration and live sending, public registration launch, Package 2B.

---

The following is the earlier status (Package 1), kept as history, not current authorization:

## Package 1 summary

| Area | Status |
|---|---|
| Shared components (`frontend/src/components/`) | **Implemented:** buttons, icon buttons, fields, select, search, checkbox, radio, switch, card, badge, avatar, tabs, table, pagination, filter bar, dialog, drawer, confirm dialog, dropdown menu, tooltip, alert, toast, breadcrumbs, page header, spinner, skeleton, empty/error/unavailable/permission-denied/not-found states. Native elements, design tokens, no new dependencies |
| Candidate shell `/career` | **Implemented (development preview):** desktop top navigation, mobile bottom navigation, search/inbox/notifications/profile entry points. Modules unavailable |
| Employer shell `/employer` | **Implemented (development preview):** grouped sidebar, drawer below `lg`, standard density. All modules explicitly unavailable |
| Super Admin shell `/admin` | **Implemented (development preview):** grouped sidebar, drawer, compact density. No admin functionality or data |
| Public website `/` | **Implemented:** header, footer, landing page migrated from the reference with honest availability copy; replaces the 1.1 placeholder |
| Routing | Typed central navigation (`config/navigation.ts`), route groups, loading/error/not-found boundaries, genuine 404s |
| Development-only exclusion | Shells and component gallery absent from staging and production builds (verified, incl. negative control) |
| Authentication, data, AI, business modules | **Missing** by design (Packages 2–6) |
| Visual baselines for new pages | **Missing** until visual approval (IMP-030); foundation baselines removed with the placeholder |

Finalization checkpoint (2026-12-04): branded root 404 and global error fallback (IMP-042), toast region "Status messages" (IMP-039), semantic tokens replacing literal palette classes with unchanged appearance (IMP-040), deployment verification requirements rewritten (IMP-038), 49 review screenshots, and owner-approved re-rendering of the `not-found` and `studio` baselines. Evidence: `audit-logs/package-1/FINALIZATION.md`. CI with the approved baselines: run `47343428993` on `d4e81e7`, success (Chromium 214 passed, Firefox 219 passed, WebKit 319 passed). Previously verified: run `47331503481` (stabilization head `fe1b65f`), success.

Stabilization checkpoint (2026-12-04): CI cross-engine failure fixed (test defect), self-review accessibility fixes, deferred-functionality map, Radix recommendations, branded 404 recommendation and preview-enable verification in `audit-logs/package-1/STABILIZATION.md` (IMP-038–IMP-043). No new dependencies, CI changes or baselines.

Evidence: `audit-logs/package-1/README.md` (commands, results, deviations, security, CI recommendation). Screenshots: `screenshots/package-1/`. New register entries: IMP-028–IMP-037 (IMP-020 partly addressed).

### Decisions requested from the product owner

1. Review and approve Package 1 and its screenshots.
2. Approve or adjust intentional visual deviations (IMP-028, IMP-029, IMP-034).
3. Approve rendering visual baselines for the landing page and shells after review (IMP-030).
4. Decide on Radix primitive approval before complex inputs (IMP-033) and on change-aware CI (IMP-035).
5. ~~Branded 404 and toast label~~: approved and implemented in the finalization checkpoint (IMP-042, IMP-039).
6. Review the new semantic roles (IMP-040) and the re-rendered `not-found` / `studio` baselines.
7. Approve landing page and shell baselines after visual review (IMP-030).

---

The following is the earlier status (Package 0 / Milestone 1.3), kept as history, not current authorization:

## Previous status (Package 0)
Milestone 1.3 approved and merged in PR #5, merge SHA `0e07f6296f2a652b223eadccb8b8f10f2e108617`. Owner approved IMP-023–025 with design review during migration. Post-merge CI not independently verified here. Package 0 documentation baseline submitted for review; no implementation authorized. Next: detailed Package 1 scope and owner approval. Backend direction approved D-020–027, not implemented. See [blueprint](product/MASTER_PRODUCT_BLUEPRINT.md) and [delivery](delivery/PRODUCTION_LAUNCH.md). The following is the historical 1.3 status snapshot, not current authorization.

# Project Status

| | |
|---|---|
| Current milestone | **1.3: Design Tokens and Brand Foundations** |
| Status | **Implemented. Awaiting independent review and owner approval.** |
| Branch / PR | `milestone/1.3-design-foundations` / PR (see below) |
| Date | 2026-12-05 |
| Next milestone | 1.4 Shared UI component library. **Not started; requires explicit approval.** |

## Approved roadmap (D-011)

Preparation milestones:

| Milestone | Status |
|---|---|
| 0.1 Figma source import and technical audit | ✅ Approved and merged to `main` (PR #1). Import verified byte-identical (`IMPORT_VERIFICATION.md`). |
| 0.2 Independent review | ✅ Recorded in `INDEPENDENT_REVIEW.md` (partial verification, see that file). |
| 0.3 Product knowledge / 0.4 Governance | ✅ Approved and merged to `main` (`PRODUCT_VISION.md`, `DECISIONS.md` D-001–D-011, `ENGINEERING_GOVERNANCE.md`, `ROADMAP.md`, `IMPROVEMENT_REGISTER.md`). D-012–D-019 approved 2026-12-04 and recorded in 1.3. |

Frontend migration sequence (`ROADMAP.md`):

| Milestone | Deliverable | Status |
|---|---|---|
| 1.1 | Next.js project foundation | ✅ Approved and merged to `main` (PR #3) |
| 1.2 | Testing and CI infrastructure | ✅ Approved and merged to `main` (PR #4) |
| 1.3 | Design tokens and brand foundations | **Implemented, in review** |
| 1.4 | Shared UI component library | Not started |
| 1.5 | Application layouts and navigation | Not started |
| 1.6 | Mock providers and development controls | Not started |
| 1.7 | Public website | Not started |
| 1.8 | Candidate registration and onboarding | Not started |
| 1.9 | Candidate Career Command Center | Not started |
| 1.10 | Candidate profile and Digital Twin | Not started |
| 1.11 | Opportunities and applications | Not started |
| 1.12 | Career growth and AI interfaces | Not started |
| 1.13 | Super Admin application | Not started |
| 1.14 | Employer application screens available in Figma | Not started |
| 1.15 | Complete frontend regression testing | Not started |
| 1.16 | Staging deployment and acceptance | Not started |

## Current implementation status

| Area | Status |
|---|---|
| `frontend/` | **Implemented (foundations only):** Next.js 16.5.0 App Router, React 19.3.1, strict TypeScript 5.9.3, Tailwind CSS 4.3.5, pnpm 10.28.0. One development placeholder page. |
| Lint, format, tests, CI | **Implemented (1.2, extended in 1.3):** ESLint 10, Prettier 3, Vitest, Playwright (7 projects), axe-core, strict visual regression, GitHub Actions, Dependabot. |
| Design foundations | **Implemented (1.3):** multi-layer typed tokens generated into Tailwind CSS 4; light/dark/system themes; self-hosted English and Arabic typography; density; motion; AI visual language tokens; temporary brand configuration; Design System Studio (development builds only). `DESIGN_SYSTEM.md` |
| Shared components, layouts, navigation | **Missing** (1.4, 1.5). Component tokens exist; no components consume them yet. |
| Product screens | **Missing.** Not migrated yet (1.7–1.14). |
| Brand | **Simulated / temporary:** placeholder name `Career platform` and monogram mark. Permanent name, domain and logo are owner decisions. |
| AI | **Missing.** Only visual tokens and specimens exist; no AI runs, no confidence values are shown. |
| Authentication, data, mock providers | **Missing** in `frontend/` (1.6 and later). |
| Backend, database, hosting, deployment | **Not decided, not started.** |
| Branch protection | **Prepared, not active** (`BRANCH_PROTECTION.md`, IMP-015). |
| `design-reference/` | Unchanged since import (CI guard and local `git diff` check). |

## Milestone 1.3 deliverables

| Task | Result |
|---|---|
| Record D-012–D-019, update governance | ✅ `DECISIONS.md`, `AGENTS.md`, `ENGINEERING_GOVERNANCE.md` |
| 1. Inspect reference brand kit, styles, tokens; reconcile | ✅ 11 inconsistencies documented and resolved (`DESIGN_SYSTEM.md` § Reference audit, IMP-022) |
| 2. Foundations D-012–D-019 | ✅ Brand config, themes, typography, density, motion, AI visual language, four token layers |
| 3. Design System Studio | ✅ `/design-system`, development builds only; excluded from staging and production builds (verified) |
| 4. Temporary configurable brand | ✅ No permanent name or logo; unit test forbids the undecided name in `src/` |
| 5. Licensed, locally hosted fonts | ✅ Inter, Noto Sans Arabic, JetBrains Mono (SIL OFL 1.1), via `next/font/local`; deviations documented |
| 6. Testing infrastructure and strict visual regression preserved | ✅ Strict comparison unchanged; 14 existing baselines intentionally re-rendered, 14 studio baselines added (`audit-logs/milestone-1.3/visual-baselines.md`) |
| 7. Tests | ✅ Theme persistence, system preference, hydration and flicker, RTL/LTR, density, reduced motion, accessibility, studio exclusion |
| 8. Documentation | ✅ `DESIGN_SYSTEM.md`, `TESTING_AND_CI.md`, `frontend/README.md` |
| 9. Status, register, roadmap | ✅ This file, `IMPROVEMENT_REGISTER.md` (IMP-022–IMP-027), `ROADMAP.md` |

Evidence: `audit-logs/milestone-1.3/` (summary in its `README.md`).

## Limitations

- Dark theme, Arabic typography choices and AI state colors are engineering proposals; design review recommended (IMP-024).
- Semantic `primary` is brand indigo, unlike the reference's near-black shadcn default (IMP-023).
- Reference text colors that fail AA must be remapped when screens migrate, a visible change needing approval (IMP-025).
- High-contrast and enterprise themes prepared, not implemented (IMP-026). Studio is not available on staging (IMP-027).
- Firefox, WebKit and screenshot rendering run only in GitHub Actions (IMP-019).
- Branch protection not active (IMP-015, IMP-016); visual tolerance decision pending (IMP-017).

## Decisions requested from the product owner

1. Review and approve Milestone 1.3.
2. Confirm indigo semantic `primary` for ported shadcn components (IMP-023).
3. Arrange a design review of the dark theme, Arabic typography and AI state colors (IMP-024).
4. Earlier open items: branch protection (IMP-015/016), visual tolerance (IMP-017), rendering model (IMP-012).
5. Approve the scope of Milestone 1.4 before it starts.
