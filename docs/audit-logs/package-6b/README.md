# Package 6B evidence (local)

Synthetic accounts and catalogue records only (`example.test`, names prefixed *Synthetic*). Local PostgreSQL 16, Redis, the Django development server and a Celery worker (file email backend); no live SES, S3 or AI provider was used. The full regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | Ruff lint and format, `makemigrations --check`, the whole backend suite, then the 27 Package 6B tests by name (including 3 concurrency tests on real transactions and the migration test) | Clean; **553 run, all passed** (4 skipped: services not running locally); **27 of 27** new tests passed |
| `frontend-checks.log` | Prettier, ESLint (zero warnings), `tsc --noEmit`, the whole Vitest suite, production build route list, Design System Studio exclusion | Clean; **391 of 391 passed** (35 files); `/admin/master-data` compiled; studio excluded |
| `fullstack-local.log` | Staging build against the local backend: `catalogue.spec.ts` (no-grant notice; operator grants; create skill and occupation; duplicate alias refused; link with basis; approve all three; axe; grant removal in the open session), plus `jobs.spec.ts` and `privileged.spec.ts` (admin area regressions) | **4 of 4 passed** |

Mutation check (not logged as a file): with `select_for_update()` removed from the grant recheck in `CatalogueView.write`, both `GrantRemovalConcurrencyTests` failed (the removal no longer waits for the write, and the write no longer waits for the removal); with the lock restored, both pass.

Found and fixed during local runs: the concurrent-duplicate test first used one admin for both requests, which the admin's row lock already serializes (the test now uses two admins, so the database index decides); the first browser run failed axe `heading-order` (card titles were `h3` under the page `h1`; now `h2`). A Redis dump file created by the local Redis was briefly staged in an unpushed commit and removed before pushing.

The local browser run used the sandbox's preinstalled Chromium through the existing `PLAYWRIGHT_CHROMIUM_EXECUTABLE` setting. CI uses its own pinned browser. No screenshots were captured for this package.

## Review fix 1 (PR #17): link picker

| File | What | Result |
|---|---|---|
| `review-fix-1.log` | Ruff, `makemigrations --check`, the catalogue tests (including the 4 new picker tests by name); frontend Prettier, ESLint, `tsc`, the whole Vitest suite; the full-stack `catalogue.spec.ts` | Clean; catalogue, careers and administration tests **127 passed** (4 new picker tests passed); Vitest **396 of 396**; full-stack **1 of 1** |
