# Package 6C: AI Controls and Usage (design record)

Written and committed **before implementation**. Base: `main` at `7253845` (Package 6B merge, PR #17). Branch: `claude/package-6c-ai-controls-5r7x1f` (the branch this session is required to push to; the repository convention is `milestone/6c-…`).

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Admin AI routes, responses, errors and audit events |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests for this package |
| [PROVISIONING.md](PROVISIONING.md) | Granting and removing `manage_ai`; what operators do after deploying |
| [REVIEW_FIXES.md](REVIEW_FIXES.md) | Review findings on PR #19 and their fixes |

## Scope (as approved)

1. **Admin controls.** A screen (`/admin/ai`) and API for authorized platform admins: the effective gateway state, the existing emergency switch, and the supported usage limits. Verified MFA plus an explicit grant, rechecked inside every mutation transaction (6A pattern).
2. **Usage dashboard.** From the existing gateway ledger (`ai.GatewayRequest`) and budgets (`ai.Budget`): request counts, tokens, failures and budget remaining by AI feature. Shared budgets are labelled shared; only figures the ledger supports are shown.
3. **Audit and acceptance.** Setting changes audited with actor, time, and old and new values; no prompts, CV text, candidate answers or credentials in responses or audit metadata.

**Not in scope:** live Kimi setup, model choice, pricing or cost figures; deployment; changing the environment configuration from the UI; per-feature budgets; organization budgets (no feature uses them); individual candidate budgets (stay operator-only through `ai_budget set --scope user`); granting through the UI.

## What already exists (reused, not rebuilt)

| Piece | Where | Behaviour kept |
|---|---|---|
| Configuration switch | `AI_GATEWAY_ENABLED`, `AI_PROVIDER` (environment) | Off unless `AI_GATEWAY_ENABLED=true` and `AI_PROVIDER` ≠ `disabled` |
| Emergency switch | `ai.GatewayControl` (singleton row), `ai_gateway` command | Read from the database on every gateway call |
| Effective state | `gateway.is_enabled()` | Configuration **and** emergency switch |
| Budgets | `ai.Budget` per calendar month (UTC): `platform` (required), `user`, `organization` | Reserved atomically before the provider; fail closed (no row ⇒ refused) |
| Candidate budget default | `AI_CANDIDATE_MONTHLY_TOKENS`; `ensure_candidate_budget()` creates the row on first use in a month | 0 when deployed until set |
| Ledger | `ai.GatewayRequest`: task, state, error code, reserved/input/output/charged tokens, latency | No prompt, input or output content |
| Features (registered tasks) | `cv.extract` (Package 3), `career.agent_answer` (Package 4) | Unchanged |

## Decisions taken in this record (flagged for review)

| # | Decision | Why |
|---|---|---|
| DEC-6C-1 | **New permission `manage_ai`** in `identity.PlatformPermissionGrant` (choice and check constraint extended in `identity.0006`). Granted and removed only by the 6A operator commands; nobody receives it by migration, by provisioning, or by holding `verify_employers` or `manage_catalogue`. | The matrix row *Configure AI/provider: designated AI admin + MFA*. Same pattern as DEC-6A-1/2, DEC-6B-1. |
| DEC-6C-2 | **Every `/admin/ai*` route, read or write,** needs an active platform admin, MFA in the session and the grant, re-read on every request. Each write rechecks active account, role and grant inside its transaction under `FOR UPDATE` on the admin's own user row (the lock the grant commands take); lock order: admin user row, then `GatewayControl` or `Budget` row. A write refused for a missing grant is audited (`ai.controls_access_denied`, `reason: permission`); refused reads are not. | Usage figures are operational data for authorized admins only; removal and a write cannot interleave (6A review fix 1). |
| DEC-6C-3 | **The admin screen controls only the emergency switch.** The effective state stays *configuration AND switch*. Turning the switch on while the configuration is off is allowed and recorded, but the gateway stays disabled; the response and the screen say that the configuration disables it. The configuration cannot be changed from the UI. | "Turning on the database switch must not override a disabled environment configuration." The switch exists so an operator can stop AI at once; the configuration is a deployment decision. |
| DEC-6C-4 | **Two admin-changeable limits.** (a) **Platform monthly token budget**: global, one per calendar month, **shared by every AI feature**; settable for the current and the next month (UTC). (b) **Candidate monthly token budget**: **per candidate account, shared by every AI feature** that candidate uses; a database value (`GatewayControl.candidate_monthly_tokens`) overrides `AI_CANDIDATE_MONTHLY_TOKENS`; clearing it returns to the environment value. **No limit is per feature.** Per-feature caps that exist in code (each task's `max_output_tokens` and timeout, the CV text cap, the agent's 20 questions per hour) are shown read-only where useful, not changeable. | These are the limits the gateway already enforces. Per-feature budgets would change gateway enforcement and are recorded as a proposal instead (register). |
| DEC-6C-5 | **A candidate limit change applies to candidate budgets created after it:** every candidate from the next month, and candidates whose first AI use this month comes after the change. Budgets already created this month keep their limit (individual adjustments stay with `ai_budget set --scope user`). | Does not overwrite limits an operator set for one account; predictable. To stop AI now, use the switch or the platform budget. |
| DEC-6C-6 | **Budgets reset by calendar month (UTC), with no carry-over.** A new month starts with zero usage in new rows. The platform budget must exist for a month or every call that month is refused (fail closed, unchanged); the screen shows next month's platform budget and warns when it is not set. Candidate rows are created on first use from the effective default. | Existing 2B/3 behaviour, made visible. |
| DEC-6C-7 | **Requests already in progress are not interrupted.** The gateway checks the switch and reserves budget once, before the provider. A request that has reserved budget makes its single provider attempt and settles normally (actual usage, or the full reservation if none is reported), even if the switch is turned off or the limit lowered meanwhile. Limit changes take `FOR UPDATE` on the budget row, the lock reservations take, so a change and a reservation serialize: a reservation that commits first is honoured; one after the change is checked against the new limit. | No hidden cancellation of a call the provider may already be billing; the next call sees the new state. |
| DEC-6C-8 | **A limit may be set below current usage** (0 to 10¹² tokens). Remaining is then reported as 0 and new calls are refused; usage already recorded is unchanged. | Lowering a limit is a legitimate stop lever. |
| DEC-6C-9 | **Dashboard figures come only from the ledger and budgets**, for one calendar month (current by default, any past month selectable): per feature, requests, succeeded, refused before the provider by reason (gateway disabled, budget exhausted, other), failed after reaching the provider (timeout, provider error, invalid output), in progress, input, output and charged tokens; the platform budget (limit, used, reserved, remaining) **labelled shared across all features**; candidate budgets in aggregate only (count, total used, number exhausted), never per person. **No per-feature remaining** (no per-feature budget exists) and **no cost** (pricing not decided). | "Show only figures the ledger supports." |
| DEC-6C-10 | **No content and no credentials.** Responses and audit metadata hold task names, states, codes, counts and token numbers only. The provider is shown by name (`disabled`, `test`, `kimi`); model, base URL and key are not returned. | As instructed; 2B credential rules. |
| DEC-6C-11 | **Audit.** `ai.gateway_enabled` / `ai.gateway_disabled` (existing names) with the admin as actor, `enabled`, `reason` and `changes` (`enabled`, `reason`: [old, new]); `ai.budget_set` with `scope`, `period` (`YYYY-MM`), `limit` and `changes` (`limit_tokens`: [old, new], old `null` when the month had no budget); `ai.candidate_limit_set` with `changes` (`candidate_monthly_tokens`: [old, new], `null` meaning the environment value) and `limit` (the new effective value); `source: admin` or the command name. Time is the event's `created_at`. The existing operator commands gain the same `changes`. A no-op write records nothing. New allow-listed key: `period`. | Actor, time, old and new values. |
| DEC-6C-13 | **The final switch check and the budget reservation are one transaction** (review fix 1). It takes `FOR SHARE` on the emergency-switch row, rechecks the configuration and the switch, then locks and reserves the budgets; disabling takes `FOR UPDATE` on the same row. A disable that commits first is seen and the request is refused (`ai_disabled`) without a reservation or provider call; a reservation that locks first commits before the disable can, and that request may finish. The transaction commits, releasing every lock, before the provider is called. Lock order: switch row (shared), platform budget, scope budget. The early unlocked check stays as a fast refusal. | A disable must never be overtaken by a request that read the switch just before it committed; share locks keep reservations from blocking each other. |
| DEC-6C-12 | **Last write wins** between two admins; each change reads the old value under the row lock, so the audit's old value is exact. No optimistic revision. | Small, rarely contended settings; the audit trail shows every change. |

## Data model and migrations

| Migration | Change |
|---|---|
| `identity.0006` | Adds `manage_ai` to the permission choices and check constraint. Grants nobody. |
| `ai.0003` | `GatewayControl` gains `updated_by` (FK user, nullable, `PROTECT`) and `candidate_monthly_tokens` (nullable big integer; `null` = use `AI_CANDIDATE_MONTHLY_TOKENS`). Existing row unchanged: switch state kept, override `null`, so behaviour is unchanged after deploy. |

## Screen

`/admin/ai` (the existing *AI management* navigation item becomes available): effective state with the configuration and switch shown separately, switch control with a required reason and confirmation; limits (platform budget for this and next month, candidate default with *use environment value*); usage by feature for a selectable month; recent changes from the audit trail. Admins without the grant see a notice and no data.

## Which limit applies where

| Limit | Applies | Shared across features | Changed by | Reset | Effect of a change |
|---|---|---|---|---|---|
| Configuration switch (`AI_GATEWAY_ENABLED`, `AI_PROVIDER`) | Global | Yes | Deployment configuration only | — | On restart; overrides the emergency switch when off |
| Emergency switch | Global | Yes | `/admin/ai` or `ai_gateway` | — | Next request (read on every call) |
| Platform monthly token budget | Global, one per month | **Yes, shared** | `/admin/ai` (this and next month) or `ai_budget` | Calendar month (UTC), no carry-over; a month without one refuses all requests | Next reservation (row lock) |
| Candidate monthly token budget | Each candidate | **Yes, shared** by CV extraction and the Career Agent | `/admin/ai` (default for new budgets) or `ai_budget --scope user` (one account) | Calendar month (UTC); created on first use | Budgets created after the change |
| Organization budget | Each organization | Yes | `ai_budget` only | Calendar month | No feature uses it yet |
| Per feature | — | — | Not changeable: `max_output_tokens`, timeout, CV text cap and the agent's 20 questions per hour are fixed in code | — | — |

A request reserves budget once, before the provider, on the platform budget and on the candidate's (or organization's) budget; both must have room.

