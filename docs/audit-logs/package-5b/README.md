# Package 5B evidence (local)

Synthetic accounts and organizations only (`example.test`). Local PostgreSQL 16, Redis, the Django development server and a Celery worker (file email backend); no live SES, S3 or AI provider was used. The full regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | `apps.applications` (24: comparison and applications, including 4 concurrency tests on real transactions) plus the `apps.jobs`, `apps.candidates`, `apps.audit` and `apps.administration` regression | **105 of 105 passed** |
| `backend-lint.log` | Ruff lint and format, `makemigrations --check` | Clean; migrations committed (`applications.0001`, `applications.0002`) |
| `frontend-checks.log` | `tsc --noEmit`, ESLint (zero warnings), Prettier, the whole Vitest suite | Clean; **364 of 364 passed** (33 files) |
| `fullstack-local.log` | Staging build against the local backend: new `applications.spec.ts` plus `jobs.spec.ts`, `privileged.spec.ts` and `staging-build.spec.ts` | **13 of 13 passed** |

The whole backend suite also passed locally before the frontend work: 460 tests, 6 skipped (existing skips; no new skip was added).

## Review fixes (PR #14)

| File | What | Result |
|---|---|---|
| `review-fixes-backend-tests.log` | The same five apps after the three review fixes, plus Ruff and `makemigrations --check` | **110 of 110 passed**; clean |
| `review-fixes-frontend-checks.log` | Types, ESLint, Prettier, the whole Vitest suite | Clean; **366 of 366 passed** |

See `docs/package-5b/REVIEW_FIXES.md` for the findings, the fixes and the local full-stack note.

## Lock-order check

With the `FOR SHARE` lock removed from `services.submit` (a temporary local edit, not committed), both A7 waiting tests failed: the close and the revocation no longer waited for the in-flight submission. With the lock restored, all four concurrency tests pass.

## What the browser test proves

`applications.spec.ts`, one flow:

1. A platform admin verifies a newly provisioned organization; its owner creates and publishes a job through the 5A API.
2. A newly registered candidate saves preferences (hybrid work, a salary expectation above the job's range) and one skill.
3. `/career/opportunities` shows the job with *Fits your preference* and *Below your expectation*; the detail shows the facts used, *Not stated by the employer* for requirements, the missing desired roles with a profile link, and no percentage, probability or likelihood text.
4. The review page lists the candidate's email, headline and skill and does not show the salary expectation; *Submit application* stays disabled until the confirmation is ticked. The candidate adds a cover note and submits.
5. After a profile edit, the application still shows the original headline.
6. The job detail says the candidate has applied and offers no apply link; a second API submission gets `409 already_applied`; the employer owner gets `403` on the candidate's application.
7. The list shows the application as submitted; the candidate withdraws after the confirmation dialog, and the status becomes withdrawn.

axe-core (WCAG 2.2 AA and best practice) passed on the compared list and detail, the review page, the application and the applications list.
