# Package 6D evidence

Local runs on the milestone branch (PostgreSQL 16, Node, Chromium), 2026-12-05. Synthetic data only. Required CI on the final head is linked from the PR.

| Log | Contents |
|---|---|
| `backend-tests.log` | `ruff check`, `ruff format --check`, `makemigrations --check`, full backend suite (605 tests, OK, 4 skipped; review fix 1 head) |
| `frontend-checks.log` | `typecheck`, `lint`, `format:check`, `vitest` (413 tests; review fix 1 head) |
| `fullstack-local.log` | Full-stack browser tests: the new `job-moderation.spec.ts` plus the existing jobs and applications flows that share the visibility rule |
| `review-fix-1.log` | Stale-lift regression test failing with the `hold_id` check disabled (`200`, hold B lifted) and passing with the fix |
