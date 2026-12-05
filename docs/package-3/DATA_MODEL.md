# Data model

Two new Django apps:
- `apps.candidates`: the profile, its sections and onboarding progress;
- `apps.documents`: uploaded CVs, extraction jobs and drafts, and generated CV versions.

Files themselves stay in `apps.files` (Package 2B).

**Conventions:**
- UUID primary keys, UTC timestamps, foreign keys with explicit `on_delete`.
- Month precision for career dates (stored as the first day of the month).
- Free text bounded in length.
- Choice fields with fixed values.

**Private by default:** there is no visibility setting in this package. Every row is reachable only by its candidate (see [PERMISSIONS.md](PERMISSIONS.md)).

## `apps.candidates`

### `CandidateProfile`: the Digital Twin root (one per candidate)

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `user` | one-to-one → `identity.User` | `CASCADE`; unique |
| `full_name` | text ≤ 150 | Initialised from the account name |
| `headline` | text ≤ 160 | Optional |
| `city` | text ≤ 100 | |
| `country` | ISO 3166-1 alpha-2 | Validated against a fixed code list |
| `phone` | text ≤ 32 | Optional; digits, spaces, `+ ( ) -` |
| `career_stage` | `graduate` · `experienced` · `career_changer` · `returner` | D-029; empty until chosen |
| `summary` | text ≤ 2000 | Optional |
| `job_search_status` | `actively_looking` · `open_to_opportunities` · `not_looking` | Optional |
| `desired_roles` | array of text ≤ 100, at most 10 | |
| `preferred_locations` | array of text ≤ 100, at most 10 | |
| `work_arrangements` | subset of `onsite` · `hybrid` · `remote` | |
| `employment_types` | subset of `full_time` · `part_time` · `contract` · `internship` | |
| `salary_min` | decimal(12,2) ≥ 0 | Optional |
| `salary_currency` | ISO 4217 | Required when `salary_min` is set |
| `salary_period` | `annual` · `monthly` | Required when `salary_min` is set |
| `notice_period` | `immediate` · `one_week` · `two_weeks` · `one_month` · `two_months` · `three_months_or_more` | Optional |
| `willing_to_relocate` | boolean, nullable | |
| `career_direction` | `grow_current` · `move_senior` · `change_direction` · `leadership` · `unsure` | Optional |
| `target_role` | text ≤ 100 | |
| `revision` | positive integer | Incremented by every confirmed change to the profile or its sections; used for optimistic concurrency and recorded on CV versions |
| `created_at`, `updated_at` | timestamps | |

**Deliberately not collected:**
- date of birth, nationality and photo, which the design reference shows;
- the account email, which is already on the account and never copied.

The first three are not job-relevant at this stage, risk protected-trait proxies (AI_STRATEGY, BUSINESS_RULES), and need legal review before collection. Recorded in the IMP register.

### Sections (candidate-confirmed facts)

Every section row carries provenance (D-036):
- `source`: `manual` (self-declared) or `cv` (extracted from an uploaded CV and confirmed by the candidate);
- `source_document`: for `cv`, the uploaded CV it came from (`SET_NULL`);
- `created_at` and `updated_at`.

| Model | Fields | Constraints |
|---|---|---|
| `Experience` | `title` ≤ 120, `company` ≤ 120, `location` ≤ 100, `start_month`, `end_month` (null), `is_current`, `description` ≤ 4000, `position` | Current means no end date; end not before start; at most 50 per profile |
| `Education` | `institution` ≤ 150, `qualification` ≤ 120, `field_of_study` ≤ 120, `start_month` (null), `end_month` (null), `description` ≤ 2000, `position` | End not before start; at most 30 |
| `Skill` | `name` ≤ 80, `proficiency` (`beginner` · `intermediate` · `advanced` · `expert`, null) | Unique per profile, case-insensitive; at most 100 |
| `Language` | `name` ≤ 60, `proficiency` (`elementary` · `limited_working` · `professional_working` · `full_professional` · `native`, null) | Unique per profile, case-insensitive; at most 20 |
| `Certification` | `name` ≤ 150, `issuer` ≤ 150, `issued_month` (null), `expires_month` (null) | Expiry not before issue; at most 50 |

### `OnboardingProgress` (one per profile)

| Field | Notes |
|---|---|
| `state` | `not_started` · `in_progress` · `completed` ([ONBOARDING.md](ONBOARDING.md)) |
| `path` | null · `cv` · `manual` |
| `current_step` | One of the steps for the path; resumed exactly |
| `completed_steps` | Array of steps |
| `started_at`, `completed_at`, `updated_at` | |

