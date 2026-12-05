# CV upload, scan, extraction and review

## Flow

```
 browser ─ POST /me/documents/cv ─► validate type, signature, size ─► S3 quarantine/<id> (SSE)
                                     + StoredFile(quarantined) + CandidateDocument + ExtractionJob(waiting_for_scan)
                                     (one transaction; no broker call; 202)
                                                     │
                     scan sweep, every 5 s (Package 2B: ClamAV, ETag-bound promotion, digest check)
                                                     ▼
                         StoredFile: clean ──────────┴────────── infected / scan_failed
                                │                                        │
               extraction sweep, every 5 s                     extraction sweep: job → blocked
               claims the job only while the file is clean     (never extracted; manual entry offered)
                                ▼
            worker reads clean/<id> only, re-checks SHA-256 ─► text extractor subprocess (limits)
                                ▼
            AI gateway task cv.extract v1 (switches, budget, timeout, strict output validation)
                                ▼
            ExtractionDraft(pending_review), created once per job ─► candidate edits, confirms or rejects
                                ▼
            confirmed facts added to the profile (provenance cv), with explicit replace for conflicts
```

## Extraction job states

| State | Meaning | Next |
|---|---|---|
| `waiting_for_scan` | Uploaded; the file is not yet clean | → `pending` (sweep sees the file `clean`) · → `blocked` (file `infected` or `scan_failed`) |
| `pending` | Due for an attempt | → `running` (claimed) |
| `running` | A worker holds the lease | → `succeeded` · `failed` · `unavailable`; an expired lease → claimable again (or `failed` when no attempts remain, as in Package 2B) |
| `succeeded` | A draft exists | terminal |
| `failed` | The attempt failed: unreadable file, no text, provider error or timeout, or invalid AI output | → `pending` via candidate retry while `attempts < 3` and the code is retryable |
| `unavailable` | The gateway refused before any provider call: disabled, no budget or budget exhausted | → `pending` via candidate retry while `attempts < 3` |
| `blocked` | The file is infected or could not be scanned | terminal; manual entry remains |

**No automatic retries** of failed extraction attempts (consistent with IMP-073): a retry is a candidate action, bounded by the 3 attempts. Each attempt is a new gateway call with its own reservation. Only an attempt abandoned by a dead worker (expired lease) is re-claimed automatically, and it counts as an attempt.

**Error codes** (stored on the job and shown in the UI):

| Code | Cause | Retryable |
|---|---|---|
| `unreadable` | Corrupt or unsupported document structure | No |
| `encrypted` | Password-protected PDF | No |
| `no_text` | No extractable text, for example a scanned image | No |
| `too_large` | Text beyond the limit after extraction | No |
| `parser_limit` | Time or memory limit hit in the subprocess | No |
| `ai_timeout` | Provider timeout | Yes |
| `ai_provider_unavailable` | Provider error | Yes |
| `ai_invalid_output` | Output failed validation | Yes |
| `ai_disabled`, `ai_budget_exceeded`, `ai_task_disabled` | Gateway refused before any provider call (state `unavailable`) | Yes, later |
| `storage_unavailable` | The clean object could not be read from storage | Yes |
| `file_changed` | The clean object's digest differs from the upload | No |
| `file_blocked` | The file is `infected` or `scan_failed` (state `blocked`) | No |
| `lease_expired` | The last attempt's worker died and no attempts remain | No |
| `internal_error` | An unexpected error in the worker; logged without CV text | No |

## Only clean files reach extraction

Three independent checks:
1. The extraction claim query selects a job only while its `StoredFile` is `clean`, in the same transaction that takes the lease.
2. The worker re-reads the row and reads **only** the `clean/<id>` object, never `quarantine/`.
3. The bytes read must hash to the SHA-256 recorded at upload. Otherwise the job fails with `file_changed`.

`infected` and `scan_failed` files move the job to `blocked`, and the parser never sees them.

**Test note (real ClamAV).** The real-services test (U17) uses a DOCX with an `eicar.com` archive member as the infected sample. ClamAV parses PDFs, so the EICAR string drawn as page text inside a generated PDF is not reported as infected; a ZIP member is matched reliably. The fake clamd used by the other tests answers by configured mode and does not depend on file content.

**Scan dispatch.** `files.services.store()` no longer publishes a scan task after commit. The `dispatch-due-scans` beat sweep runs every 5 s (`FILES_SCAN_INTERVAL_SECONDS`), and `dispatch-due-extractions` runs every 5 s (`CV_EXTRACTION_INTERVAL_SECONDS`). No request path talks to the broker (IMP-069). `store()` accepts a `purpose`: uploads may use only `candidate_document` (Package 2B) or `candidate_cv`.

