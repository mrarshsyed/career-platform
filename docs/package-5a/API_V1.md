# API v1 additions (Package 5A)

All routes under `/api/v1`, JSON, session cookie, CSRF on writes, the Package 2A error envelope. Unknown body fields are rejected (`400 invalid_request`).

## Employer: `/organization/jobs`

Requires an active membership, MFA verified in this session and a selected active organization (`IsEmployer`, `HasActiveOrganization`). Rows are always filtered on the active organization; another organization's job ID returns `404`.

| Method and path | Body | Result |
|---|---|---|
| `GET /organization/jobs` | — | `{organization: {id, name, slug, verification_status, verified_at}, role, permissions: {create, edit_draft, edit_published, publish, close}, jobs: [JobEmployer]}` newest first, at most 200 (no pagination yet, IMP-090) |
| `POST /organization/jobs` | job fields (title required) | `201 JobEmployer` (draft) |
| `GET /organization/jobs/options` | — | `{countries: [{code, name}], currencies: [{code, name}]}` (the ISO lists used by the candidate profile; added during implementation for the job form) |
| `GET /organization/jobs/<id>` | — | `JobEmployer` |
| `PATCH /organization/jobs/<id>` | `revision` + any job fields | `JobEmployer` |
| `POST /organization/jobs/<id>/publish` | `{revision}` | `JobEmployer` |
| `POST /organization/jobs/<id>/close` | `{revision}` | `JobEmployer` |

Job fields: `title`, `description`, `employment_type`, `workplace_type`, `location_city`, `location_country`, `salary_min`, `salary_max`, `salary_currency`, `salary_period`, `internal_reference`, `expires_at` (ISO 8601 with offset). Blank strings and `null` clear optional fields.

`JobEmployer`: the fields above plus `id`, `status`, `effective_status`, `visible`, `revision`, `created_at`, `updated_at`, `published_at`, `closed_at`, `created_by`, `updated_by`, `published_by`, `closed_by` (each `{id, full_name}` or `null`), and `missing_for_publish` (field names still needed to publish; empty unless the job is a draft). Money values are decimal strings.

Errors: `403 permission_denied` (role), `403 mfa_required`, `403 no_active_organization`, `403 organization_unverified` (publish), `400 publish_requirements` (with `fields`), `409 stale_revision`, `409 invalid_transition`, `404 not_found`.

## Platform admin: `/admin/organizations`

Requires `platform_admin` and MFA verified in this session.

| Method and path | Body | Result |
|---|---|---|
| `GET /admin/organizations` | — | Existing list plus `verification_status`, `verified_at`, `verified_by` (`{id, full_name}` or `null`) |
| `POST /admin/organizations/<id>/verification` | `{action: "verify" \| "revoke"}` | The organization row; `409 invalid_transition` if already in that state; `404` for unknown IDs |

## Candidate: `/jobs`

Requires a signed-in candidate with career access (`IsCareerCandidate`): employer-only and admin accounts `403 not_candidate`, anonymous `401`. Rate limit `jobs_read`: 600 per hour per user.

| Method and path | Result |
|---|---|
| `GET /jobs?page=<n>` (ASCII digits, 1–1000, default 1; anything else `400 invalid_request` with `fields.page`) | `{jobs: [JobPublic], page, page_size: 20, has_next}` visible jobs, newest `published_at` first |
| `GET /jobs/<id>` | `JobPublic`, or `404 not_found` when the job does not exist **or is not visible** |

`JobPublic` contains only: `id`, `title`, `description`, `employment_type`, `workplace_type`, `location: {city, country}`, `salary: {min, max, currency, period} | null`, `organization: {name}`, `published_at`, `expires_at`. It never contains `status`, `revision`, `internal_reference`, user references, organization IDs, slugs or verification details.