## Implementation status

| Area | Status |
|---|---|
| Permission | **Implemented:** `manage_ai` (`identity.0006`) via the 6A operator commands; every `/admin/ai*` route needs platform admin + MFA + grant, re-read per request; writes recheck the grant under the admin's user-row lock (race tested in both orders with real transactions); refused writes audited |
| Effective state | **Implemented:** configuration and emergency switch shown separately with the effective result and what blocks it; `gateway.configuration_enabled()` extracted; `is_enabled()` unchanged in behaviour |
| Emergency switch | **Implemented:** reused `ai.GatewayControl`; admin and `ai_gateway` command share one service (`apps/ai/controls.py`); turning it on never overrides a disabled configuration (tested) |
| Limits | **Implemented:** platform budget for this and next month; candidate default (`GatewayControl.candidate_monthly_tokens`, `ai.0003`) used by `ensure_candidate_budget()` and the agent's availability check; existing budget enforcement unchanged and tested (disabled gateway and exhausted budget make no provider call) |
| In-progress requests | **Implemented as documented (DEC-6C-7):** not interrupted; tested with a real in-flight request and with a limit change waiting for a reservation |
| Switch and reservation ordering | **Implemented (review fix 1, DEC-6C-13):** final switch check and reservation in one transaction under `FOR SHARE` on the switch row; tested with real transactions in both orders (provider call count asserted, no lock held during the provider call) and shown to fail without the fix |
| Usage dashboard | **Implemented:** per-feature figures from `ai.GatewayRequest` for a selectable month; shared platform budget; candidate budgets in aggregate; no per-feature remaining, no cost |
| Audit | **Implemented:** actor, time, old and new values for switch, platform budget and candidate limit (admin and commands); recent changes on the screen; no content or credentials (tested) |
| Screen | **Implemented:** `/admin/ai` (*AI management* navigation item now available) |
| Live Kimi, model, pricing, deployment | **Not in scope; unchanged.** Kimi is still configured nowhere |
| Simulated | The browser test and local runs use the AI test provider (labelled *Test provider* on the screen). No real AI call anywhere |

