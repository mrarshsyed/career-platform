# Package 6C: AI Controls and Usage (design record)

Written and committed **before implementation**. Base: `main` at `7253845` (Package 6B merge, PR #17). Branch: `claude/package-6c-ai-controls-5r7x1f` (the branch this session is required to push to; the repository convention is `milestone/6c-…`).

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Admin AI routes, responses and errors (added with the implementation) |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests for this package (added with the implementation) |
| [PROVISIONING.md](PROVISIONING.md) | Granting and removing `manage_ai` (added with the implementation) |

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
| DEC-6C-12 | **Last write wins** between two admins; each change reads the old value under the row lock, so the audit's old value is exact. No optimistic revision. | Small, rarely contended settings; the audit trail shows every change. |

## Data model and migrations

| Migration | Change |
|---|---|
| `identity.0006` | Adds `manage_ai` to the permission choices and check constraint. Grants nobody. |
| `ai.0003` | `GatewayControl` gains `updated_by` (FK user, nullable, `PROTECT`) and `candidate_monthly_tokens` (nullable big integer; `null` = use `AI_CANDIDATE_MONTHLY_TOKENS`). Existing row unchanged: switch state kept, override `null`, so behaviour is unchanged after deploy. |

## Screen

`/admin/ai` (the existing *AI management* navigation item becomes available): effective state with the configuration and switch shown separately, switch control with a required reason and confirmation; limits (platform budget for this and next month, candidate default with *use environment value*); usage by feature for a selectable month; recent changes from the audit trail. Admins without the grant see a notice and no data.

## Implementation status

To be completed with the implementation.
