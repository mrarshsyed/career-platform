# Acceptance tests (Package 6A)

## Backend

| ID | Test |
|---|---|
| A1 | Admin with MFA and the grant verifies and revokes; audit has actor, organization, `from_status`, `to_status`; list reports `verify_organizations: true` |
| A2 | Admin with MFA, no grant → `403 permission_denied`, nothing changes, `organization.verification_denied` audited; list readable with `verify_organizations: false` |
| A3 | Admin with the grant but no MFA in the session → `403 mfa_required`; owner, candidate `403`; anonymous `401` |
| A4 | Grant without `platform_admin` role is inert; inactive account refused; removing the grant takes effect in an existing session |
| A5 | `grant_platform_permission` refuses non-admins and unknown accounts; grant and revoke are idempotent and audited; `provision_platform_admin` grants nothing |
| R1 | After revocation, every employer applicant route (list, detail, status, note) → `403 organization_unverified` for an owner and an admin, in a session opened before revocation; nothing written or audited |
| R2 | During the pause: recruiter still `403 permission_denied`; another organization's job still `404`; job visibility as in 5A; the employer job list and job detail still work and report `applicant_review_paused` |
| R3 | Reverification restores owner and admin access; a member deactivated or demoted to recruiter during the pause stays refused |
| R4 | A closed or expired job of a verified organization stays reviewable |
| R5 | Candidate during the pause reads list and detail and withdraws an active application (including `in_review`); a rejected one stays `409` |
| C1 | Concurrency (real transactions): revocation holding the organization lock; an employer status change waits, then gets `403 organization_unverified`; status unchanged |
| C2 | Concurrency: an employer status change holding the organization share lock; revocation waits, then commits; the change stands |
| C3 | Review fix 1, both orders (real transactions): grant removal holding the admin's user-row lock, a verification waits, then `403 permission_denied`, organization unchanged, `organization.verification_denied` audited; verification holding the lock, the removal waits, the change stands, the grant is then gone and the next attempt is refused |
| C4 | Review fix 2, both orders (real transactions): revocation holding the organization lock, a list or detail read waits, then `403 organization_unverified` with no applicant name, email, ID or note text; a list or detail read holding the share lock while building its response (detail including notes), the revocation waits, the read returns `200` with the data, and the next read is `403`; a candidate read is neither blocked nor refused during a revocation |
| P1 | Audit privacy: verification, denial and grant events hold no snapshot, profile or note text |
| M1 | Migration creates no grant |

## Frontend and browser

- Vitest: admin organizations without the permission shows no Verify/Revoke buttons and the notice; with it, the controls. Applicants list and detail show the paused state on `organization_unverified`.
- Full-stack Playwright: the existing 5A and 5C flows grant the permission with the operator command; an admin without the grant sees no controls; pipeline flow revokes, the owner sees the paused state, the candidate withdraws, reverification restores the list.
