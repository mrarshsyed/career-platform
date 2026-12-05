# Package 6D evidence

Local runs on the milestone branch (PostgreSQL 16, Node, Chromium), 2026-12-05. Synthetic data only. Required CI on the final head is linked from the PR.

| Log | Contents |
|---|---|
| `backend-tests.log` | `ruff check`, `ruff format --check`, `makemigrations --check`, full backend suite (604 tests, OK, 4 skipped) |
| `frontend-checks.log` | `typecheck`, `lint`, `format:check`, `vitest` (412 tests) |
| `fullstack-local.log` | Full-stack browser tests: the new `job-moderation.spec.ts` plus the existing jobs and applications flows that share the visibility rule |
