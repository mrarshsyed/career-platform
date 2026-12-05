# Package 5A: Employer Verification and Jobs (design record)

Written and committed **before implementation**. Base: `main` at `8ab0002` (Package 4 merge, PR #12). Branch: `milestone/package-5a-employer-jobs`.

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Endpoints, payloads, error codes, rate limits |
| [PERMISSIONS.md](PERMISSIONS.md) | Who may call what; tenant isolation; MFA |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests written before implementation |
| [REVIEW_FIXES.md](REVIEW_FIXES.md) | Independent review findings and their fixes |

## Scope (as approved)

1. **Employer verification:** a manual workflow for platform administrators on the existing organizations. Records who verified and when. Unverified organizations may draft jobs but cannot publish them.
2. **Job management:** authorized members create, edit, publish and close their organization's jobs, through the existing employer area, membership roles and MFA. Verification and publication changes are audited.
3. **Job visibility:** read endpoints return only published, unexpired jobs of verified, active organizations. Expiry is evaluated on every read; nothing depends on a scheduled task.

**Not in scope:** matching, applications, applicant pipeline, job approval chains, assignments, AI job descriptions, job moderation, public (anonymous) job pages and SEO, master data (skills and occupations), public employer signup. Public registration stays closed (D-062). Synthetic data only.

## Routine decisions taken in this record (flagged for review)

| # | Decision | Why |
|---|---|---|
| DEC-5A-1 | **Who verifies:** an active `platform_admin` with MFA verified in the session. A narrower "trust" admin role is Package 6 (granular admin roles); only one platform role exists today | Reuses the existing role and `IsPlatformAdmin`; the permission matrix's "designated trust role + MFA" is met as closely as the current model allows |
| DEC-5A-2 | **Verification is binary** (`unverified` / `verified`) with **revoke**. Verifying stores `verified_at` and `verified_by`; revoking clears them. The full history is in the append-only audit trail | Smallest model that records who and when and lets an admin undo a mistake. Document checks, risk scoring and suspension workflow stay in D-044 / Package 6 |
| DEC-5A-3 | **Role grants** (provisional): owner and admin create, edit, publish and close; recruiter creates and edits **drafts** only; hiring manager reads only | No job assignment or delegation model exists yet, so the matrix's "delegated verified scope" for recruiters is not granted. Least privilege until the owner decides |
| DEC-5A-4 | **Who reads published jobs:** signed-in candidates with career access (`/career/opportunities`). No anonymous listing in 5A | Harvesting risk (threat model) and no approved public job pages; opening them is a separate decision |
| DEC-5A-5 | **Expiry is required to publish**, at most **90 days** ahead, and a job is visible only while `expires_at > now` (the boundary instant is already expired) | Prevents perpetual postings; read-time check needs no scheduler |
| DEC-5A-6 | **Closing is terminal** (no reopen; clone is a later job-creation mode). A draft may be closed to discard it. No hard delete | Keeps the audit history and makes "no longer visible" final |

## Data model and migrations

`tenancy.0002_organization_verification` (adds to `Organization`; existing rows become `unverified`):

| Field | Type |
|---|---|
| `verification_status` | `unverified` (default) / `verified` |
| `verified_at` | datetime, null |
| `verified_by` | FK user, null, `PROTECT` |

Check constraint: `verified` ⇔ `verified_at` and `verified_by` set.

`jobs.0001_initial` (new app `apps.jobs`, model `Job`):

| Field | Notes |
|---|---|
| `id` | UUID |
| `organization` | FK, `PROTECT`; every employer query filters on it |
| `status` | `draft` / `published` / `closed` |
| `title` | ≤ 150 |
| `description` | ≤ 10 000 |
| `employment_type` | `full_time`, `part_time`, `contract`, `internship` (same vocabulary as the candidate profile) |
| `workplace_type` | `onsite`, `hybrid`, `remote` (same vocabulary as the candidate profile) |
| `location_city` | ≤ 100 |
| `location_country` | ISO 3166-1 alpha-2 (existing code list) |
| `salary_min`, `salary_max`, `salary_currency`, `salary_period` | optional; all-or-nothing except `salary_max`; `max ≥ min`; ISO 4217; `annual`/`monthly` |
| `internal_reference` | ≤ 64, **employer-only** (never in candidate responses) |
| `expires_at` | datetime, null in drafts |
| `revision` | optimistic concurrency, starts at 1 |
| `created_by`, `updated_by`, `published_by`, `closed_by` | FK user, `PROTECT`; employer-only |
| `created_at`, `updated_at`, `published_at`, `closed_at` | |

Check constraints: status in the three values; `published` ⇒ `published_at` and `expires_at` set; `closed` ⇒ `closed_at` set; salary completeness and `salary_max ≥ salary_min`. Index on `(status, expires_at)` for the visible query, and `(organization, created_at)`.

## Publishing fields

A draft needs only a **title** (format rules for every field always apply). To publish, and for every edit while published, the job must have: **title** (≥ 3 characters), **description** (≥ 50 characters), **employment type**, **workplace type**, **location country**, and **expires_at** in the future and no more than 90 days from now. Missing items return `400 publish_requirements` with a field map.

## State transitions

```
          create            publish (owner/admin, verified org, requirements met)
  (none) ───────► draft ─────────────────────────────────► published ──close──► closed
                    │                                       │  (owner/admin)      ▲
                    └───────────── close (discard) ─────────┼─────────────────────┘
                                                            │
                                   expires_at ≤ now  ──►  "expired" (derived, not stored)
```

| From | Action | To | Who | Other conditions |
|---|---|---|---|---|
| — | create | draft | owner, admin, recruiter | title |
| draft | edit | draft | owner, admin, recruiter | format rules |
| draft | publish | published | owner, admin | organization `verified` and `active`; publishing fields |
| draft | close | closed | owner, admin | — |
| published (incl. expired) | edit | published | owner, admin | publishing fields still met; a new `expires_at` (≤ 90 days) makes an expired job visible again |
| published (incl. expired) | close | closed | owner, admin | — |
| closed | any | — | nobody | `409 invalid_transition` |

Every write carries the `revision` the client read; a mismatch returns `409 stale_revision`. Transitions lock the job row. The employer API reports `effective_status` (`draft`, `published`, `expired`, `closed`) and `visible` (whether candidates can currently see it, which also reflects verification).

## Visibility (read side)

A job is visible if and only if, at the moment of the read: `status = published`, `expires_at > now`, organization `verification_status = verified` and `status = active`. The list and the detail endpoint use the same query; a job that is not visible returns the same `404` as an unknown ID. Revoking verification or suspending the organization hides its jobs immediately.

## Audit events

`organization.verified`, `organization.verification_revoked` (actor: admin; organization), `job.created`, `job.updated` (changed field names only), `job.published`, `job.closed`, and `job.publish_denied` with `reason` (`organization_unverified`, `publish_requirements`, `role`). Metadata holds IDs, states and field names, never job text.

## Screens (existing navigation items, no screens removed)

| Route | Content |
|---|---|
| `/employer/jobs` | Organization jobs, verification banner, new draft |
| `/employer/jobs/<id>` | Edit form, publish and close with confirmation, status and visibility |
| `/admin/organizations` | Organizations with verification state; verify and revoke with confirmation |
| `/career/opportunities` | Visible jobs (no matching; says so) |
| `/career/opportunities/<id>` | Job detail, or a not-available state |

## Processes

No background task, no AI call, no new dependency.

## Implemented, simulated, missing

| Area | Status |
|---|---|
| Employer verification | **Implemented:** `tenancy.0002`; `POST /admin/organizations/<id>/verification` (verify, revoke) for platform admins with MFA; `verified_at` and `verified_by` stored; audited; `/admin/organizations` screen with confirmation |
| Job management | **Implemented:** `apps.jobs` (`jobs.0001`); create, edit, publish, close under `/organization/jobs`, scoped to the active organization, role grants per DEC-5A-3, MFA on every route, optimistic revisions, row locks, database check constraints; audited creation, edits (field names only), publication, refused publication and closing; `/employer/jobs` screens |
| Job visibility | **Implemented:** `GET /jobs` and `GET /jobs/<id>` for candidates, one `visible()` query evaluated at read time (status, expiry, verification, organization status; since Package 6D also no active moderation hold); not-visible jobs are `404`; allow-listed public fields; `/career/opportunities` screens |
| Simulated | **Nothing.** No fixture jobs or organizations exist outside tests; tests and the browser run use synthetic `example.test` accounts |
| Missing (not in scope) | Matching, applications, pipeline, assignments and delegation, job moderation, reopen and clone, anonymous public job pages and SEO, master data for skills and occupations, employer self-signup, pagination of the employer list |

## Limitations and assumptions

- **Existing organizations start unverified** after `tenancy.0002`. Any organization already provisioned (for example on staging) must be verified by a platform admin before it can publish.
- **One admin role verifies** (DEC-5A-1). A dedicated trust role is Package 6 (IMP-089). _Superseded by Package 6A: verification also needs an explicit `verify_employers` grant (`docs/package-6a/`)._
- **Recruiters cannot publish** until assignments or delegation exist (DEC-5A-3, IMP-089).
- **Closing date** is entered as a calendar date and stored as 23:59:59 UTC of that day; the form allows up to 89 days ahead so the end of that day stays inside the 90-day window. The API accepts any instant within 90 days.
- **Revocation** keeps jobs `published` in the database but invisible; re-verifying makes unexpired ones visible again. Drafts are never affected.
- **Employer list** returns the newest 200 jobs without pagination; the job editor loads the list for the organization's verification and permissions plus the job itself (IMP-090).
- **Candidate list** is ordered by publication time only; there is no search, filter or matching.
- Employer job routes are not rate limited beyond the session and CSRF controls; candidate reads are limited to 600 per hour per user.
