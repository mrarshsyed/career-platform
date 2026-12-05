# Permissions

Default deny. Every rule is enforced on the server, on every request, from the session. Background jobs act only on the rows they were created for.

| Action | Candidate (own) | Another candidate | Employer member (any role, MFA or not) | Platform admin | Anonymous |
|---|---|---|---|---|---|
| Read or edit profile and sections | ✓ | 404 (sections) / own profile only | 403 `not_candidate` | 403 `not_candidate` | 401 |
| Read or save onboarding progress | ✓ | own only | 403 | 403 | 401 |
| Upload a CV | ✓ | n/a | 403 | 403 | 401 |
| List, read or download uploaded CVs | ✓ (download clean only) | 404 | 403; Package 2B file endpoint: 404 | 403; file endpoint: 404 | 401 |
| Read, confirm or reject a draft | ✓ | 404 | 403 | 403 | 401 |
| Retry extraction | ✓ | 404 | 403 | 403 | 401 |
| Generate, list, read or download CV versions | ✓ | 404 | 403; file endpoint: 404 | 403; file endpoint: 404 | 401 |

**Notes:**
- **Dual accounts:** a user who is both a candidate and an employer member reaches only their own candidate data through `/me/`, never another candidate's.
- **No foreign IDs:** `/me/` routes have no path or body parameter naming an owner. Foreign IDs resolve within the caller's own rows, so they appear as `404`.
- **Package 2B file endpoint:** `POST /files/{id}/download-url` already refuses anyone but the owner of a user-owned file. It is tested here for the two new purposes.
- **Operators:** operator commands (`files_scan_status`, `files_rescan`, `ai_budget`) remain the only privileged access. They show IDs and states, never content. Support access to candidate data is out of scope (Package 6, audited grants).
- **Audit:**
  - Uploads, extraction outcomes, draft decisions and CV generation are recorded in the Package 2A audit log.
  - The audit metadata holds IDs, purposes, states and counts only. It never holds names, CV text or profile values.
  - Profile edits are not audited individually: they are the candidate's own data, and the revision number and timestamps record change.
