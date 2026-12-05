# Package 5B: Candidate Job Discovery and Applications (design record)

Written and committed **before implementation**. Base: `main` at `c7be8f1` (Package 5A merge, PR #13). Branch: `milestone/package-5b-candidate-applications`.

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Endpoints, payloads, error codes |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Permissions and the tests written before implementation |
| [REQUIREMENTS_PROPOSAL.md](REQUIREMENTS_PROPOSAL.md) | Proposed structured job-requirements contract: **owner decision needed before the employer job form changes** |

## Scope (as approved)

1. **Explainable comparisons** on Opportunities between the candidate's saved profile and each job's *stated* requirements, with supporting facts and missing information. No scores, probabilities, inferred hard requirements or AI calls.
2. **Manual applications** to visible jobs with an explicit review step that shows exactly what is shared; the submission is stored as an immutable snapshot; duplicates (including simultaneous ones) prevented by the database; submission ordered against job close and verification revocation.
3. **Candidates view and withdraw** their own applications. Submission and withdrawal are audited without profile contents.

**Not in scope:** the employer applicant pipeline, statuses beyond submitted/withdrawn and internal notes (Package 5C); notifications and email; CV file attachments; skill or experience requirements on jobs (see below); public registration (stays closed, D-062).

## What 5A jobs state, and what can be compared

5A jobs carry **no structured skill, experience, education or language requirements**: only title, free-text description, employment type, workplace type, location and an optional salary range. Reading requirements out of the description would be inference, which the approval forbids. So 5B compares only the structured conditions the employer actually stated, against the candidate's saved preferences. A contract for real requirements is proposed in [REQUIREMENTS_PROPOSAL.md](REQUIREMENTS_PROPOSAL.md); **the employer job form is not changed until the owner approves it.**

## Comparison rules (`comparison-v1`, deterministic, computed on read)

Each visible job gets a list of aspects. Every aspect has a `status`, the job's stated value, the profile facts it used (field and saved value), and a sentence. Nothing is aggregated into a score, rank or percentage, and the job list stays ordered by publication time.

| Aspect | Job value | Profile facts | Statuses |
|---|---|---|---|
| `employment_type` | employment type | `employment_types` | `matches_preference`, `differs_from_preference`, `no_preference_saved` |
| `workplace_type` | workplace type | `work_arrangements` | `matches_preference`, `differs_from_preference`, `no_preference_saved` |
| `location` | city, country, workplace type | `country`, `city`, `preferred_locations`, `willing_to_relocate` | `remote_eligibility_unspecified` (the job is remote: the sentence gives the employer's listed location and says that where candidates may work from is not stated, so eligibility is unspecified; no claim that no move is needed, review fix 3), `in_preferred_locations` (city or country name matches a saved preferred location, case-insensitive whole value), `same_country`, `different_country` (sentence states the relocation answer, or that none is saved), `no_location_saved` |
| `salary` | salary range, currency, period | `salary_min`, `salary_currency`, `salary_period` | `meets_expectation` (job maximum, or minimum when no maximum, ≥ saved minimum), `below_expectation`, `not_comparable` (different currency or period; no conversion), `not_stated` (job gives no salary), `no_expectation_saved` |
| `title` | job title | `desired_roles`, `target_role` | `among_your_targets` (a saved role equals the title, case-insensitive), `not_among_your_targets`, `no_targets_saved` |
| `requirements` | — | — | always `not_stated`: "This job does not list structured skill or experience requirements, so your skills and experience were not compared." |

`missing_information` lists the profile fields whose absence produced a `no_…_saved` status, each with a link to the profile screen. Salary expectations are compared only for the candidate's own view and are never shared with employers.

## Applications

**Model** (`applications.0001_initial`, new app `apps.applications`):

| Field | Notes |
|---|---|
| `id` | UUID |
| `job` | FK `jobs.Job`, `PROTECT` |
| `candidate` | FK user, `PROTECT` |
| `status` | `submitted` / `withdrawn` |
| `snapshot` | JSON: exactly what was shared (below) |
| `job_snapshot` | JSON: title, organization name, location, employment and workplace type at submission, so the candidate's record survives the job closing |
| `profile_revision` | the profile revision the candidate reviewed |
| `submitted_at`, `withdrawn_at`, `updated_at` | |

**Duplicates:** `UniqueConstraint(job, candidate)`. One application per candidate per job, ever; a concurrent second request fails on the constraint and returns `409 already_applied`. **Re-applying after withdrawal is not allowed in 5B** (DEC-5B-2).

**Immutability:** `job`, `candidate`, `snapshot`, `job_snapshot`, `profile_revision` and `submitted_at` cannot change after insert: a model guard plus a PostgreSQL `BEFORE UPDATE` trigger (`applications.0002`), like the audit table. Only `status`, `withdrawn_at` and `updated_at` change, and only submitted → withdrawn (a `CHECK` constraint ties `withdrawn_at` to the status).

**Shared data (`application-snapshot-v1`):** contact (full name, account email, phone, city, country), headline, summary, experience, education, skills, languages, certifications (each without internal IDs, sources or timestamps), and the optional cover note (≤ 2,000 characters). **Not shared:** salary expectation, job-search status, notice period, relocation answer, desired and target roles, career direction, analysis, CV files.

**Review step:** `GET /jobs/<id>/application-preview` returns the snapshot built by the same function that builds the stored one, with the profile revision and the job revision shown. Submission sends both revisions and `confirm: true`. If the employer edited the job since the preview, it is refused with `409 job_changed`; if the profile changed, with `409 stale_revision`. Either way nothing is stored, and the review page reloads the job and the shared data, keeps the cover note and clears the confirmation, so the candidate reviews and confirms again (review fix 1). Within the submit transaction the profile row is locked, so the stored snapshot matches the reviewed revision.

**Ordering against close, revocation and moderation (DEC-5B-3; moderation holds added in Package 6D, DEC-6D-6):** the submit transaction takes `FOR SHARE` locks on the job row and its organization row, then `FOR UPDATE` on the candidate's profile row. Only when all three locks are held does it read the clock and re-run the 5A `visible()` query with that time, then compare the job and profile revisions (review fix 2). Closing a job and verifying or revoking an organization take `FOR UPDATE` on those rows (5A), so they conflict with the share locks:

- if the close or revocation commits first, the submission sees the job as not visible and gets `404 not_found` (the same answer as for any job that is not visible);
- if the submission holds its locks first, the close or revocation waits for it to commit, and the application stands (it was made while the job was visible);
- expiry is evaluated at that moment, after every lock is held: `expires_at > now`, and `submitted_at` is that same `now`. Time spent waiting for a lock (for example a profile save in another tab) counts against the closing date, so a submission that waits past it is refused with `404` and nothing is stored.

Applications already submitted are not changed by a later close, expiry or revocation.

**Withdrawal:** the owner only, from `submitted`; status and `withdrawn_at` are set and the audit event written in one transaction. Allowed whatever the job's state.

**Audit:** `application.submitted` and `application.withdrawn` with actor (candidate), organization (the job's) and metadata `application_id`, `job_id`, `profile_revision`, `status` only. `application_id` is added to the audit allow-list.

## Decisions taken in this record (flagged for review)

| # | Decision |
|---|---|
| DEC-5B-1 | Compare only stated structured conditions; no skill or experience comparison until the requirements contract is approved |
| DEC-5B-2 | One application per candidate per job, ever; no re-apply after withdrawal |
| DEC-5B-3 | Share locks on job and organization at submission; close, revocation and expiry ordered as above |
| DEC-5B-4 | The shared data set above; preferences, salary expectation and CV files are never shared |
| DEC-5B-5 | Only the candidate's full name is required to apply; empty sections are shown as empty in the review |

## Screens (existing navigation items)

| Route | Content |
|---|---|
| `/career/opportunities` | Jobs with their comparison aspects |
| `/career/opportunities/<id>` | Comparison with facts and missing information; *Apply* or the existing application |
| `/career/opportunities/<id>/apply` | Review: every shared item, optional cover note, confirmation, submit |
| `/career/applications` | Own applications with status; withdraw with confirmation |
| `/career/applications/<id>` | The submitted snapshot |

No background task, AI call or new dependency.

## Implementation status

| Area | Status |
|---|---|
| Comparison | **Implemented:** `apps/jobs/comparison.py` (`comparison-v1`), on `/jobs` list and detail for the caller only; shown per aspect with facts and missing information on `/career/opportunities` and the job detail. No score, rank, probability, inferred requirement or AI call |
| Applications | **Implemented:** `apps/applications` (review preview, submit with confirmation and reviewed revision, own list and detail, withdraw); `/career/opportunities/<id>/apply`, `/career/applications`, `/career/applications/<id>` |
| Snapshot immutability | **Implemented** twice: the model refuses saves to anything but status and withdrawal time, and a PostgreSQL trigger (`applications.0002`) rejects updates to the snapshot, job, candidate, revision and submission time and any status change other than submitted to withdrawn |
| Duplicates | **Implemented:** unique constraint on (job, candidate); a concurrent loser's `IntegrityError` becomes `409 already_applied` |
| Ordering with close and revocation | **Implemented** as DEC-5B-3 and tested with real concurrent transactions; expiry read after all locks (review fix 2) |
| Review binding | **Implemented:** the confirmation is bound to the reviewed profile and job revisions (`stale_revision`, `job_changed`; review fix 1) |
| Audit | **Implemented:** `application.submitted`, `application.withdrawn`; identifiers, revision and status only |
| Migrations | `applications.0001_initial`, `applications.0002_immutable_snapshot_trigger`. No change to 5A tables |
| Simulated | Nothing. Synthetic data in tests only |
| Structured requirements, employer applicant pipeline (5C), notifications, CV attachments | **Missing (not in scope)**; requirements contract proposed in `REQUIREMENTS_PROPOSAL.md`, awaiting the owner |

## Limitations

- Requirements are always *not stated* until the owner approves a requirements contract (IMP-091).
- Title comparison is exact, case-insensitive matching against desired roles and the target role; related titles are not recognized (deliberately: no inference).
- Salary is compared only when currency and period match; there is no conversion.
- One application per job, ever; no re-apply after withdrawal (DEC-5B-2, IMP-092).
- No notifications on submit or withdraw; the employer side is Package 5C.
- The candidate's application list returns the newest 200 without pagination.
- Snapshots have no retention or erasure path yet (IMP-093).
- Public registration remains closed (D-062); the browser test registers through the development environment only, as in earlier packages.
