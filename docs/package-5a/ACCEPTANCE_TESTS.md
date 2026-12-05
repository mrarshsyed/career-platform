# Acceptance tests (Package 5A)

Written before implementation. Synthetic organizations and accounts (`example.test`) only.

## Backend (`apps.jobs.tests`, `apps.administration.tests`)

| ID | Test |
|---|---|
| V1 | Platform admin with MFA verifies an organization: `verified_at`, `verified_by` stored; audit `organization.verified` |
| V2 | Revoke clears them and hides that organization's published jobs at once; audit `organization.verification_revoked` |
| V3 | Verifying twice → `409`; unknown ID → `404` |
| V4 | Admin without MFA `403 mfa_required`; employer owner, candidate `403`; anonymous `401` |
| J1 | Owner of an **unverified** organization creates and edits a draft, publish → `403 organization_unverified`; job stays draft; audit `job.publish_denied` |
| J2 | Owner of a **verified** organization publishes; job appears in `/jobs` and `/jobs/<id>`; audit `job.published` |
| J3 | Publishing fields missing → `400 publish_requirements` listing them; expiry in the past or > 90 days rejected |
| J4 | Recruiter creates and edits drafts; publish, close and edit-published → `403`. Hiring manager reads only; every write `403` |
| J5 | Missing MFA on every employer route → `403 mfa_required` |
| J6 | Cross-tenant: member of B gets `404` on A's job for read, edit, publish and close; A's list never contains B's jobs |
| J7 | Stale `revision` → `409 stale_revision`; closed job → any write `409 invalid_transition`; publishing a published job `409` |
| J8 | Close: job leaves `/jobs`; `/jobs/<id>` → `404`; audit `job.closed` |
| R1 | Expiry boundary: visible one second before `expires_at`; at `expires_at` and after, absent from list and detail `404` (time patched, no scheduler) |
| R2 | Drafts, closed, expired, unverified-organization and suspended-organization jobs never appear in list or detail |
| R3 | `JobPublic` keys are exactly the documented set; `internal_reference`, user references, `revision`, `status` and organization IDs absent |
| R4 | `/jobs` permissions: anonymous `401`, employer-only account and admin `403` |
| R5 | Extending `expires_at` on an expired published job (owner) makes it visible again; audited as `job.updated` |

## Frontend

- Vitest: employer jobs list and editor (publish disabled with the unverified banner; role-based buttons), admin verification list, candidate opportunities list and not-available detail.
- Full-stack Playwright (`jobs.spec.ts`): admin verifies a synthetic organization; owner drafts a job, publishes it; candidate sees it in `/career/opportunities` and opens it; owner closes it; candidate's direct detail link shows the not-available state. Accessibility check on each new page.
