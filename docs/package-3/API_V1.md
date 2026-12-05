# API contracts (`/api/v1`)

**Conventions:**
- Package 2A conventions apply: JSON, the error envelope `{"error": {"code", "message", "fields"?, "request_id"}}`, cookie sessions and CSRF on every unsafe method.
- Unknown body fields are rejected (`400 invalid_request`, listed in `fields`).

**Access:** every endpoint below requires a signed-in candidate who can enter the candidate area. Other callers get:
- `401 not_authenticated` without a session;
- `403 not_candidate` for an account that is not a candidate.

**Concealment:** objects belonging to another user are `404 not_found`, identical to an unknown ID.

**Ownership:** always comes from the session (`request.user`), never from the request.

## Profile (the Digital Twin)

| Method and path | Purpose | Success |
|---|---|---|
| `GET /me/profile` | The whole profile: scalar fields, every section with provenance, `revision` and `strength` | `200` |
| `PATCH /me/profile` | Update scalar fields. Body: `{"revision": n, ...fields}` | `200` with the full profile; `409 stale_revision` (with the current profile) when `revision` is not current |
| `POST /me/profile/{section}` | Add an entry. `section` is `experience`, `education`, `skills`, `languages` or `certifications` | `201 {entry, revision, strength}` |
| `PATCH /me/profile/{section}/{id}` | Edit an entry (own entries only); partial body, checked against the stored entry | `200 {entry, revision, strength}` |
| `DELETE /me/profile/{section}/{id}` | Remove an entry | `204` |
| `GET /me/profile/strength` | Profile strength only ([ONBOARDING.md](ONBOARDING.md)) | `200` |
| `GET /me/profile/options` | The fixed code lists the profile accepts: `{countries: [{code, name}], currencies: [{code, name}]}` (ISO 3166-1 alpha-2, ISO 4217), so the UI and the validation share one source | `200` |

**Validation errors** are `400 invalid_request` with per-field messages. Examples: an unknown country code, an end date before the start date, a duplicate skill (`fields.name: ["duplicate"]`), more than the allowed number of entries (`409 limit_reached`).

**Rate limit:** every unsafe profile and onboarding request counts towards `candidate_write` (600 per hour per account, generous enough for autosave); beyond it, `429 throttled`.

**Months** are `YYYY-MM` strings on the wire.

**Provenance:**
- New entries created through these endpoints are `source = manual`.
- Editing an entry keeps its source; the candidate confirmed it either way.

## Onboarding

| Method and path | Purpose | Success |
|---|---|---|
| `GET /me/onboarding` | `{state, path, current_step, completed_steps, steps, strength}` | `200` |
| `PUT /me/onboarding` | Save progress. Body: `{"path"?: "cv"\|"manual", "current_step": step, "completed_step"?: step}` | `200`; `400 invalid_step` for a step outside the path |
| `POST /me/onboarding/complete` | Finish onboarding | `200`; `409 profile_incomplete` with `fields.missing` |

## Uploaded CVs

| Method and path | Purpose | Success |
|---|---|---|
| `POST /me/documents/cv` | Multipart, field `file`; PDF or DOCX, at most 10 MiB | `202` with the document; `200` with the existing document if the same file was already uploaded |
| `GET /me/documents` | Uploaded CVs, newest first, each with `scan_state`, `extraction` (state, attempts, `retry_allowed`, `error_code`) and `draft` (id, state) | `200` |
| `GET /me/documents/{id}` | One document with the same detail | `200` |
| `POST /me/documents/{id}/download-url` | Short-lived URL for the original file (clean only) | `200 {url, expires_in}`; `409 file_unavailable` until clean |
| `POST /me/documents/{id}/extraction/retry` | Queue another extraction attempt | `202`; `409 retry_not_allowed` when not failed or unavailable, attempts are exhausted, or a draft already exists |

**Upload errors** (no S3 write, no row):
- `400 file_required`;
- `400 unsupported_type` (not PDF or DOCX, by declared type **and** file signature);
- `400 file_empty`;
- `413 file_too_large`;
- `429 throttled` (10 uploads per candidate per day);
- `409 limit_reached` (at most 20 uploaded CVs);
- `503 storage_unavailable`.

