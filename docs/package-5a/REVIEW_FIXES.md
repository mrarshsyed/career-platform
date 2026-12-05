# Independent review fixes (PR #13)

Base: `871fae7`. The job lifecycle, transitions and permissions are unchanged.

| # | Finding | Fix | Regression test |
|---|---|---|---|
| 1 | `services.create` saved the draft and then wrote `job.created` outside any transaction, so a failed audit write could leave an unaudited draft | The save and the audit event run in one `transaction.atomic()` block: both commit or neither does | `ReviewFixTests.test_failed_audit_write_leaves_no_draft` forces `record` to raise; the request returns `500 server_error`, and no job or event remains; the next create works and is audited |
| 2 | The jobs-list `page` check used `str.isdigit()`, which accepts characters such as `²` that `int()` rejects (unhandled `ValueError`, `500`), and `int()` also accepted Arabic-Indic digits (`١٢` was read as page 12) | `_page_number()` accepts only 1 to 4 ASCII digits (`[0-9]{1,4}`), then checks the range 1–1000. The default stays 1. Anything else returns the documented `400 invalid_request` with `fields.page` | `ReviewFixTests.test_page_parameter_is_parsed_safely`: `²`, `١٢`, `0`, `1001`, `-1`, `+1`, ` 1`, `1.0`, empty, `x` and a 50-digit value return `400`; `1`, `1000`, `01` and the default return `200` |

Both tests were run before the fix and failed: test 1 left a draft behind, and test 2 got `500` for `²` and `200` for `١٢`. Both pass after the fix. Evidence: `docs/audit-logs/package-5a/review-fixes-backend-tests.log` (`apps.jobs`, `apps.administration`, `apps.tenancy`, `apps.audit`: 80 of 80 passed; Ruff and `makemigrations --check` clean).
