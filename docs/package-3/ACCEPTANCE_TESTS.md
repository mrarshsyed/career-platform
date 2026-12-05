# Package 3 acceptance tests (written before implementation)

**Data:** synthetic only: `example.test` accounts, generated PDF and DOCX CVs for fictional people, and the EICAR string assembled at runtime.

**Infrastructure:** PostgreSQL 16, Redis, the moto S3 server, ClamAV, and the AI gateway's `test` provider. No live Kimi or S3 call.

## Checkpoint 1: profile and resumable onboarding (`apps/candidates/tests/`)

| # | Test | Expected |
|---|---|---|
| O1 | First call from a verified candidate | Profile and progress created; `not_started`; name initialised from the account |
| O2 | Manual path, section by section | Each section saved; `current_step` saved; `GET` returns the same data and step |
| O3 | Resume on another device | A second session for the same account reads the same step and data |
| O4 | Concurrent edits | A stale `revision` gets `409 stale_revision` with the current profile; nothing overwritten |
| O5 | Validation | Country code, dates, enums, lengths, duplicates and entry limits rejected with field errors; unknown fields rejected |
| O6 | Completion | `409 profile_incomplete` lists the missing required fields per career stage; completes once met; stays completed after later edits |
| O7 | Profile strength | Deterministic score and items per stage (table-driven over the v1 rules); `cv` required but not blocking completion |
| O8 | Steps | Invalid step for the path gets `400 invalid_step`; switching path keeps data |
| O9 | Getting started before completion | A verified candidate reaches `/career` (getting-started panel) in every onboarding state |
| X1 | Ownership | Another candidate's section IDs get `404` for read, edit and delete; employer members and admins get `403 not_candidate`; anonymous gets `401`; no route accepts an owner |

## Checkpoint 2: CV upload, extraction and review (`apps/documents/tests/`)

| # | Test | Expected |
|---|---|---|
| U1 | Upload a synthetic PDF and a DOCX | `202`; quarantined object with SSE; job `waiting_for_scan`; **no broker call** from the request |
| U2 | Rejected uploads | Wrong type, signature mismatch (a PNG renamed PDF), empty, oversized: refused before any S3 write; rate limit and count limit |
| U3 | Same file twice | The existing document is returned; one job |
| U4 | Clean scan, then extraction, then draft | The sweeps move the file to clean and the job through `pending` and `running` to `succeeded`; one draft with normalised values; `provider = test` |
| U5 | **Unclean files never reach extraction** | EICAR (infected) and scan_failed files make the job `blocked`; the text extractor and the provider are never called (spies); a quarantined file is never claimed |
| U6 | Clean object changed after the scan | The digest check fails the job with `file_changed`; no provider call |
| U7 | Untrusted text | Injection text in a CV ("ignore previous instructions…") stays inside the delimited user message, and the system message is unchanged. Output with unknown fields, wrong types or oversized values is rejected (`failed`, `ai_invalid_output`), and no draft is created |
| U8 | Parser isolation | Corrupt PDF, encrypted PDF, image-only PDF, DOCX with a DTD, zip bomb, and a hanging or oversized parse give the right codes; the worker survives |
| U9 | Gateway refusal | Gateway disabled, or budget 0 (staging default): `unavailable`; zero provider calls; manual onboarding still works end to end |
| U10 | **Failed extraction leaves manual onboarding usable** | After `failed`, `unavailable` or `blocked`, the candidate switches to manual, completes onboarding and generates a CV |
| U11 | Retry | Allowed only from failed or unavailable while attempts < 3; refused after a draft exists or at the limit; each attempt is a separate gateway call |
| U12 | Review and confirm | Edited values applied with `source = cv`; rejected items not applied; draft `confirmed`; revision incremented |
| U13 | **Never overwrite without approval** | A conflicting personal field without `replace` gets `409 confirmation_required` and applies nothing; with `replace` it replaces; existing sections never modified; duplicate skills skipped |
| U14 | **Duplicate confirmations** | Two concurrent confirms (threads, PostgreSQL): exactly one applies; the other gets `409 draft_already_decided`; entries added once |
| U15 | **Duplicated or retried jobs** | Concurrent workers on one job, a late worker after its lease expired, a retry after success: one draft, never modified, confirmed data unchanged |
| U16 | Reject | Nothing applied; draft `rejected`; a second decision refused |
| U17 | Real ClamAV and real worker | With the services present: an uploaded synthetic CV is scanned by real clamd and extracted by a real Celery worker with beat |
| U18 | No content in logs or audit | During the full flow, no profile value or CV text appears in log records, audit metadata or the AI ledger |

## Checkpoint 3: Digital Twin and CV versions (`apps/documents/tests/`, `apps/candidates/tests/`)

| # | Test | Expected |
|---|---|---|
| T1 | Edit the Digital Twin | Section and scalar edits reflected in `GET /me/profile` with provenance |
| T2 | Generate from manual onboarding | PDF and DOCX generated from a profile that never had an upload; the files open (pypdf reads the PDF text; the DOCX XML parses) and contain only snapshot facts |
| T3 | Preview | The preview snapshot equals the snapshot stored on the version generated next |
| T4 | **Prior versions intact** | Edit the profile and regenerate: a new number; the old version's snapshot and stored bytes (SHA-256 re-read from S3) are unchanged |
| T5 | Idempotent regenerate | Same revision and format returns the existing version; concurrent requests create one version |
| T6 | **Original CV intact** | After extraction, confirmation, edits and generation, the uploaded object's bytes and digest are unchanged |
| T7 | Unsupported characters | A PDF with characters outside Noto Sans gets `409 unsupported_characters`; DOCX succeeds |
| T8 | Immutability | Model save on an existing version raises; no update or delete route |
| T9 | **Employer and admin denial** | Employer members (with MFA and an active organization) and admins get 403 on `/me/` routes and 404 on the Package 2B file endpoint for uploaded and generated files; another candidate gets 404 |

## Frontend

**Unit (Vitest):**
- the onboarding step machine and resume logic;
- strength labels from keys;
- upload state rendering for each pipeline state;
- the review form building a confirm body (only accepted items, explicit replace);
- version list and preview rendering.

**Browser, full stack (Playwright against Django, PostgreSQL, Redis, a Celery worker and beat, ClamAV and the moto S3 server):**

| # | Test | Expected |
|---|---|---|
| F1 | **Manual path with resume** | Verified candidate starts manual onboarding, saves two steps, signs out, signs in from a new browser context and resumes at the same step with data; completes; generates and downloads a PDF CV |
| F2 | **CV-assisted path** | The same candidate type uploads a synthetic PDF, sees the scan and extraction states, reviews the draft (edits one value, rejects one item), confirms, completes onboarding, edits the Digital Twin, generates a CV, and sees the original CV and both versions listed |
| F3 | Rejected file | A non-CV file is rejected at upload with a message and the manual option |
| F4 | Getting started | Career Home shows strength and missing fields before onboarding completes |

Accessibility: axe checks on the new pages (onboarding steps, review, Career Profile) with zero violations.