## `apps.documents`

### `CandidateDocument`: an uploaded original CV (immutable)

| Field | Notes |
|---|---|
| `id` | UUID |
| `owner` | → `identity.User` (`CASCADE`) |
| `stored_file` | one-to-one → `files.StoredFile` (`PROTECT`), purpose `candidate_cv` |
| `original_name` | Sanitized, display only |
| `content_type` | `application/pdf` or DOCX |
| `sha256`, `size` | Copied from the stored file |
| `created_at` | |

- **Unique** `(owner, sha256)`: uploading the same file again returns the existing document instead of a duplicate.
- The original bytes are never modified; extraction reads them and writes elsewhere.
- The scan state is read from the stored file and never duplicated.

### `ExtractionJob` (one per uploaded CV)

| Field | Notes |
|---|---|
| `document` | one-to-one → `CandidateDocument` (`CASCADE`). **Unique**, so there is at most one job per CV |
| `state` | `waiting_for_scan` · `pending` · `running` · `succeeded` · `failed` · `unavailable` · `blocked` ([CV_PIPELINE.md](CV_PIPELINE.md)) |
| `attempts`, `max_attempts` | Check `attempts <= max_attempts`; max is 3 |
| `next_attempt_at`, `claim_token`, `lease_expires_at` | Claim with `SKIP LOCKED`, lease and claim token, as in the Package 2B outbox |
| `error_code` | Short code only, never CV text |
| `gateway_request` | → `ai.GatewayRequest` (`SET_NULL`): the ledger entry of the successful call |
| `created_at`, `finished_at` | |

### `ExtractionDraft` (at most one per job)

| Field | Notes |
|---|---|
| `job` | one-to-one → `ExtractionJob`. **Unique**: a retried or duplicated job can never create a second draft |
| `profile` | → `CandidateProfile` |
| `state` | `pending_review` · `confirmed` · `rejected` |
| `data` | The validated, normalised output. Every list item has a stable `item_id` assigned when the draft is created |
| `provider`, `model`, `prompt_version` | Provenance. The UI labels drafts from the `test` provider as synthetic |
| `decision` | On confirmation: counts applied per section, the item IDs accepted and the fields replaced. No CV text |
| `created_at`, `decided_at` | |

### `CvVersion`: a generated CV (immutable)

| Field | Notes |
|---|---|
| `id` | UUID |
| `profile` | → `CandidateProfile` (`CASCADE`) |
| `number` | **Unique** per profile; assigned under a row lock on the profile |
| `format` | `pdf` · `docx` |
| `template_version` | `basic-v1` |
| `profile_revision` | The profile revision whose confirmed facts were used |
| `snapshot` | The exact confirmed facts rendered (JSON). Immutable |
| `stored_file` | one-to-one → `files.StoredFile` (`PROTECT`), purpose `candidate_generated_cv` |
| `sha256`, `size`, `created_at` | |

- **Immutable:** `CvVersion.save()` raises `VersionImmutable` for an existing row, and no endpoint changes a version. A check constraint keeps `number >= 1`.
- **Unique** `(profile, profile_revision, format, template_version)`: generating again from unchanged facts returns the existing version (idempotent). A changed profile produces a new version, and earlier versions are untouched.

## Changes to Package 2B models

**`files.StoredFile.Purpose`** gains two values:
- `candidate_cv`: an upload, quarantined and scanned;
- `candidate_generated_cv`: platform-generated, see below.

The existing purposes stay.

**Generated CVs** are written straight to `clean/<id>` by a new `files.services.store_generated()`:
- Only that function can create a stored file in the `clean` state without a scan.
- It accepts only the `candidate_generated_cv` purpose.
- A database check constraint, `file_unscanned_clean_only_when_generated`, enforces that purpose: a `candidate_generated_cv` row is always `clean` with zero scan attempts, and any other row can be `clean` only once `scanned_at` is set (it passed a scan).

**Why this is safe:**
- The bytes are produced by the platform's own template from validated text. No uploaded byte is ever stored without a scan.
- The exception is documented, audited (`file.generated`) and tested.

**`files.services.store()` no longer publishes the scan task after commit.** The scan sweep (now every 5 s) picks up the quarantined file. Together these meet IMP-069's condition: no request path touches Redis.
