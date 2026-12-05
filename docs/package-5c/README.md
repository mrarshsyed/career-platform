# Package 5C: Employer Applicant Pipeline (design record)

Written and committed **before implementation**. Base: `main` at `3ff48ed` (Package 5B merge, PR #14). Branch: `milestone/5c-employer-applicant-pipeline`.

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Endpoints, payloads, error codes |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Permissions and the tests written for this package |

## Scope (as approved)

1. **Employer applicant inbox:** a list and a detail view of a job's applications under the existing employer jobs area, showing only the candidate's immutable application snapshot. Every read and write enforces active organization, active membership, MFA and job scope on the backend; anything outside the caller's scope is `404`.
2. **Pipeline and withdrawal:** Submitted → In review → Shortlisted, rejection from any active stage, candidate withdrawal from any active stage. Rejection and withdrawal are terminal. Status changes and withdrawal are serialized on the application row; stale updates are refused.
3. **Candidate status and internal notes:** candidates see their current status in My Applications; employer notes never reach candidate responses or audit metadata. Status changes are audited with actor, application ID, prior and new status.

**Not in scope:** structured job requirements (IMP-091), notifications and email, interview scheduling, offers, live candidate data, deployment, recruiter and hiring-manager access (below).

## Permission choice for this checkpoint (DEC-5C-1)

Applicant access is granted to **organization owners and admins only**. Recruiters and hiring managers get `403 permission_denied` on every applicant route, even for their own organization's jobs.

Reason: the baseline matrix (`docs/security/PERMISSION_MATRIX.md`) grants recruiters and hiring managers applicant access only for **assigned** jobs, and job assignments do not exist yet. Granting them organization-wide access now would exceed the baseline; giving them none keeps the default-deny rule. When job assignments are built, the checks in `apps/applications/pipeline.py` (`REVIEW_ROLES` and the job lookup) are the single place to extend.

| Action | Owner | Admin | Recruiter | Hiring manager | Other organization | Platform admin | Candidate | Anonymous |
|---|---|---|---|---|---|---|---|---|
| List a job's applications | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Read an application (snapshot, notes) | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Change status | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Add a note | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Withdraw (own application) | — | — | — | — | — | — | ✓ | `401` |

Order of checks, as in 5A: authentication, employer membership, MFA (`403 mfa_required`), active organization, job lookup in the active organization (`404`), role (`403`), organization verified (`403 organization_unverified`, added in Package 6A), application lookup **within that job** (`404`), then state rules (`409`). An application ID from another job of the same organization is `404` under the wrong job. No route accepts an organization ID. Platform admins have no membership, so no access.

## Pipeline

| Status | Candidate label | Active | Set by |
|---|---|---|---|
| `submitted` | Submitted | yes | candidate (5B) |
| `in_review` | In review | yes | employer |
| `shortlisted` | Shortlisted | yes | employer |
| `rejected` | Not selected | no (terminal) | employer |
| `withdrawn` | Withdrawn | no (terminal) | candidate |

Allowed transitions (everything else is `409 invalid_transition`):

| From | Employer | Candidate |
|---|---|---|
| `submitted` | `in_review`, `rejected` | `withdrawn` |
| `in_review` | `shortlisted`, `rejected` | `withdrawn` |
| `shortlisted` | `rejected` | `withdrawn` |
| `rejected`, `withdrawn` | — | — |

No backward moves, no skipping (`submitted` → `shortlisted` is refused) and no reopening (DEC-5C-2). Employer status changes and candidate withdrawal are allowed whatever the job's state (draft cannot have applications; published, expired or closed all allow them), as long as the organization and membership are active (DEC-5C-3). Since Package 6A, every employer applicant route also requires the organization to be verified (`403 organization_unverified` otherwise); candidate withdrawal does not.

## Concurrency and stale updates (DEC-5C-4)

- The application gains a `revision` (starts at 1, incremented by every status change, employer or candidate). The employer sends the revision it saw; a different revision is `409 stale_revision` and nothing changes.
- Both the employer status change and the candidate withdrawal take `SELECT … FOR UPDATE` on the application row, then check the state, then write and audit in the same transaction. Whichever takes the lock first wins; the other re-reads the committed row:
  - withdrawal first → the employer change finds `withdrawn` → `409 invalid_transition`; nothing is revived;
  - employer change first → the withdrawal finds the new active status and withdraws it (withdrawal is allowed from any active stage); if the employer had rejected, the withdrawal gets `409 invalid_transition`.
- The candidate withdrawal does not send a revision (the 5B API is unchanged): withdrawing is always the candidate's right while the application is active.
- The PostgreSQL trigger is the last line: it rejects any status change outside the table above, so no code path can revive a withdrawn or rejected application or skip a stage.

## Data model and migration

`applications.0003_pipeline` (existing rows are preserved: submitted stays submitted, withdrawn stays withdrawn):

| Change | Notes |
|---|---|
| `status` choices | adds `in_review`, `shortlisted`, `rejected` |
| `revision` | positive integer, default 1 for existing rows |
| `status_changed_at` | added nullable, backfilled to `withdrawn_at` or `submitted_at`, then `NOT NULL` |
| `status_changed_by` | FK user, nullable, `PROTECT`; `NULL` for submission and for existing rows; the candidate for withdrawal; the employer member for pipeline changes. **Never returned to the candidate** |
| Check constraints | status in the five values; `withdrawn_at` set exactly when the status is `withdrawn` (replaces `applications_status_withdrawn_at`) |
| Trigger | `CREATE OR REPLACE FUNCTION` keeps every 5B immutability check (job, candidate, snapshot, job snapshot, profile revision, submission time) and allows only the transitions above. The reverse operation restores the 5B function body (see *Rollback* below: reversing is not a supported rollback) |
| `ApplicationNote` | new table: `id`, `application` (FK, `PROTECT`), `author` (FK user, `PROTECT`), `body` (≤ 2,000 characters), `created_at`. Append-only in this package: no edit or delete route |

The one-application-per-job unique constraint and the snapshot protection are unchanged.

### Rollback (review fix 2)

**Reversing `applications.0003_pipeline` is not a supported rollback.** Reversing it drops the `applications_applicationnote` table, so **every employer note is lost**, even when every application is still `submitted` or `withdrawn` and so compatible with Package 5B. It also drops `revision`, `status_changed_at` and `status_changed_by`, and it fails on the restored 5B check constraint as soon as any application is `in_review`, `shortlisted` or `rejected`.

Operators follow the existing procedure in `docs/infrastructure/STAGING.md`, *Rollback across a migration*:

1. **Before** migrating to the release containing this package, take the pre-migration dump with `infrastructure/staging/backup-db.sh "pre-<release>"` (application writers stopped).
2. To roll back, stop the writers and restore that dump into an empty database with `infrastructure/staging/restore-db.sh`, then start the previous release.

Every write after the dump is lost, including notes, status changes and withdrawals made under 5C. `manage.py migrate applications 0002` is for disposable development and test databases only (the migration test M1 uses it on synthetic data).

## Notes privacy (DEC-5C-5)

- Notes are returned only by the employer application detail route, to owners and admins of the job's organization.
- Candidate routes (`/me/applications…`, `/jobs…`) never query notes; tests assert the note text appears in no candidate response.
- Audit `application.note_added` stores `application_id` and `job_id` only; the body is not in the allow-list and is asserted absent from every audit row.
- The employer's identity on status changes (`status_changed_by`) is not returned to candidates either.

## Audit

| Event | Actor | Metadata |
|---|---|---|
| `application.status_changed` | employer member | `application_id`, `job_id`, `from_status`, `to_status` |
| `application.withdrawn` (5B, unchanged event) | candidate | `application_id`, `job_id`, `status`, plus `from_status` |
| `application.note_added` | employer member | `application_id`, `job_id` |

`from_status` and `to_status` are added to the audit metadata allow-list. Refused requests (`403`, `404`, `409`) are not audited, as for 5A job edits.

## Screens

| Route | Content |
|---|---|
| `/employer/jobs/<jobId>` | Existing editor gains an *Applicants* link when `permissions.view_applicants` is true |
| `/employer/jobs/<jobId>/applicants` | Applicant list: candidate name, headline, status, submitted date |
| `/employer/jobs/<jobId>/applicants/<applicationId>` | The snapshot as submitted, status with the allowed next actions (rejection behind a confirmation), internal notes with an add form |
| `/career/applications`, `/career/applications/<id>` | Status labels for the new statuses; withdrawal offered from any active status |

No background task, AI call, notification or new dependency.

## Decisions taken in this record (flagged for review)

| # | Decision |
|---|---|
| DEC-5C-1 | Owners and admins only; recruiters and hiring managers `403` until job assignments exist |
| DEC-5C-2 | Strictly forward pipeline, no skipping, no reopening of rejected or withdrawn applications |
| DEC-5C-3 | Employers keep reviewing after a job closes or expires and after verification is revoked; withdrawn applications stay listed with their snapshot (retention remains IMP-093). _Partly superseded by Package 6A (DEC-6A-6): review is paused while the organization is not verified; closing and expiry still do not pause it._ |
| DEC-5C-4 | Row lock plus application `revision`; the employer must send the revision it saw; candidate withdrawal needs no revision |
| DEC-5C-5 | Notes are internal, append-only, owners and admins only, never in candidate responses or audit metadata |
| DEC-5C-6 | Candidates see `rejected` as *Not selected*; no reason is recorded or shown |

## Implementation status

| Area | Status |
|---|---|
| Applicant inbox | **Implemented:** `apps/applications/pipeline.py` and `employer_views.py`; `/employer/jobs/<jobId>/applicants` and `/employer/jobs/<jobId>/applicants/<applicationId>`; *Applicants* link in the job editor for owners and admins |
| Scope and permissions | **Implemented** as DEC-5C-1: employer membership, MFA, active organization, job in that organization (`404`), owner or admin (`403`), application within that job (`404`) on every read and write |
| Pipeline | **Implemented:** submitted → in review → shortlisted, rejection from any active stage, terminal rejection and withdrawal; enforced in the service, the database trigger and the UI (only allowed actions shown; rejection behind a confirmation) |
| Serialization | **Implemented:** `FOR UPDATE` on the application row for employer changes and candidate withdrawal; employer revision check (`409 stale_revision`); tested with real concurrent transactions in both orders, and shown to fail without the row lock |
| Candidate status | **Implemented:** My Applications shows Submitted, In review, Shortlisted, Not selected or Withdrawn, with the last change date; withdrawal from any active stage; a refused withdrawal reloads the status |
| Notes | **Implemented:** append-only internal notes; never in candidate responses or audit metadata (tested on every candidate route and every audit row) |
| Audit | **Implemented:** `application.status_changed` (actor, `application_id`, `job_id`, `from_status`, `to_status`), `application.note_added` (IDs only), `application.withdrawn` gains `from_status` |
| Migration | `applications.0003_pipeline`; existing submitted and withdrawn rows preserved (test M1). Not reversible without data loss: rollback is the pre-migration backup and restore (*Rollback*, review fix 2) |
| Simulated | Nothing. Synthetic data in tests only |
| Recruiter and hiring-manager access, job assignments, notifications, interviews, offers, structured requirements, deployment | **Missing (not in scope)** |

Shared frontend code: the snapshot view moved from `modules/candidate` to `components/applications/shared-profile.tsx` and the application types to `lib/applications/`, because modules may not import from each other (`src/modules/README.md`). No behaviour change for the candidate screens.

## Limitations

- Recruiters and hiring managers cannot see applicants at all until job assignments exist (DEC-5C-1, IMP-095).
- No notification to the candidate on a status change, or to the employer on withdrawal; the candidate sees the change on their next visit.
- No reason is recorded for a rejection; the candidate sees *Not selected* (DEC-5C-6).
- Notes cannot be edited or deleted. The detail returns the newest 200 notes (oldest to newest within that set) and says how many older notes are omitted; there is no way to page to the older ones yet (review fix 1). The applicant list returns the newest 200 applications without pagination, search or filters.
- No bulk actions, no stage beyond shortlisted (interviews and offers are later packages).
- Withdrawn and rejected applications keep their snapshot visible to owners and admins; retention and erasure remain open (IMP-093).
- Applicant contact details in the snapshot (email, phone) are visible to owners and admins as the candidate agreed at submission; no masking.
