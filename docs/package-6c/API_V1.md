# Package 6C API: AI controls and usage

All routes under `/api/v1`. Every route needs an authenticated, active platform admin with MFA verified in the session and the `manage_ai` grant, re-read on every request (DEC-6C-2). Writes send the CSRF header like every other unsafe request.

| Refusal | Status | `error.code` |
|---|---|---|
| Not signed in | 401 | `not_authenticated` |
| Not a platform admin (candidate, employer member) | 403 | `permission_denied` |
| Platform admin without MFA in this session | 403 | `mfa_required` |
| Platform admin without `manage_ai` (including holders of `verify_employers` or `manage_catalogue` only) | 403 | `permission_denied` (writes audited as `ai.controls_access_denied`) |
| Grant removed while a write waited for the admin's row lock | 403 | `permission_denied` (audited; nothing changed) |
| Invalid body or query | 400 | `invalid_request`, `error.fields` names the field |

Unknown body fields are refused (`400`).

## `GET /admin/ai[?month=YYYY-MM]`

The overview. `month` selects the usage month (default: this month, UTC); a future month or a malformed value is `400`.

```json
{
  "gateway": {
    "effective_enabled": true,
    "blocked_by": null,                     // "configuration" | "emergency_switch" | null
    "configuration": {
      "enabled": true,                      // AI_GATEWAY_ENABLED and provider != disabled
      "gateway_enabled_setting": true,      // AI_GATEWAY_ENABLED alone
      "provider": "test",                   // "disabled" | "test" | "kimi"; never model, URL or key
      "simulated": true                     // provider is the test provider
    },
    "emergency_switch": {
      "enabled": true,
      "reason": "CI full-stack tests",
      "updated_at": "2026-12-05T10:00:00+00:00",
      "updated_by": {"id": "…", "full_name": "…"}   // null when set by an operator command
    }
  },
  "limits": {
    "reset": {"period": "calendar_month_utc", "next_reset_at": "2027-01-01T00:00:00+00:00"},
    "platform_monthly": {
      "applies_to": "global",
      "shared_across_features": true,
      "months": [
        {"month": "2026-12", "current": true, "set": true, "limit_tokens": 10000000,
         "used_tokens": 1234, "reserved_tokens": 0, "remaining_tokens": 9998766, "over_limit": false},
        {"month": "2027-01", "current": false, "set": false, "limit_tokens": null,
         "used_tokens": 0, "reserved_tokens": 0, "remaining_tokens": 0, "over_limit": false}
      ]
    },
    "candidate_monthly": {
      "applies_to": "each_candidate",
      "shared_across_features": true,
      "effective_tokens": 200000,
      "admin_tokens": null,                 // null: the environment value applies
      "environment_tokens": 200000,         // AI_CANDIDATE_MONTHLY_TOKENS
      "source": "environment",              // "admin" | "environment"
      "applies_from": "budgets_created_after_change"
    },
    "per_feature": []                       // no per-feature budget exists
  },
  "usage": {
    "month": "2026-12",
    "features": [
      {
        "task": "career.agent_answer",
        "label": "Career Agent answers",    // null for a task no longer registered
        "registered": true,
        "enabled_in_code": true,
        "max_output_tokens": 600,
        "budget": "shared",
        "requests": 3,
        "succeeded": 1,
        "refused": {"gateway_disabled": 1, "budget_exhausted": 0, "other": 0},
        "failed": {"timeout": 1, "provider_error": 0, "invalid_output": 0},
        "in_progress": 0,
        "tokens": {"input": 1200, "output": 34, "charged": 1234, "reserved": 0}
      }
    ],
    "totals": { "requests": 3, "…": "same shape as a feature's figures" },
    "budgets": {
      "platform": {"month": "2026-12", "set": true, "limit_tokens": 10000000, "used_tokens": 1234,
                   "reserved_tokens": 0, "remaining_tokens": 9998766, "over_limit": false,
                   "shared_across_features": true},
      "candidates": {"shared_across_features": true, "count": 1, "used_tokens": 1234,
                     "reserved_tokens": 0, "exhausted": 0}
    }
  },
  "recent_changes": [
    {"event": "gateway_disabled", "at": "…", "actor": {"id": "…", "full_name": "…"},
     "source": "admin", "period": null, "reason": "Synthetic incident",
     "changes": {"enabled": [true, false], "reason": ["", "Synthetic incident"]}}
  ]
}
```

Usage figures, by feature (`GatewayRequest.task`), for requests created in the month:

| Field | Ledger rows |
|---|---|
| `requests` | all |
| `succeeded` | state `succeeded` |
| `refused.gateway_disabled` | `rejected` with `ai_disabled` or `ai_task_disabled` (never reached a provider) |
| `refused.budget_exhausted` | `rejected` with `ai_budget_exceeded` (never reached a provider) |
| `refused.other` | other `rejected` (invalid input, unknown task) |
| `failed.*` | `timeout`, `provider_error`, `invalid_output` (reached the provider; charged) |
| `in_progress` | `reserved` |
| `tokens.input`, `tokens.output` | provider-reported usage, where reported |
| `tokens.charged` | charged tokens (reported usage, or the full reservation when none was reported) |
| `tokens.reserved` | reservations of requests still in progress |

Every registered feature appears, with zeros when unused; a task found in the ledger but no longer registered appears with `label: null`. There is no per-feature remaining budget and no cost figure (DEC-6C-9). `recent_changes` lists the newest 20 switch, platform-budget and candidate-limit events; budgets of individual accounts are not listed.

## `PUT /admin/ai/gateway`

```json
{"enabled": false, "reason": "Provider incident"}
```

`reason`: required, 1–200 characters after trimming. Sets the emergency switch only; the configuration switch is never changed, so `enabled: true` with the configuration off leaves the gateway disabled (`blocked_by: "configuration"`). The same state and reason is a no-op (no audit event). Response: the overview (`200`).

## `PUT /admin/ai/limits/platform`

```json
{"month": "2027-01", "limit_tokens": 10000000}
```

`month`: this month or next month (UTC), otherwise `400`. `limit_tokens`: integer 0 to 10¹². Creates the month's platform budget if missing (usage 0). A limit below usage is accepted: remaining is reported as 0 and `over_limit: true`, and new requests are refused. Response: the overview.

## `PUT /admin/ai/limits/candidate`

```json
{"limit_tokens": 150000}
{"limit_tokens": null}
```

`limit_tokens`: integer 0 to 10¹², or `null` to use `AI_CANDIDATE_MONTHLY_TOKENS` again. Applies to candidate budgets created after the change (DEC-6C-5). Response: the overview.

## Audit events

| Event | Actor | Metadata |
|---|---|---|
| `ai.gateway_enabled`, `ai.gateway_disabled` | admin (null for `ai_gateway` command) | `enabled`, `reason`, `changes` (`enabled`, `reason`: [old, new], changed fields only), `source` (`admin` or `ai_gateway`) |
| `ai.budget_set` | admin (null for `ai_budget` command) | `scope`, `period` (`YYYY-MM`), `limit`, `changes` (`limit_tokens`: [old or null, new]), `source` |
| `ai.candidate_limit_set` | admin | `limit` (new effective value), `changes` (`candidate_monthly_tokens`: [old, new], null = environment value), `source` |
| `ai.controls_access_denied` | admin | `reason: permission` |

The time is the event's `created_at`. No prompt, input, output, CV text, candidate answer, email or credential is recorded.
