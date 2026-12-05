# Package 6D acceptance tests

Backend: `backend/apps/jobs/tests/test_moderation.py`. Synthetic data only. The existing 5A, 5B, 5C and 6A job and application tests run unchanged.

| # | Test |
|---|---|
| M1 | Unauthenticated `401`; candidate, employer owner, admin without the grant and holders of `verify_employers`, `manage_catalogue` or `manage_ai` only: `403` on every route; no hold created; writes by admins without the grant audited (`job.moderation_denied`, `reason: permission`, `job_id`, organization), reads not |
| M2 | Missing MFA: `403 mfa_required` on every route; nothing changes |
| M3 | Revoked grant takes effect in an open session (every route `403`); re-granting restores access; losing the platform-admin role makes the grant inert |
| M4 | Grant is explicit: a fresh admin is refused until `grant_platform_permission … moderate_jobs` (audited); migrations `identity.0007` and `jobs.0002` grant nothing and create no hold |
| M5 | Grant removal racing a hold, real transactions in both orders: removal first ⇒ hold waits, is refused and audited, no hold; hold first ⇒ removal waits, hold stands |
| H1 | Hold (reason trimmed) hides the job from the candidate list, detail (`404`), application preview (`404`) and submission (`404`, no application); job `status` and `revision` unchanged |
| H2 | Lift restores visibility when every rule holds; history keeps lifted holds; a new hold can be placed later |
| H3 | Validation: missing, blank, whitespace-only and 1001-character reasons, unknown fields, lift without or with a malformed `hold_id` `400`; 1000 characters accepted; lift without hold, hold on held, draft or closed job `409`; missing job `404`; an expired published job can be held |
| H5 | **Stale lift (review fix 1):** moderator reviews hold A; another moderator lifts A and places hold B; the stale lift for A is `409 hold_changed`; B stays active, no extra lift event, the job stays hidden (list and `404`); the detail shows B, which then lifts with its own id. Fails before the fix (B lifted, `200`) |
| H4 | Database: one active hold per job, reason required, `lifted_by` only with `lifted_at` |
| E1 | **Employer edits** (title and closing date) leave the hold in place; the employer sees `moderation_hold.held` and `visible: false`, never the reason or the moderator; list rows too |
| E2 | Closing a held job keeps the hold; it stays listed for moderators; lifting leaves it hidden (`job_closed`, audit `visible: false`) |
| L1 | **Lift after expiry:** stays hidden (`job_expired`), candidate list and direct link refuse; audit `visible: false` |
| L2 | **Lift after verification revocation:** stays hidden (`organization_unverified`) |
| L3 | Lift with a suspended organization: stays hidden (`organization_inactive`) |
| X1 | Existing application: candidate lists and reads it (`job_available: false`, no moderation text) and withdraws it; employer applicant review still works |
| D1 | List: published and held jobs only (drafts left out), organization and visibility fields, `hold` filter, `q` on title and organization, invalid filter and long query `400`; detail with empty history |
| D2 | List truncates at the row limit with `truncated: true` |
| A1 | Audit: placed and lifted events with actor, organization, `job_id`, `hold_id`, `reason`, and `visible` on lift |
| A2 | Reason never appears in candidate list or detail responses |
| A3 | Audit write failure leaves no hold (`500`, job still visible) |
| C1 | **Hold commits first:** a submission started while the hold transaction holds the job row waits, then is refused `404`; no application, no audit |
| C2 | **Submission commits first:** a hold started while the submission holds the job row waits; the application stands (`submitted`) and the hold then applies |

Frontend component tests (`src/modules/admin/job-moderation.test.tsx`): no-permission notice and no data; list with visibility and search with filters (query string); hold needs a reason and confirmation and sends the trimmed reason; lift confirmation explains a job that will stay hidden and sends the reviewed `hold_id`; a stale lift (`409 hold_changed`) shows the message, reloads the detail with the current hold, and a new confirmation sends the new id; server error shown; notice after the grant is removed mid-session; visibility sentence. Employer tests (`src/modules/employer/jobs.test.tsx`): held badge on the list and the hold notice on the editor. Navigation test updated (*Jobs* available).

Full-stack browser flow (`e2e-fullstack/job-moderation.spec.ts`): a verified organization publishes a job, visible to a candidate (created verified on the backend and signed in through the UI, so the suite stays within the shared registration throttle); the moderator finds it, places a hold (reason and confirmation), axe checks; the job is gone from the candidate's list and its direct link shows *This job is not available* (API `404` without the reason); the employer sees *On hold by platform moderation* without the reason; the moderator lifts the hold; the candidate sees and opens the job again.
