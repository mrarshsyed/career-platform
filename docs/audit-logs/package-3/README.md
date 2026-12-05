# Package 3 evidence: Candidate Onboarding, CV, and Digital Twin

Branch `milestone/package-3-candidate-onboarding`, based on `main` at `322bafe` (Package 2B merged). Every file here contains real command output from the implementation environment, captured on 2026-12-05. CI results on the final commit are linked from the pull request. Data is synthetic only: `example.test` accounts and generated CVs for fictional people.

| File | Command | Result |
|---|---|---|
| `backend-ruff.log` | `ruff check .` and `ruff format --check .` | Clean |
| `backend-migrations.log` | `makemigrations --check --dry-run` and `showmigrations` | No missing migrations. New: `candidates 0001–0002`, `documents 0001–0002`, `files 0002` |
| `backend-tests.log` | Full backend suite with `REQUIRE_TEST_SERVICES=1`: PostgreSQL 16, Redis, real ClamAV 1.4, moto S3 | **327 tests, OK** (310 before the review fixes) |
| `mutation-checks.log` | First round: eight guards removed one at a time (files restored from git after each) | **Every mutation failed at least one test** |
| `review-fix-mutations.log` | After the review fixes: the eight guards again plus nine new ones (M9–M17), removed one at a time, files restored from a backup after each | **All 17 failed at least one test** |
| `frontend-mutations.log` | Two frontend guards for finding 1 (FM1, FM2) | **Both failed a test** |
| `frontend-checks.log` | `pnpm format:check`, `lint`, `typecheck` and `test` | Clean; **313 unit tests passed** (309 before the review fixes) |
| `fullstack-local.log` | Full-stack Playwright suite against a staging build, the real backend, a Celery worker with beat, real ClamAV, moto S3 and the AI test provider | **17 of 17 passed** in one run after the review fixes. Before them: 17 of 17 on the second full run, after one failure in the existing Package 2A employer test on the first; see below |

## Acceptance evidence (docs/package-3/ACCEPTANCE_TESTS.md)

| Requirement | Evidence |
|---|---|
| Manual onboarding from a verified account, saved and resumed | F1 (browser): saves two steps, leaves, signs in from a second browser context, resumes at the same step with its data, completes. Backend O1–O9 |
| CV-assisted path, saved and resumed | F2 (browser): upload, scan and extraction states, review, confirmation, completion. U1–U11. Onboarding state is on the server (O-tests) |
| Review and confirm extracted data, edit the Digital Twin, generate a CV from confirmed facts | F2: one value edited and one item rejected before confirming, then a Digital Twin edit and two versions. U12, T1–T3 |
| Unauthorized reads and writes are denied | X1, the ownership tests in `test_pipeline.py`, and T9: employer and admin `403 not_candidate`; other candidates `404`; Package 2B file endpoint `404` for uploaded and generated files; anonymous `401` |
| Unclean files never reach extraction | U5, plus the real-clamd U17 (infected DOCX blocked). Mutation M1: removing the claim's clean check fails `test_a_quarantined_file_is_never_claimed`; M4: removing the digest check fails |
| Failed extraction leaves manual onboarding usable | U-tests for refusals and failures; F3 (browser) refuses a non-CV file and switches to manual entry; unit test for the switch from a blocked upload |
| Retried or duplicated jobs cannot overwrite confirmed data or duplicate accepted results | U13–U16 and T5. Mutations M2, M3, M5, M6 and M8 each fail tests |
| The original CV and earlier generated versions stay intact | T4 and T6 re-read the S3 objects and compare bytes and SHA-256; M7 (mutable versions) fails T8 |

## Review fixes for PR #10 (IMP-079–IMP-081)

The logs above were re-captured after the three review findings were fixed, on the same date. Data is still synthetic only.

| Finding | Fix | Regression evidence |
|---|---|---|
| 1. Reviewed profile revision | The draft and the preview carry `profile_revision`. Confirm and generate must send it, and it is checked under the profile row lock. A mismatch returns `409 stale_revision` with the newer profile and a refreshed draft, or the newer preview. Nothing is applied or generated. The review screen keeps the candidate's choices | Backend `ReviewedRevisionTests` (3) and `ReviewedPreviewTests` (3). Frontend: choices kept across the refresh (`cv-steps`), newer preview shown (`cv-versions`), merge rules (`cv-review`). Mutations M9, M10, FM1 and FM2 each fail tests |
| 2. Concurrent uploads and orphaned objects | The profile row lock serializes the candidate's duplicate check, limit count and writes. The object is deleted when the transaction fails, and an hourly orphan sweep removes any that remain | `ConcurrentUploadTests`: 6 concurrent copies give `202` once and `200` five times, one document, one job and one object; 6 distinct files with a limit of 3 give 3 created and 3 `409 limit_reached`. `test_storage_cleanup.py` (8 tests). Mutations M11–M16 each fail tests |
| 3. Parser environment | The parser gets only `PARSER_ENV`, runs in an empty temporary directory and inherits no descriptors | `test_worker_credentials_never_reach_the_parser`: eight synthetic secrets in the worker environment, none visible to the parser. Mutation M17 fails it. Filesystem and network isolation is a deployment gate (IMP-081) |

`review-fix-mutations.log` and `frontend-mutations.log` hold the mutation runs for the fixes; `mutation-checks.log` is kept from the first round. In the re-run, the M2 pattern matched both the confirm and the reject decision checks; it still failed three tests.

## Notes

- **A bug found by the browser tests and fixed:** choosing "Enter details manually" after a blocked upload sent `completed_step: "upload"` with the new manual path. The server correctly refused it, because `upload` is not a manual-path step, so the switch failed. The wizard now switches path without marking a step done. The unit test's fake server now validates steps like the backend, and a regression test covers the switch. That test fails against the old code (checked).
- **First full-stack run:** the existing employer test (`privileged.spec.ts`) saw a `400` on the owner's sign-in straight after a successful password set. It passed when run alone and in the second full run. Package 3 does not change that flow. Recorded as IMP-078.
- **Real ClamAV and EICAR in a PDF:** ClamAV parses PDFs and did not report the EICAR string drawn as page text in a generated PDF. The real-service test therefore uses a DOCX with an `eicar.com` archive member. The other tests use the fake clamd from Package 2B.
- **Simulated:** CV extraction output comes from the deterministic synthetic test provider (`AI_PROVIDER=test`), and the UI labels it as synthetic. S3 is moto. No live Kimi, S3 or SES calls were made (IMP-068, IMP-077).
- **Local environment:** the full-stack run used the same variables as the CI `backend.env`. Local rate-limit counters were cleared between reruns, because repeated local runs exceed the `register_ip` limit (10 per hour). A single CI run registers 5 accounts.
