# Package 4: Career Intelligence (design record)

Written and committed **before implementation**, as the approval requires. It covers the evidence model, the analysis rules, the fixture role catalogue, API contracts, the read-only Career Agent, permissions, staleness after a profile edit, and the acceptance tests.

Base: `main` at `d53a22b` (includes the Package 3 merge `4a25747` and the staging-stack merge `d53a22b`). Branch: `milestone/package-4-career-intelligence`.

| Document | Contents |
|---|---|
| [ANALYSIS.md](ANALYSIS.md) | Evidence model; career-level estimate, strengths, missing information; career paths, requirement statuses and the action plan; the fixture role catalogue |
| [API_V1.md](API_V1.md) | Endpoints, payloads, error codes, rate limits, staleness |
| [AGENT.md](AGENT.md) | The read-only Career Agent: gateway task, input minimization, prompt, output validation, unavailable states |
| [PERMISSIONS.md](PERMISSIONS.md) | Who may call what; cross-candidate isolation |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests written before implementation |

## Scope (as approved)

1. **Career Home:** extend the candidate dashboard with an evidence-based career-level estimate, strengths and missing profile information, from saved Digital Twin facts (manual and candidate-confirmed CV extraction). Profile Strength stays the completeness measure. Each estimate explains its support, or says *insufficient information*. No career score and no hiring probability.
2. **Career paths, skill gaps and next steps:** plausible roles to work toward, why each fits, and which skills or experience to build. A missing skill is distinguished from a skill the profile does not mention. Requirements show their basis; fixture data is labelled. A short, prioritized action plan links to existing profile screens.
3. **Read-only Career Agent:** answers career questions from the signed-in candidate's saved profile, citing the supporting facts or stating that evidence is insufficient. It reuses the AI gateway (authorization, minimization, budgets, emergency switch, output validation) and treats profile text and questions as untrusted. It cannot edit a profile, apply, send messages or call tools. Synthetic profiles and the test provider only; simulated output is labelled; the UI has a clear unavailable state.

**Not in scope:** job matching, opportunities, applications, employer features, Career Strength, Job Match and Opportunity Readiness scores, capability passport, assessments, live Kimi, S3 or SES, public registration (stays closed, D-062), master data (Package 6), merge and deployment.

## Owner decisions for this package (2026-12-05)

Asked before the design was written. The owner answered **"Proceed"** to each question, which this record takes as approval of the recommended option, as in Packages 2B and 3:

| # | Question | Option taken |
|---|---|---|
| DEC-4-1 | How the Career Home and Grow analysis is produced | **Deterministic, versioned rules** over saved Digital Twin facts (like profile-strength v1). The same profile always gives the same result, and every item cites its facts. Thresholds are **provisional** and change in code if the owner revises them. AI is used only by the Career Agent |
| DEC-4-2 | What role requirements are compared against | A **labelled fixture catalogue** (`fixture-roles-v1`): about ten synthetic roles in the repository, each requirement with a stated basis. Every screen that uses it shows a *Test fixture data* label. Real master data replaces it in Package 6; it must not reach production (IMP-086) |
| DEC-4-3 | Agent conversation history | **None stored.** Each question is answered from the current saved profile and shown only on the open page. The gateway ledger keeps metadata (task, tokens, status), never question or answer text |
| DEC-4-4 | Agent funding and limits | The existing **per-candidate monthly budget** (`AI_CANDIDATE_MONTHLY_TOKENS`, 0 in staging and production until the owner sets it) under the platform budget, plus **20 questions per hour per account** |

## Screen placement (routine choice)

The candidate navigation already reserves these Package 4 items, so no screen is added or removed:

| Route | Content |
|---|---|
| `/career` (Career Home) | Existing getting-started panel and Profile Strength, plus career level, strengths, missing information, the top paths and the first actions, with a link to Grow |
| `/career/grow` (Grow) | Career paths, why each fits, requirements by status with their basis, and the full action plan. Capability passport and learning plans stay out of scope; the navigation summary is reworded to match |
| `/career/agent` (Career Agent) | The read-only agent |

## Processes and state

- **Analysis:** computed on request from the current saved profile, never stored (API_V1.md, *Staleness*). No background job, no AI call, no new table.
- **Agent:** one synchronous gateway call per question in the request (the test provider answers at once; a live provider would be bounded by the task timeout). No new table; ledger rows come from the existing gateway.
- **New dependencies:** none.
- **Migrations:** none expected.

## Implemented, simulated, missing (to be filled in at the end)

See the final PR. Simulated: every agent answer in development, CI and staging comes from the deterministic test provider and is labelled as simulated. The role catalogue is fixture data.
