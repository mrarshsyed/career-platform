# Acceptance tests (written before implementation)

Synthetic `example.test` profiles only. Backend: Django test runner on PostgreSQL. Frontend: Vitest. Browser: Playwright full-stack suite.

## Analysis (backend unit and API)

| # | Case | Expected |
|---|---|---|
| A1 | Empty profile | `200`; level, strengths and paths `insufficient_information`; one action (complete set-up); no fixture role invented as a path |
| A2 | Graduate stage with education, no experience | Level `entry`, citing `profile:career_stage` and the education |
| A3 | Experience without graduate stage | Months banding; overlapping roles counted once; current role counted to the current month; future months ignored |
| A4 | Title signals | A lead title with 60+ months raises the band by one (senior to lead, mid to senior); a senior title raises mid to senior; an intern title with under 24 months gives `entry`; at most one band change |
| A5 | Strengths | A skill mentioned in an experience description gives `skill_in_practice` citing both facts; an expired certification is not a strength; self-declared advanced skills are labelled |
| A6 | Missing information | Each rule triggers and links to an existing screen; it is independent of Profile Strength, which is unchanged |
| A7 | Paths from targets | A target role matching a catalogue alias is first with *You named this as a target*; an unmatched target appears in `unmatched_targets` |
| A8 | Paths from progression and skills | Same family, same or next level; skill overlap at half the core skills or more; duplicates merged |
| A9 | Requirement statuses | `met`, `mentioned_not_listed`, `below_level`, `insufficient_experience`, `expired` and `not_mentioned`, each with evidence and the catalogue basis; a skill the profile does not mention is never reported as missing |
| A10 | Action plan | At most five; priority order as specified; links only to existing screens |
| A11 | Confirmed extraction | Entries with `source = cv` are used and shown as `cv_confirmed`; an unconfirmed extraction draft has no effect |
| A12 | Profile edit | After adding a skill (revision bump), the next analysis reflects it and reports the new `profile_revision` |
| A13 | Determinism and fixture label | Two calls give the same result; `catalogue.fixture` is true with the notice |
| A14 | Every fact reference in the response resolves in `facts` and belongs to the caller | |

## Permissions

| # | Case | Expected |
|---|---|---|
| P1 | Anonymous | `401` on all three endpoints |
| P2 | Employer member and platform admin | `403 not_candidate` on all three |
| P3 | Two candidates | Each sees only their own facts in the analysis; the agent context sent to the provider contains only the caller's facts |
| P4 | POST without CSRF | Refused |

## Agent

| # | Case | Expected |
|---|---|---|
| G1 | Happy path (test provider) | `200`, `simulated: true`, cited facts rendered from the database, ledger `succeeded`, candidate budget charged |
| G2 | Gateway disabled by configuration; emergency switch off | `GET` shows unavailable; `POST` `503 agent_unavailable` reason `ai_disabled`; provider not called |
| G3 | Candidate budget 0 or platform budget exhausted | `503` reason `ai_budget_exceeded`; provider not called |
| G4 | Provider timeout and provider error | `503` reason `ai_unavailable`; reservation settled |
| G5 | Malformed JSON, unknown keys, over-long answer, bad `evidence_status` | `503` reason `ai_invalid_output`; nothing returned |
| G6 | Citation of a reference not in the context (including another candidate's) | `503 ai_invalid_output`; ledger `invalid_output` |
| G7 | `supported` with no citation; URL in the answer | `503 ai_invalid_output` |
| G8 | Insufficient evidence | `200` with `evidence_status: insufficient` and a limitation |
| G9 | Minimization | Name, phone, city, summary, salary, company and institution never appear in the provider request |
| G10 | Injection | Instructions inside a description or the question stay inside their delimiters, cannot close them, and produce no action; the system message is unchanged |
| G11 | Read-only | Asking the agent to apply or edit changes nothing: profile revision, entries, documents and outbox are unchanged |
| G12 | Validation and limits | Empty or over 500 characters → `400`; 21st question in an hour → `429` |
| G13 | No content storage | Question and answer text appear in no database table or log line |

## Frontend (Vitest)

Career Home overview states (loading, insufficient, estimated, error); Grow grouping of requirement statuses and the fixture label on every role; action plan links; Agent available, unavailable (each reason), throttled, insufficient and simulated labels, and the stale-answer marker after a revision change; navigation statuses.

## Browser (full-stack Playwright)

One flow: a synthetic candidate with a confirmed profile opens Career Home (level, strengths, missing information), opens Grow (paths, fixture label, statuses), adds a skill on the profile screen and sees the analysis change, asks the agent a question (simulated answer with cited facts), and sees the unavailable state when the gateway is switched off. Plus an axe check on the three screens.

As implemented (`frontend/e2e-fullstack/career.spec.ts`): the empty profile shows insufficient information; facts are added through the profile API from the signed-in page; Career Home, Grow, the agent answer and the agent unavailable state each pass an axe check; the profile edit moves Python from "mentioned, not listed" to "met"; a later profile edit marks the earlier answer as stale; the unavailable state uses a candidate budget of 0 (not the global switch, which other tests share). The emergency switch is covered by backend G2 and the Vitest agent tests.

## Review fixes (PR #12)

See [REVIEW_FIXES.md](REVIEW_FIXES.md). Backend: `apps/careers/tests/test_review_fixes.py`. It covers the fixture gate (production unavailable, nothing fixture-derived in the API or the Agent context, profile-only analysis preserved), evidence-based statuses (`level_unconfirmed`, `unconfirmed`, `not_matched`) and the consistent snapshot. The snapshot tests include an edit of a cited fact while the test provider is answering, and an edit blocked in the middle of a snapshot. Frontend: the unavailable states, the *Not yet confirmed* group, and an in-flight answer that cannot reset a newer observed revision.
