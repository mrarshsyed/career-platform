# API v1 changes (Package 6A)

## Admin

`GET /admin/organizations` (any platform admin with MFA, unchanged access) gains:

```json
{ "organizations": [ ... ], "permissions": { "verify_organizations": true } }
```

`verify_organizations` is true only for an active platform admin with MFA and a `verify_employers` grant.

`POST /admin/organizations/<id>/verification` `{action: "verify" | "revoke"}`: now also requires the grant. Without it: `403 permission_denied` (audited as `organization.verification_denied`), including when the grant is removed while the request waits for the admin's account lock (review fix 1). Other errors unchanged (`403 mfa_required`, `404`, `409 invalid_transition`, `400 invalid_request`).

## Employer jobs

`permissions` in `GET /organization/jobs`:

- `view_applicants`: owner or admin **and** organization verified.
- `applicant_review_paused` (new): owner or admin **and** organization not verified.

## Employer applicant routes (5C)

`GET /organization/jobs/<job_id>/applications`, `GET …/applications/<id>`, `POST …/applications/<id>/status`, `POST …/applications/<id>/notes`: when the active organization is not verified, `403 organization_unverified` ("Applicant review is paused until the platform team verifies your organization again."). Nothing is written or audited and no applicant data is returned. The check and the whole response are produced under one organization share lock, so a revocation that commits first is always seen (review fix 2). Out-of-scope jobs stay `404`; recruiters and hiring managers stay `403 permission_denied`.

## Candidate routes

Unchanged: `/me/applications`, `/me/applications/<id>` and `POST /me/applications/<id>/withdraw` work whatever the organization's verification state.
