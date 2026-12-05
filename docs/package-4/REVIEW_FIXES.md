# Independent review of PR #12: findings and fixes

Three findings, fixed on `milestone/package-4-career-intelligence`. Regression tests are in `backend/apps/careers/tests/test_review_fixes.py` and the two career Vitest files; each was run against the pre-fix code and failed there (see `../audit-logs/package-4/review-fixes.md`).

## 1. Production fixture gate (backend)

**Finding:** only the UI labelled the fixture catalogue; nothing stopped `fixture-roles-v1` from driving recommendations in production.

**Fix:**
- `CAREER_FIXTURE_CATALOGUE_ALLOWED = DJANGO_ENV != "production"` in `config/settings.py`. There is no environment variable, so a deployment cannot switch it on.
- `analysis.catalogue()` raises `CatalogueUnavailable` where the catalogue is not allowed, so the JSON is never loaded in production.
- Production analysis responses:
  - **Kept, unchanged:** the level estimate, strengths, missing information, and the profile-only actions (`complete-setup`, `missing-*`).
  - **Paths:** `status: "unavailable"` and `reason: "no_approved_catalogue"`, with no items and no unmatched targets.
  - **Catalogue field:** `catalogue.available` is false and `catalogue.id` is null, with a notice saying why.
  - **Removed:** path-derived actions (`list-*`, `confirm-*`, `build-*`, `add-*`).
- The Agent context sends `"paths": "unavailable: no approved role catalogue"` and no role titles. Outside production, path titles are sent labelled as test fixture data.
- In production, the UI shows *Career paths are not available yet* with the notice, and no fixture label.

**Tests:** `FixtureGateTests` covers:
- outside production: available and labelled;
- production: explicitly unavailable, with nothing fixture-derived in the response and the catalogue loader never called;
- profile-only analysis preserved;
- loader refusal;
- Agent context without paths, and with labelled paths outside production.

The Vitest tests cover the Grow and Career Home unavailable states.

## 2. `met` only with saved evidence

**Finding:** a skill listed without a level was `met` even when the role set a minimum, and any education entry with a qualification was `met`, whatever the requirement said.

**Fix:**
- **New statuses:**
  - `level_unconfirmed`: a skill listed without a level while the role sets a minimum. It gets its own *Add your X level* action.
  - `unconfirmed`: education with too little detail to compare (no recognisable level, or a degree with no field). It gets an *Add detail to your education* action.
  - `not_matched`: education that differs from the requirement (a level it does not accept, or another field). It is shown as a gap, with no action.
- **Education requirements in the fixture catalogue** now state `accepted_levels` and `fields`.
- **Matching:**
  - the level is read from the qualification text;
  - the field comes from the field of study, or from the qualification text when no field is given;
  - with several education entries, the best result wins and only those entries are cited.
- **UI:** a new *Not yet confirmed* group. `not_matched` appears under *Gaps to build*.
- **Contract:** `API_V1.md` and `ANALYSIS.md` updated, plus the frontend types.

**Tests:** `RequirementEvidenceTests` covers:
- skills: missing level with a minimum, level at the minimum, and no minimum;
- education matched by level and field, including a field written in the qualification;
- another field, a level below the requirement, and bootcamp acceptance;
- three kinds of missing detail;
- the confirm action, best-entry citation, and no education.

The Vitest tests check that unconfirmed items never appear under *Met*.

## 3. One snapshot, released before the provider call

**Findings:**
- The Agent read the profile three times: for the analysis, the context, and the labels after the answer.
- It returned the revision of a profile object read earlier in the request.
- An edit could therefore produce labels or a revision that differed from what the provider saw.
- The UI replaced the observed revision with the one carried by each answer.

**Fix:**
- `analysis.capture(profile)` reads the profile row with `SELECT … FOR UPDATE` and then its entries, inside one short transaction. Every profile write takes the same lock first (`candidates.services.lock_profile`), so no edit can commit between the row and the entries. The lock is released when `capture` returns.
- `analyse()` and `agent.ask()` work only from that snapshot. In `ask()`, the analysis, the context, the citation labels and `profile_revision` all come from the same snapshot, and the provider is called after the lock is released.
- Nothing is written after the answer, so an in-flight answer cannot overwrite profile data.
- The UI keeps the maximum revision it has observed, from focus checks and from answers. A late answer from an older revision never moves it backwards and is marked stale.

**Tests:**
- `SnapshotConsistencyTests`: a stale profile object never supplies the revision or the labels.
- `ProviderRaceTests` uses real transactions and a second connection:
  - An edit of a cited fact *while the test provider is answering* commits without waiting. The answer keeps the snapshot's label and revision, and the database holds the newer revision.
  - An edit attempted in the middle of a snapshot waits for the lock, and succeeds once the snapshot is taken.
- Vitest: an answer that arrives after a newer revision was observed stays marked stale.
