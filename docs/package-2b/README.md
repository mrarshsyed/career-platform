# Package 2B: background jobs, private storage and AI gateway

Approved for implementation and testing by the product owner on 2026-12-04, after Package 2A merged into `main` at `053786d`. Branch: `milestone/package-2b-jobs-storage-ai`. One pull request with three implementation checkpoints.

This folder is the design record. It was written and committed **before** the implementation, as the approval requires.

| Document | Contents |
|---|---|
| [DEPENDENCIES.md](DEPENDENCIES.md) | Chosen libraries, exact versions and test infrastructure |
| [EMAIL_OUTBOX.md](EMAIL_OUTBOX.md) | Checkpoint 1: Celery, Redis and the PostgreSQL email outbox; state transitions; delivery guarantees; operator procedures |
| [PRIVATE_STORAGE.md](PRIVATE_STORAGE.md) | Checkpoint 2: private S3 adapter, ownership and tenant checks, quarantine and scanning state transitions, retrieval contract |
| [AI_GATEWAY.md](AI_GATEWAY.md) | Checkpoint 3: provider interface, Kimi adapter, budgets, timeouts, structured output and the emergency switch |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | The acceptance tests for each checkpoint, written before the code |

## Scope

**In scope:**
- Redis and Celery, with worker and scheduler processes.
- A durable PostgreSQL email outbox. Verification, recovery and invitation emails move off the web request.
- A private S3 storage adapter, server-side ownership and tenant checks, and a quarantine and malware-scanning workflow.
- An authorized retrieval endpoint for clean files.
- An AI gateway: a provider interface, a configurable Kimi adapter, a test provider, budgets, timeouts, structured output validation and an emergency disable switch.
- Tests with synthetic data and local test infrastructure; CI services for Redis and ClamAV.

**Not in scope (separate approval required):**
- Live SES, S3 or Kimi configuration or calls. No credentials exist in the repository, CI or this environment, and none are requested.
- Public registration launch (D-062 stays in force).
- Candidate-facing CV upload and parsing. Storage has **no upload endpoint**: files enter only through the server-side service, which future packages will call.
- AI features that use the gateway (CV extraction, analysis and so on). The gateway has no HTTP endpoint and no product task in this package.
- Package 3, merge and deployment.
- CI optimization (IMP-035), which goes in a separate PR.
- Moving the rate-limit cache from PostgreSQL to Redis. That is not requested; it is recorded as a follow-up.

## Processes

| Process | Command | Role |
|---|---|---|
| Web | Django (Package 7 chooses the production server) | API; writes outbox rows (no broker call on the request path) |
| Worker | `celery -A config worker` | Delivers emails, scans files |
| Scheduler | `celery -A config beat` | The email dispatcher (every 5 seconds) and the scan sweep (every 60 seconds), covering due retries and expired leases. Email depends on it |

No Docker, Compose or deployment files are added. Process supervision and hosting are Package 7.

## Configuration

Every variable is validated at startup by `config/env.py`, extending the 2A rules.

| Variable | Development and test | Staging and production |
|---|---|---|
| `REDIS_URL` | Optional (default `redis://127.0.0.1:6379/0`) | **Required** |
| `S3_BUCKET`, `S3_REGION` | Optional; storage fails closed when unset | Optional; storage fails closed when unset (live S3 needs approval) |
| `S3_ENDPOINT_URL` | Allowed (local test infrastructure) | Must be unset or `https://` |
| `S3_SSE`, `S3_KMS_KEY_ID` | `AES256` by default; `aws:kms` needs a key ID | Same |
| `CLAMAV_HOST`, `CLAMAV_PORT` | Optional; scans retry and then fail closed when unset | Same |
| `AI_PROVIDER` | `disabled` (default), `test` or `kimi` | `disabled` or `kimi`; `test` is refused |
| `AI_GATEWAY_ENABLED` | `false` by default | `false` by default |
| `AI_KIMI_BASE_URL`, `AI_KIMI_MODEL`, `AI_KIMI_API_KEY` | Required when `AI_PROVIDER=kimi` | Required when `AI_PROVIDER=kimi`; base URL must be `https://` |

AWS credentials are not read by the application settings. boto3 uses its standard credential chain (instance role or environment), which keeps them out of Django settings and error reports.
