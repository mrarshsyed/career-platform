# Package 6C acceptance tests

Backend: `backend/apps/ai/tests/test_controls.py` (plus updated `test_gateway.py` for the operator commands). Synthetic data only; the AI test provider records every call, so tests assert whether a provider was reached.

| # | Test |
|---|---|
| K1 | Unauthenticated `401`; candidate, employer owner, admin without the grant, `verify_employers` holder and `manage_catalogue` holder `403` on every route; nothing changes; writes by admins without the grant audited (`ai.controls_access_denied`), reads not |
| K2 | Missing MFA: `403 mfa_required` on every route; nothing changes |
| K3 | Revoked grant takes effect in an open session (every route `403`); re-granting restores access; losing the platform-admin role makes the grant inert |
| K4 | Provisioning grants nothing; the grant command accepts `manage_ai` and audits it; migrations `identity.0006` and `ai.0003` grant nothing and keep the emergency switch state and reason |
| K5 | Grant removal racing a switch change, with real transactions in both orders: removal first ⇒ write waits, is refused and audited, switch unchanged; write first ⇒ removal waits, change stands |
| S1 | Effective state shown; turning the switch off makes the gateway refuse the next request before the provider (`ai_disabled`, provider call count unchanged, ledger `rejected`); turning it on restores calls |
| S2 | **Environment precedence:** with `AI_GATEWAY_ENABLED=false` or `AI_PROVIDER=disabled`, turning the switch on is recorded but the gateway stays disabled (`blocked_by: configuration`) and no provider call is made |
| S4 | **Switch and reservation ordering (review fix 1):** real transactions in both orders. Disable first: request waits at the final check, refused `ai_disabled`, 0 provider calls, budgets untouched. Reservation first: disable waits, then completes while the provider call is still running (no lock held); the request finishes (1 call); the next request is refused (still 1 call) |
| S3 | Switch validation (reason required, ≤ 200, boolean, unknown fields); audit with actor, time, old and new values, `source: admin`; a no-op change records nothing |
| B1 | **Budget enforcement:** platform limit set to current usage, then below it: next request refused before the provider (`ai_budget_exceeded`); remaining 0, `over_limit`; usage untouched; audit `[old, new]` |
| B2 | Next month's platform budget created (audit old `null`); past, later and malformed months, negative and too-large limits refused |
| B3 | Candidate limit applies to budgets created after the change, not existing ones; `0` makes a new candidate unavailable and refuses before the provider; clearing returns to the environment value; audit `[old, new]` for each change |
| B4 | No platform budget for the month: shown as not set; requests refused before the provider |
| B5 | **In-progress requests:** a request already holding a reservation completes and is charged after the switch is turned off and the limit lowered; the next request is refused (disabled, then over budget) without a provider call. A limit change waits for a reservation in progress (same row lock) and the reservation is honoured |
| U1 | Usage by feature for the month from the ledger: requests, succeeded, refused by reason, failed by kind, in progress, input/output/charged/reserved tokens; registered features with zeros; unregistered tasks listed without a label; budget labelled shared; no per-feature remaining; platform budget and candidate aggregate (count, used, exhausted); previous month selectable; future and malformed months refused |
| U2 | **No content:** with a synthetic CV text, prompt, answer and API key in play, none appears in the overview or in any `ai.*` audit metadata; metadata keys limited to the documented set |
| A1 | Recent changes list switch, candidate-limit and platform-budget changes newest first with actor (or operator), time, and old and new values; individual account budgets not listed |

Frontend component tests (`src/modules/admin/ai-controls.test.tsx`): no-permission notice and no data; effective state, shared-budget labels, missing next-month budget warning, usage row figures, recent changes; switch needs a reason and confirmation; configuration-disabled warning and confirmation text; platform (next month) and candidate budget saves, client validation, reset to the environment value; server validation message; month selection; month helpers. Navigation test updated (*AI management* available).

Full-stack browser flow (`e2e-fullstack/ai-controls.spec.ts`, test provider): admin without the grant sees the notice; operator grants `manage_ai`; in the same session the admin sees *Enabled* and the shared-budget labels; a candidate's Career Agent question succeeds and is counted; the admin turns the switch off (reason and confirmation); the candidate's next question is refused with `ai_disabled` and counted as refused, with no success added; the change appears in recent changes; axe check; switch back on; next month's platform budget saved; candidate budget saved and reset to the environment value; axe check; revoking the grant shows the notice again. The switch is re-enabled in a `finally` block.