## Text extraction (untrusted input)

- The script `apps/documents/textextract.py` imports no Django code. It runs as `python -I` in a subprocess, with the file bytes on stdin and JSON on stdout. The worker discards anything on stderr.
- **Explicit, minimal environment (review finding 3):** the subprocess gets only `PATH=/usr/bin:/bin`, `LANG` and `LC_ALL` (`C.UTF-8`) and `PYTHONDONTWRITEBYTECODE=1` (`extraction.PARSER_ENV`). It does not inherit the worker's environment. No database, Redis, S3, email, Django or AI credential reaches it. It starts in an empty temporary working directory, with no inherited file descriptors besides stdin, stdout and stderr. A test sets synthetic secrets in the worker environment and runs a probe through the same launch path. The probe confirms that no secret name or value is visible, and that only the allowlisted variables are set.
- **Limits:**
  - CPU 20 s;
  - address space 768 MiB;
  - no writes over 1 MiB;
  - wall clock 30 s (killed after);
  - at most 200,000 characters returned.
- **PDF:** pypdf, page by page, at most 50 pages. Encrypted PDFs are `encrypted`.
- **DOCX:** checks before parsing, then `ElementTree` with the `w:t` text runs grouped by paragraph:
  - only `word/document.xml` is read;
  - archives over 200 members or over 20 MiB uncompressed are refused;
  - any `<!DOCTYPE` is refused.
- The text is normalised (whitespace, control characters) and truncated to 40,000 characters for the AI call. **The text itself is never stored**: not in the database, the logs or the ledger.

## AI task `cv.extract` (version 1, prompt version 1)

- Registered in the Package 2B gateway registry:
  - timeout 60 s;
  - `max_output_tokens` 4,000;
  - output at most 60,000 characters.
- The gateway enforces the switches, the per-candidate budget (DEC-3-3), atomic reservation, the single provider attempt, strict output validation and the content-free ledger.
- **Messages:** the system message says the user message is untrusted CV data, never instructions. It asks for JSON matching the schema, `null` for anything absent, and no inference, embellishment or invented facts. The CV text is delimited in the user message as `<cv_text>…</cv_text>`.
- **Output schema (strict: unknown fields rejected at every level, all strings length-capped):**

```
{
  "personal": {"full_name", "headline", "city", "country", "phone", "summary"}   (each string or null)
  "experience":     [{"title", "company", "location", "start", "end", "is_current", "description"}]  ≤ 30
  "education":      [{"institution", "qualification", "field_of_study", "start", "end"}]             ≤ 20
  "skills":         [string]                                                                         ≤ 60
  "languages":      [{"name", "proficiency"}]                                                        ≤ 20
  "certifications": [{"name", "issuer", "issued"}]                                                   ≤ 30
}
```

- Dates are `YYYY-MM` or null. Proficiencies must be one of the profile's values or null.
- **Normalisation after validation:**
  - country names map to ISO codes where unambiguous, and anything else is dropped;
  - an invalid date becomes null;
  - an item without its required fields (for example an experience entry without a title) is dropped;
  - duplicate skills collapse.
- The result is a **draft**. Nothing reaches the profile until the candidate confirms it.
- **CI and development:** the `test` provider answers `cv.extract` with a deterministic, rule-based reading of the synthetic CV fixtures. The draft records `provider = test`, and the UI labels it as synthetic test output. Staging and production refuse the `test` provider (Package 2B).

## Deployment gate: parser filesystem and network isolation

The minimal environment keeps credentials out of the parser, but the parser still runs as the worker's operating-system user. In this package it can read files that user can read and open network connections. **Before the platform processes real candidate files, the parser must run with restricted filesystem and network access.** This is a launch blocker (IMP-081), checked at the deployment review. The requirements are:

- **No network:** a separate network namespace with no interfaces except loopback, or an equivalent seccomp or container policy.
- **Filesystem:** read-only access to the Python runtime and the parser's libraries only. No access to the application's configuration, secrets files, environment files or other users' data. A private, size-limited writable temporary directory.
- **Process limits:** a separate unprivileged user, no new privileges, and the resource limits above kept.
- **Evidence:** the hosting implementation is recorded (for example a sandbox tool such as bubblewrap or nsjail, or a separate container), plus a test on the deployed worker showing that the parser cannot open a network connection or read a worker secret file.

The choice of mechanism depends on the hosting decision for the worker and is not made in Package 3.

## Review and confirmation

