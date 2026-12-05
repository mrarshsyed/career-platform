# Package 6D evidence

Local runs on the milestone branch (PostgreSQL 16, Node, Chromium), 2026-12-05. Synthetic data only. Required CI on the final head is linked from the PR.

| Log | Contents |
|---|---|
| `backend-tests.log` | `ruff check`, `ruff format --check`, `makemigrations --check`, full backend suite (605 tests, OK, 4 skipped; review fix 1 head) |
| `frontend-checks.log` | `typecheck`, `lint`, `format:check`, `vitest` (413 tests; review fix 1 head) |
| `fullstack-local.log` | Full-stack browser tests: every spec except onboarding (needs S3 and ClamAV), from a fresh throttle cache, 20 passed |
| `review-fix-1.log` | Stale-lift regression test failing with the `hold_id` check disabled (`200`, hold B lifted) and passing with the fix |
