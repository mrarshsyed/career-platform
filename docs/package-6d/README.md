# Package 6D: Job Moderation (design record)

Written and committed **before implementation**. Base: `main` at `8a5f347` (Package 6C merge, PR #19). Branch: `milestone/6d-job-moderation`.

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Admin moderation routes and changed responses |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests for this package |
| [PROVISIONING.md](PROVISIONING.md) | Granting and removing `moderate_jobs` |
| [REVIEW_FIXES.md](REVIEW_FIXES.md) | Fixes after independent review |

## Scope (as approved)

1. **Moderation dashboard.** An admin screen (`/admin/jobs`) and API to find published jobs, place a moderation hold with a required reason, and lift it. Verified MFA plus a new explicit grant, rechecked inside every mutation transaction (6A). The hold is separate from the employer's job lifecycle; employer edits never clear it.
2. **Visibility and applications.** The shared visibility rule (`Job.objects.visible()`, 5A) excludes held jobs, so they leave candidate listings and direct links (existing `404`) and accept no new applications. Lifting restores visibility only if every existing rule still holds. Placing a hold is serialized against submission with the existing job row lock. Existing applications stay readable and withdrawable.
3. **Audit and acceptance.** Who placed or lifted a hold, when, and the hold reason; moderation reasons never reach candidates.

**Not in scope:** notifications to employers or candidates, appeals, entitlements, moderation of drafts or of other content, pausing employer applicant review, deployment.

## Decisions taken in this record (flagged for review)

| # | Decision | Why |
|---|---|---|
| DEC-6D-1 | **New permission `moderate_jobs`** in `identity.PlatformPermissionGrant` (`identity.0007`). Granted and removed only by the 6A operator commands; nobody receives it by migration, provisioning or another grant. | The matrix row *Verify employer/moderate job: designated trust role + MFA*; same pattern as DEC-6A-1, DEC-6B-1, DEC-6C-1. |
| DEC-6D-2 | **Every `/admin/jobs*` route, read or write,** needs an active platform admin, MFA in the session and the grant, re-read per request. Writes recheck active account, role and grant inside their transaction under `FOR UPDATE` on the admin's own user row; lock order: admin user row, then job row, then hold rows. Writes refused for a missing grant are audited (`job.moderation_denied`, `reason: permission`); refused reads are not. | 6A review fix 1 pattern: a grant removal and a hold change cannot interleave. |
| DEC-6D-3 | **The hold is its own table, `jobs.JobModerationHold`** (job, reason, placed at/by, lifted at/by). At most one active (unlifted) hold per job (partial unique index). Placing or lifting a hold changes neither the job's `status` nor its `revision`, and no employer write touches the table. | Keeps moderation out of the employer lifecycle: edits, expiry changes and closing cannot clear it; candidates' `job_revision` checks are unaffected. Lifted holds stay as history. |
| DEC-6D-4 | **`visible()` excludes any job with an active hold.** Every existing consumer inherits it: candidate list and detail (`404` for direct links), application preview and submission, `job_available` on the candidate's applications, and the employer's `visible` flag. | One rule, as in 5A; no parallel check to forget. |
| DEC-6D-5 | **A hold can be placed only on a `published` job** (expired included); a draft or closed job, or one already held, is `409 invalid_transition`. **A held job can be lifted in any state.** Lifting restores visibility only through `visible()`: an expired, closed, unverified or suspended job stays hidden, and the response says whether it is visible. | Moderation acts on what candidates can see; lifting never bypasses another rule. |
| DEC-6D-6 | **Ordering with submission:** placing a hold takes `FOR UPDATE` on the job row, which conflicts with the `FOR SHARE` lock that submission takes before re-running `visible()` (DEC-5B-3). A hold that commits first makes the submission fail (`404`, as for any job that is no longer visible); a submission that locks first commits and its application stands. Lifting takes the same lock. | Reuses the existing lock, exactly as job close and verification revocation do. |
| DEC-6D-7 | **Existing applications are untouched.** Candidates keep listing and reading them (`job_available: false` while held) and can withdraw active ones. Employer applicant review is **not** paused by a hold. | As instructed; pausing review is a separate decision. |
| DEC-6D-8 | **Employers see that a job is on hold** (`moderation_hold: {held: true, held_at}`) and `visible: false`, but **not the reason** and not who placed it. Candidates see nothing about moderation. | Employers otherwise cannot tell why a job vanished; reasons and appeals belong to a later, approved communication flow. |
| DEC-6D-9 | **Reason:** required, 1–1000 characters after trimming; stored on the hold and in the audit event. Shown only on the admin screen. | Required reason; kept out of candidate and employer responses. |
| DEC-6D-10 | **Admin list:** published jobs and any job with an active hold, newest publication first, at most 200 rows with `truncated`; filters `q` (title or organization name, substring) and `hold` (`any`, `held`, `not_held`). Each row shows status, expiry, organization verification and status, candidate visibility, and the active hold. Detail adds the description and the hold history. | Enough to find and act on a posting; no new search infrastructure. |
| DEC-6D-11 | **Audit:** `job.moderation_hold_placed` and `job.moderation_hold_lifted` with the admin as actor, the job's organization, `job_id`, `hold_id`, `reason` (the hold's reason, on both events) and, on lift, `visible` (visibility right after the lift). Time is the event's `created_at`. | Who, when, and why; no candidate data. |

