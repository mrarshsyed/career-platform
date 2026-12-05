# Public journeys: what this pass implements

Status: **implemented on this branch, not merged, not deployed.**

Both switches stay closed in staging and production:
- `PUBLIC_REGISTRATION_ENABLED` (D-062);
- the new `PUBLIC_JOBS_ENABLED`.

Opening either needs owner approval.

## Anonymous job browsing

| Rule | Implementation |
|---|---|
| Visitors browse visible jobs | `GET /api/v1/jobs` and `GET /api/v1/jobs/<id>` accept anonymous requests while `PUBLIC_JOBS_ENABLED` is on. Pages: `/jobs` and `/jobs/<id>`. |
| Same visibility rule everywhere | The one `Job.objects.visible()` query (Package 5A, 6D). It excludes drafts, closed and expired jobs, moderation holds, and unverified or inactive organizations, for lists and direct links alike. A hidden job is `404`, the same as an unknown ID. Tested (PJ1). |
| Public fields only | Visitors get the public body, with no `comparison` and no `application`. The private fields of Package 5A (internal reference, organization ID or slug, revision, verification data) are absent. Tested (PJ2). |
| Switch | `PUBLIC_JOBS_ENABLED`: empty means on in development and test, off in staging and production; `true`/`false` explicit; any other value is a startup error. Off: visitors get `401` (Package 5A behaviour) and the pages `404`. `GET /api/v1/jobs/public-status` gives the frontend the same value (PJ3). |
| Other accounts | Signed-in employer and admin accounts keep `403 not_candidate` (PJ4). A signed-in candidate opening `/jobs/…` is redirected to `/career/opportunities/…`. |
| Abuse limit | `jobs_read_anon` 300 per hour per client IP (candidates keep `jobs_read` 600 per hour per account) (PJ5). Client IP comes from `TRUSTED_PROXY_COUNT`; see IMP-083 for the proxy header issue to settle before opening. |
| Indexing | `noindex` until SEO and public launch are approved. |

## Preserving the job through sign-in, registration and verification

- **Sign in to apply** links to `/sign-in?next=/career/opportunities/<id>/apply`. `next` goes through the existing same-origin check, `safeNextPath`.
- **Create an account** links to `/register?job=<id>`. The form sends `job` (a UUID) with the registration.
- The backend keeps the job only if it is visible at that moment. It stores `return-job:<uuid>` in the verification email's outbox context. The response is the same `202` either way, so registration reveals nothing about jobs (PJ6).
- At send time the email renderer rebuilds `next=/career/opportunities/<uuid>` from the stored UUID. A link can never carry a destination supplied by the client.
- `/verify-email` passes a valid `next` to *Sign in and continue to the job*. Sign-in then lands on the candidate job page, with the comparison and the apply step.
- From the sign-in page, *Create an account* keeps the job when `next` points to one.
- Applying still needs a verified candidate account; the existing application rules are unchanged.

**Limitation.** A verification email re-sent from `/verify-email` does not carry the job, because the resend form has no job context. The candidate then lands on Career Home and can return to the job from Opportunities.

## Acceptance tests

| ID | Test | Where |
|---|---|---|
| PJ1 | Visitor list and direct link show only visible jobs: draft, closed, expired, held, unverified and inactive organization all hidden | `backend/apps/jobs/tests/test_public_browsing.py` |
| PJ2 | Visitor bodies have public keys only; candidates still get comparison and application | same |
| PJ3 | Status endpoint; with the switch off, visitors `401` and candidates unaffected | same; `apps/core/tests/test_env.py` parsing |
| PJ4 | Employer and admin `403`; visitor preview and submit `401` | same |
| PJ5 | Anonymous reads throttled per client | same |
| PJ6 | Verification link carries `next` only for a visible job; hidden or unknown job ignored with the same response; invalid value `400` | same |
| PJ-E2E | Visitor: `/jobs` → job → *Create an account* → verify → sign in → back on the job with comparison and *Review and apply*; draft not reachable; `/jobs/<id>` redirects a signed-in candidate | `frontend/e2e-fullstack/public-journey.spec.ts` |
| PJ-UI | Visitor list and detail: no comparison, correct links; every application status labelled | `frontend/src/modules/candidate/opportunities.test.tsx` |

The existing rule `test_r4_read_permissions` now checks the `401` for visitors with the switch off. The rule itself is unchanged.

## Not implemented here (see LAUNCH_CHECKLIST.md)

- Employer self-signup.
- Organization verification requests by employers.
- Draft jobs while unverified: already possible, since publishing is blocked until verification (Package 5A).
- A public *Jobs* link in the site header.
- Job search and filters.
