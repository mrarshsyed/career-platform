# Checkpoint 1: background jobs and the transactional email outbox

## What changes for the web request

In 2A the verification, account-exists, password-reset and invitation emails were sent over SMTP inside the request (IMP-050: a timing side channel, and an SMTP outage failed the request). Now the request only writes an outbox row in PostgreSQL, inside its transaction. It makes **no broker call** and registers **no on-commit callback**, so Redis is not on the request path at all. A separate dispatcher picks up committed rows (below). The response is unchanged:
- `202 verification_sent`, `202 reset_requested` and the other generic public responses stay identical for known and unknown emails;
- the response no longer depends on SMTP at all.

## Unchanged rules

| Rule | How it is preserved |
|---|---|
| Recipient rules (who gets which email) | The request applies the same 2A conditions before enqueueing. The worker **re-checks** them at delivery: for example, a verification email is skipped if the account was activated meanwhile |
| Token expiry (24 h verification, 1 h reset, 72 h invitation) | The link token carries the **enqueue time** as its timestamp (the token generator's own timestamp field), so a link expires at the same moment it would have in 2A. A message still undelivered after its link lifetime is marked `expired` and never sent |
| Single use | Tokens remain stateless HMACs over account state. At enqueue the outbox stores only a **SHA-256 digest** of the token that would have been issued. At delivery the worker regenerates the token from current state with the enqueue timestamp and sends it only if the digest matches. If the account changed meanwhile (password set, email verified, link used), the message is `superseded` and not sent, so a delayed message can never carry a link that is valid for a later account state |
| No token in storage or logs | The database holds the digest, never the token or the rendered body. The body is rendered in the worker's memory at send time. Logs carry the message ID, kind, attempt and state, never the address, link, token or body |

## Data model: `notifications.EmailMessage`

| Field | Notes |
|---|---|
| `id` | UUID |
| `kind` | `verification`, `account_exists`, `password_reset`, `invitation` |
| `user` | FK to the recipient account |
| `recipient` | The address at enqueue. Delivery is skipped if the account's address changed |
| `context` | Non-secret text for the invitation (organization name and role); empty otherwise |
| `token_digest` | SHA-256 of the expected token; empty for `account_exists` |
| `state` | See below |
| `attempts`, `max_attempts` | Attempts made; the limit (default 8) |
| `next_attempt_at` | When the message is next due |
| `claim_token`, `lease_expires_at` | Ownership of an in-progress attempt |
| `last_error` | Error class and SMTP code only, for example `SMTPServerDisconnected` or `SMTPResponseException 451`. Never the server's message text, which can echo addresses |
| `created_at`, `sent_at`, `finished_at` | UTC |

## States

```
            enqueue (in the request's transaction)
                       │
                       ▼
   ┌──────────────► pending ──────── claim (row lock, SKIP LOCKED) ───────► sending
   │                   ▲                                                    │
   │                   │ transient failure, attempts < max                  │
   │                   └─────────── (backoff: next_attempt_at) ◄────────────┤
   │                                                                        │
   │  lease expired (worker died mid-attempt) ◄─────────────────────────────┤
   │                                                                        ├── SMTP accepted ───► sent
   │                                                                        ├── permanent SMTP error (5xx), or
   │                                                                        │   transient failure with attempts = max ──► failed
   │                                                                        ├── rule no longer holds, or digest mismatch ──► superseded
   │                                                                        └── link lifetime passed ──► expired
   └── operator `email_outbox retry <id>` (failed only): attempts reset, due now
```

- **Terminal states:** `sent`, `failed`, `superseded`, `expired`.
- **Transient failures:** connection errors, timeouts, SMTP 4xx, and unexpected errors.
- **Backoff:** 1, 2, 4, 8, 16, 32 and then 60 minutes between attempts, each with up to 10% jitter. With the default 8 attempts, a message keeps retrying for about 2 hours, unless its link expires first (reset: 1 hour), in which case it is marked `expired`.

## Delivery mechanics

1. **Enqueue:** `notifications.outbox.enqueue(...)` inserts the row (state `pending`, due now) inside the caller's transaction. Nothing else: no publish, no on-commit hook. A Redis outage therefore cannot slow, fail or change a public response. (Review finding 2 on PR #9: the first version published to Celery from an on-commit callback, which Django runs before the response is returned.)
2. **Dispatch:** the scheduler (`celery beat`, a separate process) publishes `notifications.dispatch_due_emails` every 5 seconds (`EMAIL_DISPATCH_INTERVAL_SECONDS`). A worker runs it: it claims and delivers due rows from PostgreSQL in batches. A sweep that has not started within one interval expires, so a backlog of sweeps cannot build up while Redis or the worker is down. Typical delivery latency is therefore up to about 5 seconds plus sending time. While Redis is down nothing is dispatched; rows stay `pending` and are delivered on the first sweep after it returns.
3. **Claim:** a worker locks the row with `SELECT … FOR UPDATE SKIP LOCKED`, but only if it is `pending` and due, or `sending` with an expired lease. In the same transaction it sets `sending`, increments `attempts`, sets a new random `claim_token` and a lease (default 5 minutes), then commits. Two workers can never hold the same message at once.
4. **Send:** outside any transaction, the worker:
   - loads the account and re-checks the recipient rule, the address and the token digest;
   - renders the message and sends it through Django's email backend (SMTP with a 10-second timeout when deployed).
5. **Finish:** a conditional update keyed on `id` **and** `claim_token` records the outcome, so a slow worker whose lease expired cannot overwrite the result of the worker that re-claimed the message.
The same sweep also covers retries whose backoff has elapsed and attempts abandoned by a dead worker (expired lease). Two sweeps running at once are safe: claims use `SKIP LOCKED`.

Celery is configured with `acks_late`, `reject_on_worker_lost`, prefetch 1 and no result backend. The sweep task takes no arguments, so no message data passes through Redis.

## Delivery guarantees

- **Durable:** a message exists as soon as the request's transaction commits. Losing Redis, the worker or the SMTP server does not lose it.
- **At least once, within the attempt limit:** while SMTP is unavailable, a message stays `pending` and is retried with backoff until it is sent, fails permanently, runs out of attempts or its link expires.
- **Possible duplicate:** if a worker dies, or loses its database connection, after the SMTP server accepted a message but before `sent` is recorded, the lease expires and the message is sent again. The recipient may receive two identical, valid emails. This is the deliberate trade-off: an authentication email must not be silently lost.
- **Never stale:** a message is never sent after its link lifetime or after the account state that the link was issued for has changed.
- **Ordering:** none between messages.

## Operators

- `python manage.py email_outbox list [--state failed] [--kind …] [--since …]` lists messages without bodies or tokens. The recipient address is masked by default; `--show-recipient` reveals it, for operators handling a support case.
- `python manage.py email_outbox show <id>` shows one message's state, attempts, last error class and timestamps.
- `python manage.py email_outbox retry <id>` re-queues a `failed` message once the cause is fixed. It is refused for every other state.
- **Logs:** each attempt logs one structured line at INFO (sent, superseded, expired) or WARNING (retry scheduled, failed), with `message_id`, `kind`, `attempt`, `state` and `error_class`. Alerting on `failed` (Package 7 monitoring) can key on the WARNING lines or on `email_outbox list --state failed`.
- **Credentials:** SMTP credentials stay in settings from the environment and are never logged. Exception messages from the SMTP library are not logged or stored, only the class and code.

## Retention

Rows stay after delivery as the operational record. A retention period and purge job are a later decision (privacy and retention policy, D-058); recorded as IMP-063.
