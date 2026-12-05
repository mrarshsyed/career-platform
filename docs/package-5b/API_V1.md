# API v1 additions (Package 5B)

All candidate routes require `IsCareerCandidate` (anonymous `401`; employer-only and admin accounts `403 not_candidate`), the Package 2A error envelope, CSRF on writes.

## Comparisons on `/jobs` (additive to 5A)

`GET /jobs` items and `GET /jobs/<id>` gain `comparison`:

```json
{
  "rules": "comparison-v1",
  "aspects": [
    {"aspect": "workplace_type", "status": "matches_preference",
     "job_value": "hybrid",
     "facts": [{"field": "work_arrangements", "label": "Preferred work arrangements", "value": ["hybrid", "remote"]}],
     "text": "You prefer hybrid work, and this job is hybrid."}
  ],
  "missing_information": [{"field": "salary_min", "text": "Add your salary expectation to compare pay.", "href": "/career/profile"}]
}
```

and `application`: `{id, status}` of the caller's application to that job, or `null`. All other 5A fields and rules are unchanged.

## Applications

| Method and path | Body | Result |
|---|---|---|
| `GET /jobs/<id>/application-preview` | — | `{job: JobPublic, job_revision, profile_revision, shared: Snapshot, missing: [field], existing_application: {id, status} \| null}`; `404` if the job is not visible |
| `POST /jobs/<id>/applications` | `{profile_revision, job_revision, confirm: true, cover_note?}` (both revisions as returned by the preview) | `201 Application`. Errors: `404 not_found` (job not visible at the moment checked, after all locks are held), `409 already_applied` (with `application_id`), `409 job_changed` (the employer edited the job since the preview; nothing stored), `409 stale_revision` (profile changed since the preview), `400 invalid_request` (`confirm` not true, cover note too long), `400 profile_incomplete` (no full name) |
| `GET /me/applications` | — | `{applications: [ApplicationSummary]}` newest first, at most 200 |
| `GET /me/applications/<id>` | — | `Application`; another candidate's ID is `404` |
| `POST /me/applications/<id>/withdraw` | — | `Application`; `409 invalid_transition` if already withdrawn |

`Application`: `id, status, submitted_at, withdrawn_at, profile_revision, job: {id, title, organization: {name}, location, employment_type, workplace_type} (from job_snapshot), job_available (bool: visible now), shared: Snapshot`.
`ApplicationSummary`: the same without `shared`.

`Snapshot` (`application-snapshot-v1`): `{version: 1, contact: {full_name, email, phone, city, country}, headline, summary, experience: [...], education: [...], skills: [{name, proficiency}], languages: [{name, proficiency}], certifications: [...], cover_note}`.

Rate limit `application_write`: 30 per hour per user (submit and withdraw).
