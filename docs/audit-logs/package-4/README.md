# Package 4 evidence (local)

Synthetic accounts and profiles only (`example.test`). Live Kimi, S3 and SES were not used: the AI test provider, a local S3 (moto) and the file email backend stood in. The final regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | `apps.careers` (analysis, agent, permissions) plus the `apps.ai`, `apps.candidates` and `apps.documents` regression, against PostgreSQL with local S3 | **181 of 181 passed** (50 career tests) |
| `backend-lint.log` | Ruff lint and format, `makemigrations --check` | Clean; no migrations |
| `frontend-checks.log` | `tsc --noEmit`, ESLint (zero warnings), Prettier, the whole Vitest suite | Clean; **332 of 332 passed** (28 files) |
| `fullstack-local.log` | Three runs of the full-stack Playwright suite (staging build, Django, Celery worker with beat, ClamAV, moto S3, AI test provider) | New `career.spec.ts` **passed in all three runs**. Other results below |

## Full-stack runs in detail

| Run | Result | Failures |
|---|---|---|
| 1 | 17 of 18 | Package 3 F3: *Too many attempts* at registration. The local `register_ip` limit (10 per hour) was used up by the targeted runs earlier in the hour. F3 passed alone after the cache was cleared |
| 2 | 16 of 18 | `privileged.spec.ts` employer owner (IMP-087) and Package 3 F2 profile read (IMP-088) |
| 3 | 16 of 18 | Same two tests; F2 failed at a different step (a 5 s wait for DOCX generation) |

An extra run of just those two tests: F2 passed and the employer owner test failed. The cause was traced in the backend log and the mail directory. The owner's and recruiter's invitations were in one mail file, `linkFromMail` took the last link (the recruiter's), and the owner's password stayed unset. This is a harness defect that predates Package 4 (IMP-087). Neither test touches Package 4 code.

Package 4 changed one existing full-stack test: Package 3 F4 now scopes its Career Home assertions to the getting-started panel. The new analysis below it also mentions career stage and links to onboarding, which made the old locator ambiguous; the assertions themselves are unchanged. `verifiedCandidate` and `expectAccessible` moved from `onboarding.spec.ts` to `support.ts` for reuse.

## Defect found by the browser test

Path fit reasons cited the same experience twice when two skills were evidenced by it. The UI listed it twice and React received duplicate keys. Fixed at the source (`Snapshot.cite` now cites each reference once, in order) and guarded in the UI; regression test `test_a8_evidence_refs_are_unique` fails without the fix and passes with it.
