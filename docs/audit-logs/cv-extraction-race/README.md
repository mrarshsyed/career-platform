# CV extraction: `advance_waiting()` race (Package 3 defect fix)

Base: `main` at `c92e984`. Synthetic CVs only. Local PostgreSQL 16 and Redis; ClamAV not running locally (its 4 real-service tests are skipped here and run in CI).

## Defect

`apps.documents.extraction.advance_waiting()` moved jobs from `waiting_for_scan` to `pending` with a filter across the stored-file join. Django emitted:

```sql
UPDATE documents_extractionjob SET state = 'pending', …
WHERE id IN (SELECT U0.id … WHERE U0.state = 'waiting_for_scan' AND U2.state = 'clean')
```

Under READ COMMITTED, an UPDATE that waits for a row lock re-checks only its own WHERE clause (`id IN …`) against the new row version, not the subquery's result. If another worker had meanwhile advanced and claimed the job (`running`, attempt 1), the waiting UPDATE reset it to `pending`, and it was claimed again. This was seen in CI on PR #17 as `test_concurrent_workers_produce_one_attempt_and_one_draft` failing (`2 != 1`, `claim_lost … attempt=1`).

## Fix

Select the candidate IDs (with the join), then `UPDATE … WHERE id IN (…) AND state = 'waiting_for_scan'` with no join. The state condition is now on the updated row and is re-evaluated after any lock wait. The blocked path already used a per-row conditional update; its return count now counts only rows actually changed.

## Evidence (`tests.log`)

| Step | Result |
|---|---|
| New regression test `test_advance_waiting_race` on unchanged `main` | **Fails**: the claimed job (attempt 1, same claim token) is reset to `pending` |
| Same test with the fix | **Passes**; 10 of 10 consecutive runs passed |
| Ruff, `makemigrations --check` | Clean |
| `apps.documents` and `apps.files` (whole extraction, scanning and concurrency suites) | **100 run, all passed** (4 skipped: ClamAV not running locally) |

The regression test holds the job row lock in one transaction, starts `advance_waiting()` in another, waits (via `pg_stat_activity`) until its UPDATE is blocked on that lock, then commits the claim and checks the job is still `running` with the same claim.
