# Permissions (Package 5A)

Default deny. Every check is server-side and re-reads membership, organization and role on each request. MFA is required for every employer and admin route (D-063).

| Action | Owner | Admin | Recruiter | Hiring manager | Other organization | Platform admin | Candidate | Anonymous |
|---|---|---|---|---|---|---|---|---|
| List / read own organization's jobs | ✓ | ✓ | ✓ | ✓ | `404` per job | `403` | `403` | `401` |
| Create draft | ✓ | ✓ | ✓ | `403` | — | `403` | `403` | `401` |
| Edit draft | ✓ | ✓ | ✓ | `403` | `404` | `403` | `403` | `401` |
| Edit published | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Publish (verified organization only) | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Close | ✓ | ✓ | `403` | `403` | `404` | `403` | `403` | `401` |
| Verify / revoke organization | `403` | `403` | `403` | `403` | — | ✓ (MFA + `verify_employers` grant, Package 6A) | `403` | `401` |
| Read visible jobs (`/jobs`) | `403`\* | `403`\* | `403`\* | `403`\* | — | `403` | ✓ | `401` |

`403` on `/jobs` is `not_candidate`; elsewhere `permission_denied`, `mfa_required` or `organization_unverified`.

\* An employer member who is also a career candidate (separate flag on the same account) reads `/jobs` as a candidate.

- **Tenant isolation:** employer job queries start from `Job.objects.filter(organization=request.membership.organization)`; no route accepts an organization ID.
- **Ordering of checks:** authentication, MFA, active organization, object lookup in the organization (`404`), role (`403`), then state rules (`409`), verification (`403 organization_unverified`), requirements (`400`).
- **Package 6A:** a platform admin without the `verify_employers` grant gets `403 permission_denied` (audited as `organization.verification_denied`) and sees no verify or revoke controls; see `docs/package-6a/`.
- **Platform admins** have no access to employer job routes (no membership) and verification grants no tenant data access.
- **Candidates** see only `JobPublic` fields (API_V1.md).
- **Frontend:** the new pages sit behind the existing server-side `requireArea` gates; buttons follow the `permissions` block returned by the API, but the backend is the authority.
