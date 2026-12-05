# Package 3: Candidate Onboarding, CV, and Digital Twin (design record)

Written and committed **before implementation**, as the approval requires. It covers the data model, API contracts, permissions, onboarding state transitions, profile-strength rules, the CV pipeline and CV versioning, retention and deletion, dependencies and acceptance tests.

Base: `main` at `322bafe` (the Package 2B merge). Branch: `milestone/package-3-candidate-onboarding`.

| Document | Contents |
|---|---|
| [DATA_MODEL.md](DATA_MODEL.md) | Tables, constraints and provenance |
| [API_V1.md](API_V1.md) | Endpoints, payloads, error codes, rate limits |
| [PERMISSIONS.md](PERMISSIONS.md) | Who may do what; employer and admin denial |
| [ONBOARDING.md](ONBOARDING.md) | Onboarding states and steps; profile-strength v1 rules |
| [CV_PIPELINE.md](CV_PIPELINE.md) | Upload, scan, text extraction, AI extraction, draft review and confirmation; idempotency |
| [CV_VERSIONS.md](CV_VERSIONS.md) | Digital Twin, generated CV versions (PDF and DOCX), immutability |
| [RETENTION_AND_DELETION.md](RETENTION_AND_DELETION.md) | How retention and deletion apply to every stored file and record |
| [DEPENDENCIES.md](DEPENDENCIES.md) | New libraries and the bundled font |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests written before implementation |

## Scope (as approved)

1. **Candidate profile and resumable onboarding:** a candidate-owned profile, CV or manual paths, server-side progress that resumes on any device, deterministic profile strength with the missing fields, and a getting-started area reachable before onboarding is complete.
2. **CV upload, extraction and review:** private PDF and DOCX uploads through the Package 2B storage and scanning pipeline, and background extraction through the AI gateway, for clean files only. Extracted values are a draft that the candidate edits, rejects or confirms.
3. **Digital Twin and CV versions:** the confirmed profile is the editable Digital Twin. The original CV is kept separately. A basic CV is generated from confirmed facts as PDF or DOCX, and every version stays intact.

**Not in scope:** Package 4 (career analysis, dashboard intelligence, Career Strength and the other scores), applications, employer access to candidate data, live Kimi or S3 configuration and calls, public registration, account deletion and privacy requests (Package 6), merge and deployment.

## Owner decisions taken for this package (2026-12-05)

Asked before coding. To each question the owner answered **"Proceed"**, which this record takes as approval of the recommended option:

| # | Question | Option taken |
|---|---|---|
| DEC-3-1 | Libraries for PDF and DOCX | **pypdf 7.2.0** to read PDFs and **reportlab 5.1.3** to write PDFs. DOCX is read and written with the Python standard library (no lxml or python-docx). Uploaded files are parsed in a resource-limited subprocess |
| DEC-3-2 | Font for generated PDFs | Bundle **Noto Sans** Regular and Bold (SIL Open Font License 1.1). Covers Latin, Greek and Cyrillic; Arabic shaping and right-to-left CVs are a recorded limitation |
| DEC-3-3 | Funding CV extraction | Each candidate's monthly budget is created on first use from `AI_CANDIDATE_MONTHLY_TOKENS`: **0 (off) in staging and production** until the owner sets it, and a development and test default. At most **3 extraction attempts per uploaded CV**. The platform budget still caps total spend |
| DEC-3-4 | Profile-strength weights | Provisional, stage-aware rules, versioned **profile-strength v1** ([ONBOARDING.md](ONBOARDING.md)). They change in code, without a migration, if the owner revises them at review |

**Reference note:** the approval cites "the approved PDF/DOCX direction in D-029". The PDF/DOCX direction is in **D-030** (career document ecosystem); D-029 is the adaptive profile, whose stage-dependent requirements this package also follows. This is treated as a reference slip, not a conflict.

## Processes

No new process types. The web process serves the API. Celery beat publishes the sweeps and a Celery worker runs them: email (5 s, Package 2B), **file scans (now 5 s)** and **CV extraction (5 s, new)**. As for email (IMP-072), **no request publishes to Redis**. The upload request writes the quarantined object and database rows only, and the sweeps pick them up. This also resolves IMP-069's condition for adding an upload endpoint.

## Configuration added

| Setting | Default | Notes |
|---|---|---|
| `AI_CANDIDATE_MONTHLY_TOKENS` | `0` in staging and production; `200000` in development and test | Per-candidate monthly AI budget, created on first use. `0` means CV extraction reports `unavailable` |
| `CV_EXTRACTION_MAX_ATTEMPTS` | `3` | Per uploaded CV |
| `CV_UPLOADS_PER_DAY` | `10` | Per candidate (rate limit) |
| `CV_VERSIONS_PER_DAY` | `30` | Per candidate (rate limit) |