## Data model and migrations

| Migration | Change |
|---|---|
| `identity.0007` | Adds `moderate_jobs` to the permission choices and check constraint. Grants nobody. |
| `jobs.0002` | Creates `jobs_jobmoderationhold`: `id` UUID, `job` FK (`PROTECT`), `reason` (≤ 1000), `placed_at`, `placed_by` FK, `lifted_at`, `lifted_by` FK; check `lifted_at` and `lifted_by` both set or both null; unique `job` where `lifted_at IS NULL`. Empty; no job changes. |

## Screens

| Route | Change |
|---|---|
| `/admin/jobs` (navigation item *Jobs* becomes available) | Search and filter, list with visibility and hold state, detail with history, *Place hold* (reason required, confirmation) and *Lift hold* (confirmation). Admins without the grant see a notice and no data. |
| `/employer/jobs`, `/employer/jobs/<id>` | A notice that the job is on hold by platform moderation and hidden from candidates. |
| Candidate screens | Unchanged: held jobs are not found, like any job that is no longer visible. |

### Migration notes

- Both migrations are additive and reversible. `identity.0007` only changes the allowed values of `PlatformPermissionGrant.permission` (choices and the check constraint); `jobs.0002` creates the empty `jobs_jobmoderationhold` table with its indexes and constraints. No data migration; no existing row changes; nobody is granted `moderate_jobs` (tested, M4).
- Deploy order: run migrations before the new code serves traffic, as usual. Old code ignores the new table, so a rollback of the code alone is safe; reversing `jobs.0002` drops every hold (and its history), and reversing `identity.0007` fails while any `moderate_jobs` grant exists (revoke first).
- `Job.objects.visible()` gains a `NOT EXISTS` subquery on the new table, served by the partial unique index on `job_id WHERE lifted_at IS NULL`.

## Implementation status

Implemented as recorded above; no decision changed during implementation. The migration number is `jobs.0002` (the design record said "0003, confirmed at implementation").

| Area | Files |
|---|---|
| Model and visibility | `backend/apps/jobs/models.py` (`JobModerationHold`, `visible()`), `migrations/0002_job_moderation_hold.py`; `backend/apps/identity/models.py`, `migrations/0007_…` |
| Service | `backend/apps/jobs/moderation.py` (`place_hold`, `lift_hold`, `other_blockers`) |
| API | `backend/apps/jobs/moderation_views.py`, `urls.py`; employer `moderation_hold` field in `serializers.py` / `views.py` |
| Tests | `backend/apps/jobs/tests/test_moderation.py` (24 tests) |
| Admin screen | `frontend/src/modules/admin/job-moderation.tsx`, `src/app/admin/jobs/page.tsx`, navigation item *Jobs* available |
| Employer notice | `frontend/src/modules/employer/job-list.tsx`, `job-editor.tsx`, `jobs-api.ts` |
| Browser test | `frontend/e2e-fullstack/job-moderation.spec.ts` |

## Limitations

- **No notifications or appeals.** Employers see *On hold by platform moderation* on their job screens but are not told, and cannot see the reason or contest it. Candidates are not told why a job disappeared (they see the existing *This job is not available*).
- **Applicant review continues** on a held job (DEC-6D-7); existing applications are not paused or withdrawn.
- **Only published jobs** can be held; drafts, organizations and other content are not moderated here. A hold on a job the employer later closes stays until lifted, with no effect beyond history.
- **Search** is a case-insensitive substring on title and organization name, at most 200 rows (newest publication first); no pagination, bulk actions or saved filters.
- **Holds never expire** and there is no review queue or reminder; last write wins between moderators (a second hold or lift is refused `409`).
- **Reasons** are free text kept in the hold row and the audit log, visible to every `moderate_jobs` holder; no retention rule beyond the audit log's.
