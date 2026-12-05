# Package 5A evidence (local)

Synthetic accounts and organizations only (`example.test`). Local PostgreSQL 16, Redis, Django development server and a Celery worker (file email backend); no live SES, S3 or AI provider was used, and none is touched by this package. The full regression is the PR's required CI jobs; see the PR for links.

| File | What | Result |
|---|---|---|
| `backend-tests.log` | `apps.jobs` (31) and `apps.administration` (14, of which 8 verification), plus the `apps.tenancy`, `apps.audit` and `apps.identity` regression affected by the organization model change | **150 of 150 passed** |
| `backend-lint.log` | Ruff lint and format, `makemigrations --check` | Clean; migrations committed (`tenancy.0002`, `jobs.0001`) |
| `frontend-checks.log` | `tsc --noEmit`, ESLint (zero warnings), Prettier, the whole Vitest suite | Clean; **351 of 351 passed** (31 files; 15 new in 3 files) |
| `fullstack-local.log` | Staging build against the local backend: new `jobs.spec.ts` plus `privileged.spec.ts` and `staging-build.spec.ts` | **12 of 12 passed**. `jobs.spec.ts` also passed on its own in an earlier run |

`pnpm verify:studio-excluded` on the same staging build: OK (no studio or previews; `/career`, `/employer`, `/admin` present).

## What the browser test proves

`jobs.spec.ts`, one flow with four browser contexts:

1. A platform admin and an organization owner are provisioned by the operator commands, set passwords from their invitations and enroll MFA.
2. The organization is **unverified**: the owner sees the notice, creates a draft through the UI, completes and saves it; *Publish* is disabled and the API refuses with `403 organization_unverified`.
3. The admin verifies the organization on `/admin/organizations` (confirmation dialog).
4. The owner publishes (confirmation dialog); the page states the job is visible.
5. A newly registered candidate sees the job in `/career/opportunities`, opens it, and neither the page nor the API response contains the internal reference.
6. The owner closes the job. The candidate's reloaded direct link shows *This job is not available*, the list no longer contains it, and the API returns `404`.

axe-core (WCAG 2.2 AA and best practice) passed on `/employer/jobs`, the draft editor, `/admin/organizations`, `/career/opportunities` and the job detail.

## Backend acceptance mapping

| Test IDs (docs/package-5a/ACCEPTANCE_TESTS.md) | Tests |
|---|---|
| V1–V4 | `apps/administration/tests/test_verification.py` (plus a database constraint test) |
| J1–J2 | `VerificationRuleTests` |
| J3 | `PublishRequirementTests` |
| J4–J5 | `RoleTests` (recruiter, hiring manager, missing MFA on all six routes, anonymous, candidate, admin, CSRF) |
| J6 | `TenantIsolationTests` (read, edit, publish, close across tenants; removed membership) |
| J7–J8 | `TransitionTests` |
| R1–R5 | `VisibilityTests` (boundary at `expires_at − 1 s`, `expires_at`, `+1 s` with time patched; drafts, closed, expired, revoked and suspended hidden; exact public key set; read permissions; expiry extension), plus pagination |

Negative control: changing the visibility filter from `expires_at > now` to `>=` makes R1 fail (run during development, then reverted).

## CI fix after the first PR run

The required *Staging stack* job failed on `535714b`: `rollback-drill.sh` injected a throwaway migration `tenancy/0002_rollback_drill` that depended on `0001_initial`, so the new real `tenancy/0002_organization_verification` produced two leaf nodes (`CommandError: Conflicting migrations detected`). The drill migration is now `9999_rollback_drill` and depends on the latest tenancy migration read from image A, so it stays the single leaf as migrations are added. Only the drill script and its runbook line changed; the drill's checks are unchanged. Verified by the PR's *Staging stack* job (not run locally).

## Second CI run: IMP-087

On `23dc5d1` every job passed except *Full-stack browser tests*: `privileged.spec.ts` (Package 2A test, unchanged) failed with the owner left on `/sign-in`, which is the pre-existing defect IMP-087 (the owner and recruiter invitations in one mail file; the test took the recruiter's link). `jobs.spec.ts` and every other full-stack test passed in that run. Fixed in `frontend/e2e-fullstack/support.ts` by splitting mail files into messages and matching the exact `To:` header.
