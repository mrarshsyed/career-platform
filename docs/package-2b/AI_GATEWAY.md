# Checkpoint 3: AI gateway

Implements the gateway contract proposed in `docs/architecture/AI_GATEWAY.md` (D-024, D-027) as an internal Python service. No HTTP endpoint and no product task use it in this package. **No live Kimi call is made.** CI and all tests use a test provider or a local fake HTTP server.

## Call contract

```python
from apps.ai.gateway import run

result = run(
    task="…",               # a registered task name
    inputs={…},             # validated against the task's input serializer
    actor=user,             # who the call is for (audit and per-user budget)
    organization=org,       # optional; tenant budget scope
)
# result.output: dict validated by the task's output serializer
# result.request_id: the ledger row's UUID
```

Errors (all subclasses of `GatewayError`, each with a stable `code`):

| Error | `code` | Provider called? |
|---|---|---|
| `GatewayDisabled` | `ai_disabled` | **No** |
| `TaskDisabled` / `UnknownTask` | `ai_task_disabled` / `ai_unknown_task` | **No** |
| `InvalidInput` | `ai_invalid_input` | **No** |
| `BudgetExceeded` | `ai_budget_exceeded` | **No** |
| `ProviderTimeout` | `ai_timeout` | Only by the caller, as a new gateway call with its own reservation; never automatically |
| `ProviderUnavailable` | `ai_provider_unavailable` | Only by the caller, as a new gateway call with its own reservation; never automatically |
| `InvalidOutput` | `ai_invalid_output` | Yes; the output was rejected and is never returned |

## Order of checks (every call)

1. **Task:** the task exists and is enabled.
2. **Gateway switch:** both must be on.
   - **Configuration switch:** `AI_GATEWAY_ENABLED=true` and `AI_PROVIDER` is not `disabled`.
   - **Emergency switch:** the database row `ai.GatewayControl` is enabled. Operators flip it at runtime with `python manage.py ai_gateway disable --reason "…"`; the change is audited and takes effect on the next call in every process (read from the database on each call, not cached).
3. **Inputs:** validated by the task's input serializer (unknown fields rejected, sizes capped).
4. **Budget reservation:** atomic, in PostgreSQL (below). Since Package 6C (review fix 1) the emergency switch is checked again in the same transaction, under `FOR SHARE` on its row, so a disable that commits first refuses the request; the transaction commits before the provider call.
5. **Provider call:** exactly one attempt, with the task's timeout. The reservation funds that one attempt.
6. **Output:**
   - parsed as JSON: one object, size-capped;
   - validated by the task's output serializer, with unknown fields **rejected**.
7. **Ledger:** actual usage is recorded, and the unused reservation released.

If steps 1–4 fail, the provider is never contacted. Each refusal is still written to the ledger (state `rejected`, with its code) for monitoring. No budget is reserved for a refused call.

## Tasks

A task is a registered `Task` object:
- name and version;
- prompt version;
- `build_messages(inputs)`: the system and user messages. Inputs are passed as data inside a delimited user message, never concatenated into the system instructions;
- input and output serializers;
- `timeout_seconds` (default 30, hard maximum 120);
- `max_output_tokens`;
- `enabled`.

This package registers **no product task**; tests register synthetic tasks. Product tasks (CV extraction and so on) come with their packages, each with its own prompt, schema and evaluation approval.

## Budgets (tokens)

Provider pricing is not decided, so budgets are counted in **tokens**, not currency. Pricing is a pending owner decision; a cost ledger can be added once it is approved.

- `ai.Budget(scope, organization | user | none, period_start, limit_tokens, used_tokens, reserved_tokens)` per calendar month (UTC).
- Scopes: `platform` (one row per month, always required), `organization`, `user`.
- A call checks the platform budget plus the most specific scope present: the organization if given, otherwise the user.
- **No budget row means no budget: the call is refused.** Budgets fail closed and must be set explicitly: `python manage.py ai_budget set --scope platform --limit 1000000` (audited).
- **Reservation:**
  - estimate = input characters ÷ 2 (a conservative token estimate) + `max_output_tokens`;
  - locks the platform row, then the scope row (always in that order, so concurrent calls cannot deadlock);
  - checks that `used + reserved + estimate ≤ limit` on both, adds the estimate to `reserved`, and commits.
  - Concurrent calls can never jointly exceed a limit.
- **Settlement:**
  - the provider reports usage, which becomes `used`, and the reservation is released;
  - if a provider does not report usage, or the call times out, the full reservation is charged (fail safe);
  - a call refused before the provider releases nothing, because nothing was reserved.
- A reservation left by a crashed process is visible in the ledger (state `reserved` with an old timestamp). `python manage.py ai_budget release-stale` releases reservations older than twice the maximum task timeout.

## Ledger: `ai.GatewayRequest`

The ledger records:
- the task, task version and prompt version;
- the provider and model;
- the actor and organization;
- the state: `rejected`, `reserved`, `succeeded`, `invalid_output`, `timeout`, `provider_error`;
- the error code;
- reserved, input and output tokens;
- latency and timestamps.

**No prompt text, input values or output content are stored.** Retention of AI content is not approved, and the gateway returns the validated output to the caller only.

## Providers

```python
class Provider(Protocol):
    name: str
    def complete(self, request: ProviderRequest) -> ProviderResponse: ...
# ProviderRequest: model, messages, max_output_tokens, timeout_seconds, json_mode
# ProviderResponse: text, input_tokens | None, output_tokens | None, model
# raises ProviderTimeout, ProviderUnavailable (retryable), ProviderError
```

| Provider | Where | Behaviour |
|---|---|---|
| `test` | Development and test only (refused at startup in staging and production) | Returns scripted responses and records each call. CI uses it, so tests can assert exactly whether, and how often, the provider was called |
| `kimi` | Configurable; **not configured anywhere** in this package | Calls `{AI_KIMI_BASE_URL}/chat/completions` (OpenAI-compatible) with `model = AI_KIMI_MODEL`, `response_format = {"type": "json_object"}`, `max_tokens` and `temperature = 0` |

**Kimi adapter details:**
- **No automatic retries** (review finding 3 on PR #9). After a timeout, `429` or `5xx` the provider may already have processed, and billed, the request, and a hidden second attempt would be unfunded. Every failed attempt is settled at the full reservation, because no usage was reported. A caller that wants to retry makes a new gateway call, which passes every check, including a new budget reservation, before the provider is contacted. urllib3's own retries and redirects are also disabled.
- **Response parsing:** reads `choices[0].message.content` and `usage.prompt_tokens` / `usage.completion_tokens`. Anything else in the response shape is `ProviderError`.
- **Model:** the default base URL is `https://api.moonshot.ai/v1`. No default model name; the model is chosen after the benchmark that D-027 requires.
- **Tests:** run against a local fake HTTP server in CI, never against the real API.

## Credentials

- `AI_KIMI_API_KEY` is read from the environment into settings and used only in the adapter's `Authorization` header.
- It is never:
  - written to the ledger;
  - included in exception messages or logs;
  - shown in a provider's `repr`;
  - returned to a caller.
- Provider error bodies are not stored or logged, only the HTTP status.
- In staging and production, the base URL must be `https://`, so the key never travels in clear text.
- There is no frontend exposure: the gateway is backend-only and has no HTTP endpoint.

## Prompt-injection posture (for later tasks)

- Inputs are delimited data.
- Outputs are schema-validated and size-capped.
- No tools or function calls are offered to the model.
- Nothing from the output is executed.

Task-specific adversarial evaluation is part of each AI feature's package.
