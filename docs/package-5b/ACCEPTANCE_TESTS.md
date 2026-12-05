# Permissions and acceptance tests (Package 5B)

| Action | Candidate (own) | Other candidate | Employer member | Platform admin | Anonymous |
|---|---|---|---|---|---|
| Comparison on `/jobs` | ✓ (own profile only) | — | `403` | `403` | `401` |
| Preview, submit | ✓ visible jobs only | — | `403` | `403` | `401` |
| List, read, withdraw applications | ✓ | `404` | `403` | `403` | `401` |

Employers cannot read applications in 5B (pipeline is 5C).

## Backend

| ID | Test |
|---|---|
| C1 | Each aspect and status of `comparison-v1` from synthetic profiles, with facts; `requirements` always `not_stated` |
| C2 | Missing profile fields produce `no_…_saved` and a `missing_information` entry; no score, rank or percentage key anywhere |
| C3 | Comparison uses only the caller's profile; no AI gateway call |
| A1 | Preview shows exactly the snapshot later stored (plus cover note); excluded fields absent |
| A2 | Submit to a visible job → `201`; audit `application.submitted` without profile values |
| A3 | Expired (boundary instant), closed, draft, revoked-organization and suspended-organization jobs → `404`, nothing stored |
| A4 | Second submit → `409 already_applied`; concurrent submits (real transactions, threads) → exactly one row |
| A5 | Profile edited after submit: stored snapshot unchanged; direct `UPDATE` of the snapshot is rejected by the database |
| A6 | Stale `profile_revision` → `409 stale_revision`; `confirm` missing → `400` |
| A7 | Ordering: a close or revocation waiting behind a submission's locks completes after it, and the application stands; a submission after a committed close gets `404` |
| W1 | Withdraw own → `withdrawn`, `withdrawn_at`, audit `application.withdrawn`; withdraw again → `409`; no re-apply → `409 already_applied` |
| W2 | Withdrawal works after the job closed |
| I1 | Candidate isolation: another candidate's application read and withdraw → `404`; lists never mix |
| I2 | Employer, admin, anonymous refused on every route |
| R1 | Review fix 1: the employer edits the job after the candidate opens the review → `409 job_changed`, nothing stored or audited; the refreshed preview has the new job revision and submitting it succeeds; `job_revision` is required |
| R2 | Review fix 2: a submission waiting for the profile lock while the closing date passes → `404`, nothing stored or audited; `submitted_at` is the instant checked after the locks |
| R3 | Review fix 3: a remote job's location text gives the employer's listed location and says eligibility is unspecified; no claim that no move is needed |

## Frontend and browser

- Vitest: comparison rendering (facts, missing information, no score), review step lists every shared section and requires confirmation, applications list and withdrawal confirmation.
- Vitest (review fix 1): `job_changed` reloads the review, keeps the cover note, clears the confirmation, and the next submission sends the new job revision. Review fix 3: the remote label and text.
- Full-stack Playwright (`applications.spec.ts`): verified employer publishes a job; candidate sees the comparison, reviews and applies, sees the application; edits the profile and the application still shows the submitted data; withdraws.
