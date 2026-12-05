# Package 6A evidence (local)

Synthetic accounts and organizations only (`example.test`). Local PostgreSQL 16, Redis, the Django development server and a Celery worker (file email backend); no live SES, S3 or AI provider was used. The full regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | Ruff lint and format, `makemigrations --check`, the whole backend suite, then the 30 new Package 6A tests by name (`test_verification_permission`, `test_review_pause`, including 5 concurrency tests on real transactions and the migration test) | Clean; **519 run, all passed** (4 skipped: ClamAV not running locally); **30 of 30** new tests passed |
| `frontend-checks.log` | Prettier, ESLint (zero warnings), `tsc --noEmit`, the whole Vitest suite | Clean; **385 of 385 passed** (34 files) |
| `fullstack-local.log` | Staging build against the local backend: `jobs.spec.ts` (admin without the grant sees no controls; operator grants; verify), `pipeline.spec.ts` (revocation pauses the owner's open session and every applicant route; candidate withdraws during the pause; reverification restores access), `applications.spec.ts`, `privileged.spec.ts` | **5 of 5 passed** |

Mutation check (not logged as a file): with the organization share lock removed from `pipeline.change_status` and `pipeline.add_note` (`lock_organization=False`), `test_c1_revocation_first_status_change_waits_then_refused`, `test_c1_revocation_first_note_waits_then_refused` and `test_c2_status_change_first_revocation_waits_and_change_stands` failed; with the lock restored, all pass.

Found and fixed during the local browser run: the paused applicant screen had no level-1 heading (axe `page-has-heading-one`); it now has a page header. `applications.spec.ts` (5B) verified an organization with an admin that lacked the new grant; it now grants it with the operator command. One intermediate local run hit the login rate limit (`429`) from repeated runs against the same backend; the cache was cleared and the final run above is clean.

The local browser run used the sandbox's preinstalled Chromium through the existing `PLAYWRIGHT_CHROMIUM_EXECUTABLE` setting. CI uses its own pinned browser.

## Review fixes (PR #16)

| File | What | Result |
|---|---|---|
| `review-fixes-backend-tests.log` | Ruff, `makemigrations --check`, the whole backend suite, the 11 concurrency tests by name (2 new for finding 1, 5 new for finding 2, 4 existing write-path tests), then the two mutation runs: without the user-row lock and grant recheck, and without the share lock on reads | Clean; **526 run, all passed** (6 skipped: Redis and ClamAV not running locally); **11 of 11** concurrency tests passed; mutations: **2 of 2** and **4 of 5** fail as expected (the candidate test is expected to pass either way) |

Frontend unchanged by the review fixes.
