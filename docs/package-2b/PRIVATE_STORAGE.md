# Checkpoint 2: private S3 storage and scanning

## Principles

- **Private storage:** the bucket is private. The application never makes an object public and never returns a permanent object URL.
- **Authorization:** checked on the server against the database for every retrieval, before any URL is issued.
- **Quarantine first:** every new file enters quarantine. Only a file whose scan returned **clean** can ever be retrieved.
- **Fail closed:** a failed scan, an unavailable scanner, missing storage configuration or any unexpected error leaves the file in quarantine and unretrievable.
- **Not exposed to the public API:** no upload endpoint in this package. Files enter only through the server-side service (`apps.files.services.store`), which later approved packages will call (Package 3 CV upload needs its own approval).

## Data model: `files.StoredFile`

| Field | Notes |
|---|---|
| `id` | UUID, also the object name. User-supplied names never become object keys |
| `owner_user` / `organization` | **Exactly one** is set (database check constraint). Candidate-owned or tenant-owned (D-023) |
| `purpose` | `candidate_document` (owner user) or `organization_document` (organization). Purpose and owner type must agree (database check constraint) |
| `original_name` | Display name only, sanitized (path components removed, control characters stripped, length capped) |
| `content_type` | One of the allowed types, confirmed by file signature |
| `size`, `sha256` | Computed by the service while uploading; the scanner re-verifies the digest |
| `state` | See below |
| `scan_attempts`, `next_scan_at`, `claim_token`, `lease_expires_at` | Scan scheduling and ownership, as in the outbox |
| `detection` | The scanner's signature name when infected |
| `last_error` | Error class only |
| `created_by`, `created_at`, `scanned_at` | |

**Object keys:** `quarantine/<id>` while waiting for a scan, `clean/<id>` after a clean result. A separate prefix lets Package 7 restrict IAM:
- the web role can put to `quarantine/*` and presign only `clean/*`;
- the worker role can read `quarantine/*` and write `clean/*`.

Every object is written with server-side encryption (`AES256` by default, or `aws:kms` with a configured key) and stored as `application/octet-stream`. Retrieval sets the real content type and `attachment` disposition on the presigned response only.

## Upload validation (service)

The service refuses the file (`FileRejected`) before anything is written to S3 when:
- the size is 0 or larger than `FILES_MAX_BYTES` (10 MiB by default);
- the declared type is not allowed: PDF, DOCX, PNG, JPEG or plain text;
- the leading bytes do not match the declared type's signature;
- the writer may not create a file for that owner:
  - the owner user is the writer;
  - for an organization, the writer is an active member of it, MFA-verified in the current session, with that organization active.

Background and administrative code can store files as the system (no writer), for example in tests and future server-generated documents.

## States

```
 store() ── validation passes ──► put quarantine/<id> ──► quarantined ── after commit: enqueue scan_file(id)
                                                               │
                         claim (row lock, SKIP LOCKED; due, or lease expired)
                                                               ▼
                                                           scanning
                 ┌──────────────────────┬──────────────────────┼──────────────────────────────┐
           clamd: OK              clamd: FOUND         scanner unavailable / error /     digest mismatch
           digest matches                              timeout, attempts < max           (object altered)
                 │                      │                      │                              │
   conditional copy to clean/,   delete quarantine      back to quarantined with             infected
   verify copy, delete quarantine object; record        backoff (next_scan_at)              (kept for
                 ▼                detection                    │                           investigation,
               clean                    ▼               attempts = max                     never served)
                                    infected                   ▼
                                                          scan_failed ── operator `files_rescan <id>` ──► quarantined
```

- Only `clean` files can be retrieved. `quarantined`, `scanning`, `infected` and `scan_failed` cannot.
- **Infected files:** the object is deleted, and the row stays as the record of the detection (audited).
- **Digest mismatch:** the object changed in quarantine. It is treated as infected (`detection = "digest_mismatch"`) and the object is kept in quarantine for investigation.
- **Scanner unavailable, error or timeout:** the file stays quarantined. Retries back off at 1, 2, 4, 8, 16 and then 30 minutes; after `max_attempts` (default 6) the file becomes `scan_failed`. It remains quarantined and unretrievable until an operator re-queues it.
- **Promotion is bound to the scanned object** (review finding 1 on PR #9):
  - The scanner's bytes come from one `GetObject`; the worker keeps that response's `ETag`.
  - The copy to `clean/` is a `CopyObject` with `CopySourceIfMatch` set to that ETag, so S3 refuses it (`412 PreconditionFailed`) if the quarantined object was replaced after it was read. Nothing is written.
  - The promoted copy is then read back and its SHA-256 compared with the digest recorded at upload, which the scan already verified. This catches a store that ignores copy conditions (moto, the local test S3, does) and an ETag collision (with SSE-S3 the ETag is an MD5). A mismatch deletes the copy.
  - Either failure is `source_changed`: the row returns to `quarantined` with backoff, no download URL is issued, and the next attempt reads the replaced bytes, which fail the upload digest (`infected`, `digest_mismatch`) and are never served.
- **Clean transition:** the copy to `clean/` succeeds before the quarantine object is deleted and before the row becomes `clean`. A crash between the steps leaves the row `scanning` with an expiring lease. The next attempt rescans the quarantine object if it still exists, or finishes the transition if only the clean copy remains and its digest matches. No partially scanned file is ever served.

## Scanner

- ClamAV `clamd` over TCP, using the `INSTREAM` command.
- The worker streams the quarantine object from S3 to clamd in chunks while computing SHA-256.
- Connect and read timeouts default to 5 s and 60 s.
- Results:
  - `stream: OK` is clean;
  - `stream: <signature> FOUND` is infected;
  - anything else is an error and is retried: `… ERROR` (including the size limit), malformed replies, refused connections and timeouts.
- `CLAMAV_HOST` unset means unavailable, and is retried and then fails closed.

## Retrieval contract

`POST /api/v1/files/{id}/download-url`. It uses POST because it issues a credential; CSRF is enforced like every write.

| Caller | Response |
|---|---|
| Not signed in | `401 not_authenticated` |
| Signed in, but not allowed to read this file, or the file does not exist | `404 not_found`, identical in both cases, so existence is not revealed |
| Allowed, file not `clean` | `409 file_unavailable`, with `state` in the details. The holder already knows the file exists |
| Allowed, file `clean` | `200 {"url": "<presigned GET for clean/<id>>", "expires_in": 60}` |
| Storage not configured | `503 storage_unavailable` |

**Who may read a file:**
- **Candidate-owned:** only the owner user. Platform administrators are not given access to candidate files in this package; support access needs its own audited design.
- **Organization-owned:**
  - active members of that organization;
  - in a session that is MFA-verified;
  - with that organization active (the 2A tenancy rules, re-validated on every request).
  - Role restrictions per purpose come with the features that use them.

**Audited:** `file.stored`, `file.scan_clean`, `file.scan_infected`, `file.scan_failed`, `file.rescan_requested` and `file.download_url_issued`, with the actor, organization and file purpose, never the file name or contents. Denied requests are not audited individually; the generic 404 keeps them indistinguishable.

## Operators

- `python manage.py files_scan_status [--state scan_failed]` lists files by state, showing IDs, purposes, attempts and last error class (no names).
- `python manage.py files_rescan <id>` re-queues a `scan_failed` file (audited).

## Limits

- No upload endpoint, no content parsing and no thumbnailing.
- Deletion, retention and lifecycle rules for the bucket (for example expiring abandoned quarantine objects) are Package 3/7 work, recorded in the register.
