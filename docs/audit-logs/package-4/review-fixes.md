# PR #12 review fixes: local evidence

Synthetic data only (`example.test`), the AI test provider only, and local S3 (moto), ClamAV and PostgreSQL. The required CI jobs on the final commit are the broad regression; see the PR. Fix record: `docs/package-4/REVIEW_FIXES.md`.

| File | What | Result |
|---|---|---|
| `review-fixes-prefix-failures.log` | The new regression tests run against the **pre-fix** production code and components (the fix stashed, the tests kept) | Backend: 17 of 21 fail (11 failures, 6 errors). The 4 that pass are controls that must pass either way: a level at or above the minimum, a role with no minimum, a matching degree, no education. Frontend: 5 of 23 fail, including the in-flight revision test |
| `backend-tests-review-fixes.log` | `apps.careers`, `apps.ai`, `apps.candidates`, `apps.documents` after the fixes | **202 of 202 passed**, none skipped (181 before plus 21 new) |
| `frontend-checks-review-fixes.log` | tsc, ESLint, Prettier, the whole Vitest suite | Clean; **336 of 336 passed** |
| `fullstack-review-fixes.log` | The Package 4 browser spec and Package 3 F4 (Career Home) against the real backend | **2 of 2 passed** |

Ruff lint and format were clean. No migrations and no new dependencies.

The rest of the full-stack suite was not rerun locally: these fixes touch only `apps.careers` and the career screens. The CI full-stack job runs the whole suite on the final commit.
