# Onboarding and profile strength

## Who can onboard

Any account that can enter the candidate area: an active, verified candidate (`can_access_career`, Package 2A). In Package 2A a candidate can only sign in after verifying, so every signed-in candidate is verified.
- The profile and onboarding progress are created on first use, from any profile or onboarding endpoint.
- Accounts that are not candidates (employer members, platform administrators without a candidate account) get `403 not_candidate`.

**Getting started before completion (D-028):** Career Home (`/career`) shows a getting-started panel to every verified candidate, whatever the onboarding state:
- profile strength;
- the fields still needed;
- the CV status;
- a button to start or continue onboarding.

Onboarding never blocks the candidate area. The rest of Career Home stays a Package 4 placeholder.

## Steps

| Step | Path | Saves |
|---|---|---|
| `choose_path` | both | The path (`cv` or `manual`) |
| `upload` | cv | An uploaded CV ([CV_PIPELINE.md](CV_PIPELINE.md)) |
| `review_extraction` | cv | Confirmation or rejection of the extraction draft |
| `personal` | both | Name, headline, city, country, phone, career stage, summary |
| `experience` | both | Experience entries |
| `education` | both | Education entries |
| `skills` | both | Skills |
| `languages` | both | Languages and certifications |
| `preferences` | both | Job search status, roles, locations, arrangements, employment types, salary, notice, relocation |
| `direction` | both | Career direction and target role |
| `review` | both | Profile strength and the missing fields; completion |

- **Manual path:** `personal → experience → education → skills → languages → preferences → direction → review`.
- **CV path:** `upload → review_extraction → personal → … → review`. The section steps show the confirmed data, so the candidate checks and completes what extraction did not provide.

## State transitions

```
                    choose path (cv | manual)
  not_started ─────────────────────────────────► in_progress (current_step = first step of the path)
                                                   │   ▲
          save a section / move to a step ─────────┘   │ switch path at any time (keeps confirmed data;
                                                       │ e.g. CV rejected or extraction unavailable → manual)
                                                   │
           POST /me/onboarding/complete ───────────┤ every required field met? ── no ──► 409 profile_incomplete
                                                   ▼                                     (lists the missing fields)
                                               completed
```

- **Server-side autosave:** each section is saved through the profile API as the candidate goes, and every step change is saved to `OnboardingProgress`. Leaving and signing in from another device resumes at the same `current_step` with the saved data.
- **Concurrent devices:** scalar profile writes carry the `revision` they were based on. A stale revision gets `409 stale_revision` with the current profile, and the UI reloads instead of overwriting.
- **Once `completed`, the state stays `completed`** (BUSINESS_RULES: onboarding and profile completeness are separate). Later edits can lower profile strength without reopening onboarding.
- **Steps are navigational.** Moving to a step never deletes data, and an invalid step for the path gets `400 invalid_step`.

## Profile strength v1 (deterministic, provisional; DEC-3-4)

Profile strength is **completeness only**. It is not Career Strength, Job Match, Opportunity Readiness or any hiring probability (CANDIDATE_EXPERIENCE). The same profile always produces the same result. Version string: `profile-strength-v1`.

### Required items (block onboarding completion, except `cv`)

| Item | Graduate | Experienced | Career changer | Returner |
|---|:-:|:-:|:-:|:-:|
| `full_name` | ✓ | ✓ | ✓ | ✓ |
| `location` (city and country) | ✓ | ✓ | ✓ | ✓ |
| `career_stage` | ✓ | ✓ | ✓ | ✓ |
| `skills` (at least 1) | ✓ | ✓ | ✓ | ✓ |
| `education` (at least 1) | ✓ | | | |
| `experience` (at least 1) | | ✓ | ✓ | ✓ |
| `headline` | | ✓ | | |
| `target_role` | | | ✓ | |
| `cv` (a clean uploaded CV or a generated version) | ✓ | ✓ | ✓ | ✓ |

- Before a career stage is chosen, the required set is the first four rows plus `cv`.
- `cv` is required for completeness (D-029) but **does not block onboarding completion**: a manual-path candidate generates the CV from the completed profile (Checkpoint 3), and the review step offers that.
- Job-specific eligibility is separate (D-029) and belongs to Package 5.

### Recommended items (never block)

| Item | Applies to |
|---|---|
| `headline` | everyone except experienced (already required) |
| `summary` | everyone |
| `education` (at least 1) | everyone except graduates |
| `skills_five` (at least 5 skills) | everyone |
| `languages` (at least 1) | everyone |
| `preferences` (at least 1 desired role and 1 work arrangement) | everyone |
| `career_direction` | everyone |

### Score

`score = floor(70 × required_met / required_total + 30 × recommended_met / recommended_total)`, an integer from 0 to 100.

| Response field | Contents |
|---|---|
| `version` | `profile-strength-v1` |
| `score` | The score |
| `required` / `recommended` | Each item's `key`, `met`, and the onboarding `step` where it is completed |
| `missing_required` | The keys of unmet required items, in step order |
| `blocking` | The subset of `missing_required` that blocks onboarding completion (everything except `cv`); `409 profile_incomplete` lists exactly these in `fields.missing` |

Labels are rendered by the frontend from the keys, so the API carries no presentation text. Weights and items live in one module (`apps/candidates/strength.py`) and change in code, without a migration, if the owner revises them.
