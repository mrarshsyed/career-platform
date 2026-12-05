# Independent review fixes (PR #15)

Base: `09924bb`. No migration change, no new dependency. Employer verification-revocation behaviour is unchanged (DEC-5C-3 remains pending separate approval).

| # | Finding | Fix | Regression tests |
|---|---|---|---|
| 1 | The applicant detail returned the **oldest** 200 notes, so once an application had more than 200 notes, a newly added note did not appear | The detail returns the **newest** 200 notes, ordered oldest to newest within that set, plus `older_notes_omitted`. The screen shows *Showing the newest 200 notes. N older notes are not shown.* when the count is above zero. Notes stay employer-only: candidate routes neither query nor return them | Backend `NoteLimitTests.test_201st_note_is_visible_and_omission_reported`: 200 notes exist, the 201st is added through the API; it is the last of 200 returned notes, `Old note 0` is omitted, the order is chronological, `older_notes_omitted` is 1, and the candidate's response has neither field. Vitest: *keeps a note added after 200 others visible and says older notes are omitted* |
| 2 | The documentation said `applications.0003_pipeline` was reversible while no row had a 5C status. Reversing it drops the notes table and loses every note, even when all statuses are 5B-compatible | The migration docstring and `README.md` (*Rollback*) now say reversing is not a supported rollback, list what it destroys, and point operators to the pre-migration `backup-db.sh` / `restore-db.sh` procedure in `docs/infrastructure/STAGING.md` | Documentation only |

The backend test for finding 1 was run against the reviewed view code (fix stashed): it failed with `'Old note 199' != 'Note 201, just added.'`, which is the reported defect. It passes with the fix. Evidence: `docs/audit-logs/package-5c/review-fixes-backend-tests.log` (that failing run, then Ruff and `makemigrations --check` clean and `apps.applications`, `apps.jobs`, `apps.audit`: 91 of 91 passed) and `review-fixes-frontend-checks.log` (Prettier, ESLint, types clean; Vitest 379 of 379).

API change: `older_notes_omitted` is a new field on the employer application detail; `notes` now holds the newest 200 instead of the oldest 200.
