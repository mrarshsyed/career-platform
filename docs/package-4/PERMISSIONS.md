# Permissions

| Caller | `GET /me/career/analysis` | `GET /me/career/agent` | `POST /me/career/agent/questions` |
|---|---|---|---|
| Anonymous | `401` | `401` | `401` (CSRF also required) |
| Signed-in candidate (active, verified) | Own analysis | Own availability | Own profile only |
| Unverified or suspended candidate | Refused as in Package 3 (`can_access_career`) | same | same |
| Employer member (any role) | `403 not_candidate` | `403` | `403` |
| Platform admin | `403 not_candidate` | `403` | `403` |

- **Ownership:** every route is under `/me/`, and the profile is read through `request.user` only. There is no ID to change, so one candidate cannot address another's data.
- **Agent context:** built only from the caller's profile. A test checks that a second candidate's facts never appear in the provider request or the answer.
- **Citations:** the model can only cite references supplied in the same request. Labels are rendered from the caller's own database rows, never from model output.
- **Employers and admins:** no access to analysis or the agent in this package. Admin-facing AI controls are Package 6.
- **Writes:** none, apart from the gateway ledger and budget counters for agent calls.
- **Frontend:** `/career`, `/career/grow` and `/career/agent` keep the existing server-side `requireArea("career")` gate before anything renders.