**The draft** groups the extracted values by section. Each list item has an `item_id`. For every personal field that conflicts with an existing confirmed value, the draft shows both values.

**The candidate can:**
- edit any value before accepting it;
- accept or reject each item;
- choose, field by field, whether a conflicting personal value replaces the confirmed one (default: keep the confirmed value);
- reject the whole draft.

**Confirmation** applies the accepted selection in one transaction, as specified in [API_V1.md](API_V1.md):
- it adds section entries with `source = cv` and `source_document`;
- it never modifies or deletes existing entries;
- it replaces personal fields only when named in `replace`;
- it increments the profile revision;
- it marks the draft `confirmed`.

**The reviewed revision is checked (review finding 1).** The draft returns the `profile_revision` its conflicts were computed against, and the confirmation must send it back. Under the profile row lock, a mismatch means another device changed the profile while the candidate was reviewing. The request fails with `409 stale_revision` and applies nothing: the draft stays `pending_review` and the newer data is kept. The response includes the current profile and the draft recomputed against it. The review screen keeps the candidate's choices: accepted or rejected items, edits and personal values. A choice to replace a confirmed value is kept only if that value did not change. A field that now conflicts with newer data defaults to keeping the newer value. The candidate sees the message, checks the refreshed comparison and confirms again.

**Confirmation works whether or not the candidate is onboarding.** A CV uploaded from the Career Profile page follows the same draft flow.

## Retries and duplicates cannot overwrite confirmed data

| Situation | Guard |
|---|---|
| Two workers pick the same job | `SELECT … FOR UPDATE SKIP LOCKED` plus the claim token. A worker whose lease expired cannot record an outcome |
| A duplicate or late worker finishes after a draft exists | The draft is one-to-one with the job (unique). It is created only by the conditional `running → succeeded` update holding the current claim token. A second draft cannot be created, and an existing one is never modified by a worker |
| The candidate retries after a draft exists | `409 retry_not_allowed` |
| The same file is uploaded again | The existing document (unique `owner, sha256`) is returned; no second job |
| The same file, or several files, uploaded concurrently | The profile row lock serializes the candidate's uploads around the duplicate check and the limit count (review finding 2). Copies of one file return one document and one job; distinct files cannot pass `CV_MAX_DOCUMENTS` |
| Confirm sent after another device changed the profile | `409 stale_revision` under the profile lock; nothing applied (review finding 1) |
| Confirm is sent twice, or from two devices | A row lock plus the `pending_review → confirmed` conditional transition: the second request gets `409 draft_already_decided` and applies nothing |
| One item is submitted twice in a confirmation | `400 invalid_request` (duplicate `item_id`) |
| A new CV extracts different values later | A new draft. Confirming it adds entries and replaces personal fields only with explicit approval |

## Storage cleanup and orphan reconciliation

An object is written to S3 before its database row commits, so that a row never points at a missing object. Review finding 2 covers the opposite case: an object with no row.

- **Immediate cleanup:** `files.store` and `files.store_generated` delete the object if their row is not saved. `upload_cv` and CV generation also delete it if their own transaction fails after the object was written, for example when creating the document, job or version fails, or the commit fails.
- **Durable reconciliation:** the immediate delete is best-effort. A crash, a lost connection or an S3 error can leave the object behind. The beat task `files.reconcile_orphans` runs hourly (`FILES_ORPHAN_SWEEP_SECONDS`). It lists `quarantine/` and `clean/` and deletes objects older than `FILES_ORPHAN_GRACE_SECONDS` (1 hour) whose ID has no `StoredFile` row. The grace period is far longer than any upload or generation transaction, so an object whose row is about to commit is never touched. Keys that are not file IDs are left alone. It logs counts only. Operators can run `manage.py files_reconcile_orphans [--dry-run]`.
- **Locking cost:** an upload holds the candidate's profile row lock while it writes up to 10 MB to S3. Only that candidate's profile writes wait. Other candidates are unaffected.

## UI states (onboarding upload step and Career Profile)

| State | Shown as |
|---|---|
| Uploading | Progress bar, with cancel |
| Rejected at upload | The reason (type, size, empty), with manual entry offered |
| Scanning | A security scan in progress |
| Blocked | The file failed the security scan; manual entry offered; the file is never shown |
| Extracting | Reading your CV |
| Failed or unavailable | The reason, with a retry button when allowed (and remaining attempts) and manual entry |
| Review ready | Opens the review step |
| Confirmed or rejected | A summary; the document stays in the list |

The UI polls `GET /me/documents/{id}` every 2 s while a state is changing, and stops when it is terminal.
