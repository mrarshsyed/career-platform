# Acceptance tests (Package 5C)

Permissions: see the table in [README.md](README.md).

## Backend

| ID | Test |
|---|---|
| P1 | Owner and admin list and read a job's applications; the detail holds exactly the stored snapshot |
| P2 | Cross-organization: another organization's job and its applications are `404` for list, read, status and note |
| P3 | Cross-job: an application read, changed or noted under a different job of the same organization is `404` |
| P4 | Missing MFA → `403 mfa_required` on every route; inactive membership or no active organization refused |
| P5 | Recruiter and hiring manager → `403` on every applicant route; candidate, platform admin `403`; anonymous `401` |
| T1 | Allowed transitions: submitted → in_review → shortlisted; rejection from each active stage; each audited with actor, `application_id`, `from_status`, `to_status` |
| T2 | Refused transitions: skipping, backward, same status, any change after rejection or withdrawal → `409 invalid_transition`, nothing written or audited |
| T3 | Stale revision → `409 stale_revision`, nothing written |
| T4 | Candidate withdrawal from each active stage, including on a closed job; employer change after withdrawal → `409`; withdrawal after rejection → `409` |
| T5 | The database trigger rejects reviving a withdrawn or rejected application, skipping a stage, and still rejects snapshot changes |
| C1 | Concurrency (real transactions): withdrawal holding the row lock, employer change waits and gets `409`; the row stays withdrawn |
| C2 | Concurrency: employer change holding the row lock, withdrawal waits then withdraws from the new status |
| N1 | Notes appear in the employer detail; absent from every candidate response (`/me/applications`, detail, withdraw, `/jobs`, preview) and from every audit row's metadata |
| N2 | Candidate responses do not reveal who changed the status or the application revision |
| N3 | Review fix 1: with 200 notes, a 201st added through the API is returned last, the response holds 200 notes in time order, `older_notes_omitted` is 1, and the candidate's response has neither field |
| M1 | Migration: rows created under 0002 (submitted and withdrawn) survive 0003 with status, `withdrawn_at`, a backfilled `status_changed_at` and `revision` 1 |

## Frontend and browser

- Vitest: applicant list and detail rendering (snapshot, allowed actions only, rejection confirmation, notes form); `stale_revision` and `invalid_transition` reload the application; candidate status labels and withdrawal from *In review*.
- Full-stack Playwright (`pipeline.spec.ts`): candidate applies → owner opens the applicants list, reads the snapshot, adds a note, moves the application to *In review* → candidate sees *In review*, no note text, and withdraws → the owner sees *Withdrawn* and no status actions.
