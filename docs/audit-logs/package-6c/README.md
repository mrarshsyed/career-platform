# Package 6C evidence

Real command output from this branch, captured on 2026-12-05 in the development container. CI results for the final commit are linked from the pull request.

| File | Contents |
|---|---|
| `backend-tests.log` | ruff, migration check and the full Django test suite on local PostgreSQL 16 (Redis- and ClamAV-backed tests skip locally; CI runs them with `REQUIRE_TEST_SERVICES=1`) |
| `frontend-checks.log` | typecheck, lint, format check and the Vitest suite |
| `fullstack-local.log` | The new admin browser test (`ai-controls.spec.ts`) with the 6B catalogue and Package 4 career specs, against a real backend and the AI test provider |
| `review-fix-1.log` | Review fix 1 (switch and reservation ordering): the new ordering tests failing on the previous gateway and passing with the fix, the full backend suite (580 OK) and the full-stack specs with the fix |

No live AI provider, real candidate data or deployment was involved.