**Concurrent uploads (review finding 2):** each upload takes the candidate's profile row lock before the duplicate check and the limit count, so one candidate's uploads are serialized. Concurrent copies of the same file return one document (`202` once, `200` for the others) and create one extraction job. Concurrent distinct files never pass the 20-document limit. If the database write fails after the file was written to S3, the object is deleted at once. If that delete also fails, the hourly orphan sweep removes it ([CV_PIPELINE.md](CV_PIPELINE.md#storage-cleanup-and-orphan-reconciliation)).

**No broker call:** the upload request makes no broker call. The scan and the extraction are picked up by the worker sweeps.

## Extraction draft

| Method and path | Purpose | Success |
|---|---|---|
| `GET /me/documents/{id}/draft` | The draft: `{id, state, provider, synthetic, data, conflicts, profile_revision}`. `conflicts` lists scalar fields where the profile already holds a different confirmed value. `profile_revision` is the revision those conflicts were computed against | `200`; `404` if there is no draft yet |
| `POST /me/documents/{id}/draft/confirm` | Apply the candidate's reviewed selection (below) | `200 {profile, decision}`; `409 draft_already_decided`; `409 stale_revision` with `profile` and a refreshed `draft`; `409 confirmation_required` with `fields.conflicts` |
| `POST /me/documents/{id}/draft/reject` | Discard the draft; nothing changes in the profile | `200`; `409 draft_already_decided` |

**Confirm body:** only what the candidate accepted, after their edits:

```json
{
  "profile_revision": 7,
  "personal": {"full_name": "…", "headline": "…", "city": "…", "country": "AE", "summary": "…"},
  "replace": ["headline"],
  "experience": [{"item_id": "…", "title": "…", "company": "…", "start_month": "2021-03", "end_month": null, "is_current": true, "description": "…"}],
  "education": [{"item_id": "…", "institution": "…", "qualification": "…"}],
  "skills": [{"item_id": "…", "name": "…"}],
  "languages": [{"item_id": "…", "name": "…", "proficiency": "native"}],
  "certifications": [{"item_id": "…", "name": "…", "issuer": "…"}]
}
```

- **`profile_revision` is required** (review finding 1). It is the `profile_revision` of the draft the candidate reviewed. It is checked under the profile row lock. If another device changed the profile since then, the request fails with `409 stale_revision` and applies nothing. The draft stays `pending_review`, and the newer profile data is kept. The response body adds `profile` (the current profile) and `draft` (the draft with conflicts recomputed against it and its new `profile_revision`). The client keeps the candidate's choices, shows the refreshed comparison, and the candidate confirms again with the new revision. A missing or non-positive value is `400 invalid_request`. The ownership check comes first: another candidate's document is `404` whatever the body.
- Every accepted value passes the **same validation as manual entry**.
- `item_id` must belong to this draft, and each item can be applied once.
- **Personal fields:**
  - A field absent from `personal` is not applied.
  - A field whose profile value is empty is filled.
  - A field whose profile value is already set to something different is applied **only if named in `replace`**. Otherwise the request fails with `409 confirmation_required`, listing the conflicts, and nothing is applied.
- **Sections** are only ever **added**; existing confirmed entries are never modified or removed. A skill or language whose name already exists is skipped and reported in `decision.skipped`.
- The draft moves from `pending_review` to `confirmed` in the same transaction, under a row lock. A second confirmation, from a retry, another tab or another device, gets `409 draft_already_decided` and applies nothing.

## Generated CV versions

| Method and path | Purpose | Success |
|---|---|---|
| `GET /me/cv-versions/preview` | The confirmed facts that would be rendered: `{profile_revision, template_version, snapshot, ready, missing}`. `missing` lists `full_name` and/or `experience_education_or_skills` | `200` |
| `POST /me/cv-versions` | Body `{"format": "pdf"\|"docx", "profile_revision": n}`. `profile_revision` is the revision of the preview the candidate saw (required). Generates from the confirmed profile at that revision | `201` with the new version; `409 stale_revision` with `preview` (the current preview) when the profile changed since that preview, with nothing generated; `200` with the existing one if the same revision, format and template were already generated; `409 profile_insufficient` (needs a full name and at least one experience, education or skill entry; `fields.missing` as in the preview); `409 limit_reached` (100 versions per candidate, `CV_MAX_VERSIONS`); `409 unsupported_characters` (PDF only; `fields.field` names the snapshot path, for example `headline` or `experience.0`); `429 throttled` (30 per day) |
| `GET /me/cv-versions` | `{versions: [...]}`, newest first: `id, number, format, template_version, profile_revision, size, sha256, created_at` | `200` |
| `GET /me/cv-versions/{id}` | One version including its immutable `snapshot` (used for preview) | `200` |
| `POST /me/cv-versions/{id}/download-url` | Short-lived URL for the generated file | `200 {url, expires_in}` |

Only `POST /me/cv-versions` counts towards the `cv_version` throttle; reads are not throttled. `PUT`, `PATCH` and `DELETE` on a version return `405`. No endpoint updates or deletes a version in this package ([RETENTION_AND_DELETION.md](RETENTION_AND_DELETION.md)).

## Error codes added

| Code | Status | Meaning |
|---|---|---|
| `not_candidate` | 403 | The account is not a candidate |
| `stale_revision` | 409 | The profile changed since the client loaded it. Returned by `PATCH /me/profile` (with `profile`), draft confirm (with `profile` and `draft`) and CV generation (with `preview`) |
| `limit_reached` | 409 | Too many entries, uploads or versions |
| `invalid_step` | 400 | The onboarding step does not exist for the path |
| `profile_incomplete` | 409 | Required fields missing at completion |
| `file_required`, `unsupported_type`, `file_empty` | 400 | Upload validation |
| `file_too_large` | 413 | Upload larger than 10 MiB |
| `retry_not_allowed` | 409 | Extraction cannot be retried now |
| `draft_already_decided` | 409 | The draft was already confirmed or rejected |
| `confirmation_required` | 409 | Confirming would replace confirmed values not named in `replace` |
| `profile_insufficient` | 409 | Too few confirmed facts to generate a CV |
| `unsupported_characters` | 409 | The PDF font cannot draw a value; DOCX is offered |
| `file_unavailable`, `storage_unavailable` | 409, 503 | From Package 2B |
| `throttled` | 429 | Rate limit: `cv_upload` 10/day, `cv_version` 30/day, `candidate_write` 600/hour |

Extraction error codes on a document's `extraction.error_code` are listed in CV_PIPELINE.md; they are job states, not HTTP errors.
