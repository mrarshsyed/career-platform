# Package 6D API: job moderation

All routes under `/api/v1`. Every `/admin/jobs*` route needs an authenticated, active platform admin with MFA verified in the session and the `moderate_jobs` grant, re-read on every request (DEC-6D-2). Writes send the CSRF header like every other unsafe request.

| Refusal | Status | `error.code` |
|---|---|---|
| Not signed in | 401 | `not_authenticated` |
| Not a platform admin (candidate, employer member) | 403 | `permission_denied` |
| Platform admin without MFA in this session | 403 | `mfa_required` |
| Platform admin without `moderate_jobs` (including holders of `verify_employers`, `manage_catalogue` or `manage_ai` only) | 403 | `permission_denied` (writes audited as `job.moderation_denied`) |
| Grant removed while a write waited for the admin's row lock | 403 | `permission_denied` (audited; nothing changed) |
| Invalid body or query | 400 | `invalid_request`, `error.fields` names the field |
| Job does not exist | 404 | `not_found` |
| Hold on a draft, closed or already-held job; lift with no active hold | 409 | `invalid_transition` |
| Lift naming a hold that is no longer the job's active hold (review fix 1) | 409 | `hold_changed` |

Unknown body fields are refused (`400`).

## Job row

Used by the list and as the base of the detail.

```json
{
  "id": "…",
  "title": "Synthetic Data Analyst",
  "status": "published",                 // draft | published | closed (employer lifecycle)
  "effective_status": "published",       // plus "expired"
  "published_at": "2026-12-01T10:00:00+00:00",
  "expires_at": "2027-01-01T00:00:00+00:00",
  "organization": {"id": "…", "name": "Acme", "status": "active", "verification_status": "verified"},
  "candidate_visible": false,            // Job.objects.visible() right now
  "other_visibility_blockers": [],       // rules other than the hold that hide the job:
                                         // job_draft | job_closed | job_expired |
                                         // organization_unverified | organization_inactive
  "hold": {                              // the active hold, or null
    "id": "…",
    "reason": "Misleading salary claim",
    "placed_at": "2026-12-05T10:00:00+00:00",
    "placed_by": {"id": "…", "full_name": "…"},
    "lifted_at": null,
    "lifted_by": null
  }
}
```

## `GET /admin/jobs[?q=…&hold=any|held|not_held]`

Published jobs plus any job with an active hold (it may have been closed since), newest publication first, at most 200: `{"jobs": [row, …], "truncated": false}`. `q` (≤ 150 characters) matches the title or the organization name (case-insensitive substring). `hold` defaults to `any`.

## `GET /admin/jobs/<id>`

The row plus `description`, `employment_type`, `workplace_type`, `location_city`, `location_country` and `history` (every hold, active or lifted, newest first, in the `hold` shape). Any job, in any state.

## `POST /admin/jobs/<id>/hold`

Body `{"reason": "…"}`: required, 1–1000 characters after trimming. Only a `published` job (expired included) without an active hold. Takes `FOR UPDATE` on the job row, so it waits for, or blocks, an application submission on the same job (DEC-6D-6). Returns the detail. Audited `job.moderation_hold_placed`.

## `POST /admin/jobs/<id>/lift`

Body `{"hold_id": "…"}`: required, the `hold.id` the moderator reviewed in the confirmation dialog (review fix 1). Needs an active hold; any job state. Under the job row lock (`FOR UPDATE`) the server lifts that hold only:

- no active hold: `409 invalid_transition`;
- the active hold is a different one (the reviewed hold was lifted and another placed since): `409 hold_changed`; nothing is lifted and no `job.moderation_hold_lifted` event is written. The client reloads the detail so the moderator reviews the current hold and confirms again.

On success returns the detail: `candidate_visible` says whether the job is visible again, and `other_visibility_blockers` why not. Audited `job.moderation_hold_lifted`.

## Changed responses

| Route | Change |
|---|---|
| `GET /jobs`, `GET /jobs/<id>`, `GET /jobs/<id>/application-preview`, `POST /jobs/<id>/applications` | A held job is treated like any job that is not visible: left out of the list, `404 not_found` on the others. No moderation field is added. |
| `GET /me/applications`, `GET /me/applications/<id>` | `job_available: false` while the job is held. Withdrawal unchanged. |
| `GET /organization/jobs`, `GET /organization/jobs/<id>` and the write responses | New `moderation_hold`: `{"held": true, "held_at": "…"}` or `null`; `visible: false` while held. No reason and no moderator. |

## Audit events

| Event | Outcome | Actor | Organization | Metadata |
|---|---|---|---|---|
| `job.moderation_hold_placed` | success | moderator | job's | `job_id`, `hold_id`, `reason` |
| `job.moderation_hold_lifted` | success | moderator | job's | `job_id`, `hold_id`, `reason` (the hold's), `visible` |
| `job.moderation_denied` | denied | admin without grant | job's, if found | `reason: "permission"`, `job_id` if found |

Time is the event's `created_at`.
