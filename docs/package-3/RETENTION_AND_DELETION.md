# Retention and deletion

**Retention periods are an open owner decision** (IMP-063, D-058). This package implements no purge job and no deletion endpoint. It records how retention and deletion **will apply** across every store, and it shapes the data model so the policy can be implemented without data migrations.

## What is stored, and where

| Record | Store | Contains personal data | Lifecycle in this package |
|---|---|---|---|
| `CandidateProfile` and sections | PostgreSQL | Yes | Kept while the account exists; the candidate edits or removes entries at any time (`DELETE /me/profile/{section}/{id}` removes the row) |
| `OnboardingProgress` | PostgreSQL | No (steps only) | Kept with the profile |
| `CandidateDocument` (uploaded CV metadata) | PostgreSQL | Original filename | Kept until the deletion policy is implemented |
| Uploaded CV bytes | S3 `quarantine/` then `clean/` (SSE) | Yes | Kept until the deletion policy is implemented. Infected files are deleted at scan (Package 2B) |
| `ExtractionJob` | PostgreSQL | No (states, codes) | Kept with the document |
| `ExtractionDraft.data` | PostgreSQL | Yes (extracted CV facts) | Kept after decision until the deletion policy is implemented |
| Extracted CV text | Worker memory only | Yes | **Never stored** in the database, logs, ledger or S3 |
| `CvVersion` (snapshot) | PostgreSQL | Yes | Immutable; kept until the deletion policy is implemented |
| Generated CV bytes | S3 `clean/` (SSE) | Yes | As the version |
| AI ledger (`GatewayRequest`) | PostgreSQL | No (task, tokens, states) | Package 2B; IMP-063 |
| Audit events | PostgreSQL | IDs only | Append-only; IMP-063 |
| Logs | Process output | IDs and codes only | No names, emails, CV text or profile values |

## Proposed policy, for owner decision (not implemented)

1. **Candidate deletes an uploaded CV:**
   - the original's S3 object is deleted first, then the `StoredFile`, `CandidateDocument`, `ExtractionJob` and `ExtractionDraft` rows;
   - confirmed profile entries that came from it stay, because they are the candidate's confirmed facts, with `source_document` set to null;
   - an audit event records the deletion by ID.
2. **Candidate deletes a generated version:** the S3 object, then the row. Other versions are unaffected, and version numbers are never reused.
3. **Decided drafts:** `data` purged after a fixed period (proposed: 90 days after confirmation or rejection). The decision summary, which holds no CV text, stays.
4. **Account deletion (Package 6 privacy requests):**
   - a service deletes every S3 object owned by the candidate (uploaded and generated) **before** the rows;
   - then the profile, sections, documents, jobs, drafts and versions;
   - the `PROTECT` foreign keys from documents and versions to `StoredFile` make a plain row cascade fail instead of orphaning S3 objects;
   - AI ledger and audit rows keep only IDs.
5. **Unreferenced objects (implemented, review finding 2):** an object can be left without a row when a generation or upload transaction fails after the S3 write. The caller deletes it at once. If that delete fails, the hourly `files.reconcile_orphans` sweep deletes `clean/` and `quarantine/` objects older than one hour that have no `StoredFile` row ([CV_PIPELINE.md](CV_PIPELINE.md#storage-cleanup-and-orphan-reconciliation)). This is cleanup of objects that never had a committed record, not a retention period. Retention periods for real records remain a separate decision (IMP-063).
6. **Backups:** deleted data expires from encrypted backups on the backup rotation (Package 7). Restores re-apply recorded deletions.
7. **Applications (Package 5):** submitted CV snapshots belong to the application record under the employer's lawful retention, separate from the candidate's own versions.

## Safeguards already in this package

- `PROTECT` from `CandidateDocument` and `CvVersion` to `StoredFile`, so rows cannot disappear while S3 objects remain.
- Extracted text is never persisted.
- Audit and logs carry no profile content.
- A test asserts that no profile value or CV text appears in log records or audit metadata during the full flow.