## Migration notes

- `identity.0006_platformpermissiongrant_manage_ai`: extends the permission choices and check constraint. Grants nobody. Reversing fails while any `manage_ai` grant exists: remove those first (`revoke_platform_permission`).
- `ai.0003_admin_controls`: adds two nullable columns to the one-row `ai_gatewaycontrol` table. No data change: the switch keeps its state and reason; the candidate override is `null`, so `AI_CANDIDATE_MONTHLY_TOKENS` still applies. Reversing drops both columns (an admin-set candidate value is lost; the environment value applies again). Additive and safe with the application running.
- **After deploying, nobody can use `/admin/ai`** until an operator grants `manage_ai` (PROVISIONING.md).
- Behaviour change for operators: `ai_budget set` and `ai_gateway enable|disable` record nothing when nothing changes (they print `(unchanged)`), and their audit events gain `changes`, `source` and (budgets) `period`.

## Limitations

- **No per-feature budgets.** Both budgets are shared, so one feature can use up the budget for all. Recorded as a proposal (IMP-103); it would change gateway enforcement and needs approval.
- The candidate limit applies to budgets created after the change; a candidate who already used AI this month keeps the earlier limit until next month (or until an operator runs `ai_budget set --scope user`). The screen has no per-candidate view or control by design.
- Platform budgets can be set only for this and next month from the screen; months further ahead need the command. Nothing creates a month's platform budget automatically: if nobody sets it, AI is off that month (fail closed, unchanged from 2B).
- Every reservation takes a share lock on the one emergency-switch row; a switch change (or a candidate-limit change, which updates the same row) waits for reservations in progress, and reservations wait while such a change commits. Both are short transactions with no provider call inside.
- Requests already in progress finish and are charged after the switch is turned off or a limit lowered; usage can then exceed a lowered limit (shown as *Over limit*).
- Two admins changing the same setting: last write wins (DEC-6C-12); the audit trail shows both.
- Figures are tokens only; no cost (pricing not decided). Charged tokens for timeouts and provider errors are the full reservation (2B fail-safe rule), so they can exceed what the provider actually billed.
- Usage is computed from the ledger on each request (a month's rows, grouped by task); no retention policy for ledger rows exists yet, and a month with very many rows makes the page slower.
- The switch reason is free text stored in the audit trail; admins must not type personal data there.
- Organization budgets exist in the gateway but are not shown or changeable on the screen (no feature uses them).
