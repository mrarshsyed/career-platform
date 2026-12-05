# Package 5C evidence (local)

Synthetic accounts and organizations only (`example.test`). Local PostgreSQL 16, Redis, the Django development server and a Celery worker (file email backend); no live SES, S3 or AI provider was used. The full regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | Ruff lint and format, `makemigrations --check`, then `apps.applications` (including 23 new 5C tests: access, transitions, notes, 4 concurrency tests on real transactions, the migration test) with the `apps.jobs`, `apps.audit`, `apps.tenancy`, `apps.candidates` and `apps.administration` regression | Clean; **164 of 164 passed** |
| `frontend-checks.log` | Prettier, ESLint (zero warnings), `tsc --noEmit`, the whole Vitest suite | Clean; **378 of 378 passed** (34 files) |
| `fullstack-local.log` | Staging build against the local backend: new `pipeline.spec.ts` plus `applications.spec.ts` and `jobs.spec.ts` | **3 of 3 passed** |

Mutation check (not logged as a file): with the `select_for_update` removed from `pipeline.change_status`, `test_c1_withdrawal_first_employer_change_cannot_revive` and `test_c_simultaneous_employer_updates_one_wins` failed; with it restored, all pass.

The local browser run used the sandbox's preinstalled Chromium through the existing `PLAYWRIGHT_CHROMIUM_EXECUTABLE` setting, because the pinned Playwright version's browser is not installed here. CI uses its own pinned browser.

## Review fixes (PR #15)

| File | What | Result |
|---|---|---|
| `review-fixes-backend-tests.log` | The new notes-limit test against the reviewed view (fails, showing the defect), then Ruff, `makemigrations --check` and `apps.applications`, `apps.jobs`, `apps.audit` with the fix | Pre-fix: **failed as expected**; with fix: clean, **91 of 91 passed** |
| `review-fixes-frontend-checks.log` | Prettier, ESLint, types, the whole Vitest suite | Clean; **379 of 379 passed** |

