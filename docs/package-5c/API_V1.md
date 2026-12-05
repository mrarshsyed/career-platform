# API v1 additions (Package 5C)

Employer routes use the 5A permission stack: `IsAuthenticated`, `IsEmployer` (active membership, MFA), `HasActiveOrganization`, then owner or admin role. The Package 2A error envelope; CSRF on writes.

## Employer applicant routes

| Method and path | Body | Result |
|---|---|---|
| `GET /organization/jobs/<job_id>/applications` | — | `{job: {id, title, status, effective_status}, applications: [EmployerApplicationSummary]}` newest first, at most 200 |
| `GET /organization/jobs/<job_id>/applications/<id>` | — | `EmployerApplication` |
| `POST /organization/jobs/<job_id>/applications/<id>/status` | `{status, revision}` | `EmployerApplication`. Errors: `409 invalid_transition` (not allowed from the current status, including any change after rejection or withdrawal), `409 stale_revision` (the application changed since `revision`), `400 invalid_request` |
| `POST /organization/jobs/<job_id>/applications/<id>/notes` | `{body}` (1–2,000 characters after trimming) | `201 EmployerApplication` |

`404 not_found` for a job outside the active organization, and for an application that does not belong to that job. `403 permission_denied` for recruiters and hiring managers; `403 mfa_required` without MFA; `403 organization_unverified` while the organization is not verified (Package 6A, `docs/package-6a/API_V1.md`).

`EmployerApplicationSummary`: `id, status, revision, submitted_at, withdrawn_at, status_changed_at, candidate: {full_name, headline}` (from the snapshot).

`EmployerApplication`: the summary plus `shared: Snapshot` (exactly the stored 5B snapshot), `allowed_transitions: [status]` (empty when terminal), `notes: [{id, body, author: {id, full_name}, created_at}]`: the newest 200 notes, ordered oldest to newest within that set (a note just added is always included), and `older_notes_omitted` (the number of older notes not returned; `0` when all are shown). Neither field appears in any candidate response.

Rate limit `application_review`: 300 per hour per user (status changes and notes).

## Employer job routes (additive)

`permissions` in `GET /organization/jobs` gains `view_applicants` (true for owners and admins; since Package 6A only while the organization is verified, with `applicant_review_paused` reporting the pause). `GET /organization/jobs/<id>` is unchanged.

## Candidate routes (additive to 5B)

- `status` on `Application` and `ApplicationSummary` may now be `submitted`, `in_review`, `shortlisted`, `rejected` or `withdrawn`, and both gain `status_changed_at`.
- `POST /me/applications/<id>/withdraw` works from any active status; `409 invalid_transition` once withdrawn or rejected.
- No candidate response contains notes, `revision`, or who changed the status.
