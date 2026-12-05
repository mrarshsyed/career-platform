# API contracts (`/api/v1`)

Package 2A and 3 conventions apply: JSON, the error envelope `{"error": {"code", "message", "fields"?, "request_id"}}`, cookie sessions, CSRF on every unsafe method, unknown body fields rejected (`400 invalid_request`).

**Access:** a signed-in candidate who can enter the candidate area (`IsCareerCandidate`, as in Package 3):
- `401 not_authenticated` without a session;
- `403 not_candidate` for employer, admin or any other non-candidate account.

**Ownership:** every route is under `/me/`; the owner comes from the session. No route takes a candidate or profile ID.

## Career analysis

`GET /me/career/analysis` → `200`

```json
{
  "version": "career-analysis-v1",
  "profile_revision": 7,
  "computed_at": "2026-12-05T10:00:00Z",
  "catalogue": {"id": "fixture-roles-v1", "fixture": true, "available": true,
                "notice": "Test fixture data: synthetic roles and requirements written for testing, not market data."},
  "level": {"status": "estimated", "level": "mid_level", "label": "Mid-level",
            "basis": ["About 4 years 2 months of experience across 3 roles."],
            "evidence": ["experience:…"], "missing": []},
  "strengths": {"status": "available", "items": [{"kind": "skill_in_practice", "text": "…", "evidence": ["skill:…", "experience:…"]}]},
  "missing_information": [{"key": "skill_levels", "text": "…", "link": {"label": "Add skill levels", "href": "/career/profile#profile-skills"}}],
  "paths": {"status": "available", "reason": null, "unmatched_targets": [],
            "items": [{"role": {"id": "data-analyst", "title": "Data Analyst", "family": "data", "level": "mid_level"},
                       "fit": [{"text": "You named this as a target.", "evidence": ["profile:target_role"]}],
                       "requirements": [{"id": "sql", "kind": "skill", "name": "SQL", "importance": "core",
                                         "status": "met", "detail": "…", "evidence": ["skill:…"],
                                         "basis": "Synthetic requirement written for testing (fixture-roles-v1)…"}]}]},
  "action_plan": [{"id": "list-skill-python", "priority": 1, "title": "List Python as a skill",
                   "reason": "…", "evidence": ["experience:…"],
                   "link": {"label": "Edit skills", "href": "/career/profile#profile-skills"}}],
  "facts": {"experience:…": {"kind": "experience", "label": "Data Analyst at Example Ltd", "source": "cv_confirmed"}}
}
```

Statuses are `estimated` / `available` or `insufficient_information`; `paths.status` can also be `unavailable` (below). Rules: [ANALYSIS.md](ANALYSIS.md). A candidate with an empty profile gets `200` with every part `insufficient_information` and one action.

Requirement `status` is one of `met`, `mentioned_not_listed`, `level_unconfirmed`, `unconfirmed`, `below_level`, `insufficient_experience`, `expired`, `not_matched`, `not_mentioned` ([ANALYSIS.md](ANALYSIS.md), *Requirement status*). `met` is used only when saved evidence shows the requirement.

### Production: no fixture catalogue (review finding 1)

`CAREER_FIXTURE_CATALOGUE_ALLOWED` is `False` when `DJANGO_ENV=production` and cannot be set by environment variable. Production never loads `fixture-roles-v1`, and the response says so explicitly:

```json
{
  "catalogue": {"id": null, "fixture": false, "available": false,
                "notice": "Career path recommendations are not available yet: no approved role catalogue is configured. …"},
  "paths": {"status": "unavailable", "reason": "no_approved_catalogue",
            "unmatched_targets": [], "items": [], "missing": []}
}
```

The level estimate, strengths, missing information and profile-only actions (`complete-setup`, `missing-*`) are unchanged. Path-derived actions (`list-*`, `confirm-*`, `build-*`, `add-*`) are not produced, and the Agent context carries no path titles. Development, CI and staging keep the labelled fixture paths.

**Not rate limited** (a read with no AI call, like `GET /me/profile`).

## Career Agent

| Method and path | Purpose | Success |
|---|---|---|
| `GET /me/career/agent` | Availability for the UI: `{available, reason, simulated, limits: {question_max_chars, per_hour}}`. `reason` is `null`, `ai_disabled` or `ai_budget_exceeded` (no budget left this month). Makes no provider call and writes no ledger row | `200` |
| `POST /me/career/agent/questions` | Body `{"question": "…"}`, 1–500 characters after trimming. One gateway call | `200` (below) |

`200` body of `POST`:

```json
{
  "answer": "…",
  "evidence_status": "supported | partial | insufficient",
  "supporting_facts": [{"ref": "skill:…", "kind": "skill", "label": "SQL", "source": "manual"}],
  "limitations": "…",
  "simulated": true,
  "profile_revision": 7,
  "request_id": "…"
}
```

**Errors:**
- `400 invalid_request`: empty, over-long or extra fields;
- `429 throttled`: more than 20 questions per hour per account (`career_agent` scope, DEC-4-4);
- `503 agent_unavailable` with `fields.reason`:
  - `ai_disabled`: configuration off or the emergency switch;
  - `ai_budget_exceeded`: candidate or platform budget exhausted;
  - `ai_unavailable`: provider timeout or error;
  - `ai_invalid_output`: the model's output failed validation, including citations of facts that were not supplied.

No answer text is ever invented on failure. The ledger row id is in `request_id` for support.

## Staleness after a profile edit

- **Snapshot (review finding 3):** each analysis and each agent question reads one consistent snapshot of the profile and its entries under the profile row lock that every profile write also takes, so no edit can land between the revision and the entries. The lock is released before any provider call. The `profile_revision` returned is the snapshot's, never a value read earlier in the request.
- **Analysis** is computed on every request from the current saved profile and is never stored, so it cannot be stale on the server. Each response carries `profile_revision` and `computed_at`. Career Home and Grow fetch it when they open; the profile screens are separate pages, so returning from an edit fetches a fresh analysis.
- **Agent answers** are not stored (DEC-4-3). Each answer carries the `profile_revision` of the snapshot it was built from, and its cited-fact labels come from that same snapshot (what the provider saw), even if the fact was edited while the provider was answering. The UI keeps the newest revision it has observed from any response, so an answer that arrives late never resets it to an older value and is marked stale. The Agent page re-reads the profile revision when the window regains focus; answers from an older revision stay visible but are marked *Your profile changed after this answer; ask again for an up-to-date answer.*
- Analysis versions (`career-analysis-v1`) and the catalogue version (`fixture-roles-v1`) are in every response, so a rule change is visible.
