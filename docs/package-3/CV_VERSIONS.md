# Digital Twin and CV versions

## Digital Twin

The Digital Twin is the **candidate-confirmed profile**: `CandidateProfile` and its sections. It is the source of truth (D-030), so nothing else, including an extraction draft or a generated CV, holds facts the candidate has not confirmed.
- **Editing:** the candidate edits it on the Career Profile page (`/career/profile`) through the profile API ([API_V1.md](API_V1.md)).
- **Provenance:** each entry shows its source, either self-declared or from a named uploaded CV.
- **Revision:** the revision number increments with every confirmed change.
- **Draft data:** extraction drafts are displayed separately and labelled as unconfirmed.

## Original CV

- An uploaded CV (`CandidateDocument`) is stored once and never modified.
- It is listed separately from generated versions on the Career Profile page under "Uploaded CVs".
- Once clean, it can be downloaded by its owner.
- Extraction reads it and writes only to a draft.

## Generated CV versions (basic CV, D-030)

**Input:** the current confirmed profile only. `GET /me/cv-versions/preview` returns the snapshot that would be rendered, and the UI shows it as an HTML preview before generating.

**Generated from the preview the candidate saw (review finding 1):** the generate request carries the preview's `profile_revision`, and the server checks it under the profile row lock. If another device changed the profile in between, the request gets `409 stale_revision` with the current preview, and nothing is generated or stored. An existing version is not returned for a stale preview either. The UI shows the newer preview, and generating again uses that revision.

**Minimum facts:** a full name, plus at least one experience, education or skill entry. Otherwise `409 profile_insufficient` with the missing items. A manual-path candidate who never uploaded a CV can generate one as soon as they have these.

**Snapshot contents:** the facts the template renders, copied from confirmed data at generation time:
- name, headline, city and country, summary;
- experience, education, skills, languages and certifications.

Phone and email are omitted from the basic template by default. Contact details on a CV are a decision for the application flow (Package 5).

**Never fabricated:** the template adds headings, layout and month formatting only. It writes no text that is not in the snapshot. No AI is used in generation.

**Formats:**
- **PDF:** reportlab, A4, Noto Sans embedded (DEC-3-2). If a value contains a character the font cannot draw, generation returns `409 unsupported_characters` with the field, and DOCX stays available.
- **DOCX:** a minimal WordprocessingML package written with the standard library; any Unicode text.

**Template version:** `basic-v1`. The template is a function of the snapshot only; a later template change becomes `basic-v2`, and existing versions keep their stored bytes.

**Storage:**
- The bytes are stored privately in S3 through `files.services.store_generated()`, which writes straight to `clean/<id>` because the bytes are platform-produced ([DATA_MODEL.md](DATA_MODEL.md)).
- The SHA-256 and size are recorded on the version.
- Download uses the Package 2B presigned GET (60 s, attachment). The stored file name is `cv-version-<n>.<format>`, with no personal data.
- Generation runs inside the profile row lock: the object is written to S3 first, then the rows are inserted, so no row ever points to a missing object. If the transaction fails after the write (a database error), the object is deleted at once. If that delete fails, the hourly orphan sweep deletes it once it is older than the grace period (review finding 2, [CV_PIPELINE.md](CV_PIPELINE.md#storage-cleanup-and-orphan-reconciliation)).
- Both renderers are deterministic for a given snapshot (reportlab `invariant` mode, fixed ZIP timestamps), so the same facts give the same bytes.

## Versioning rules

| Rule | Mechanism |
|---|---|
| Prior versions stay intact when the profile changes | A version stores its own snapshot and file. Editing the profile changes neither. The model refuses updates; there is no update or delete endpoint |
| Regenerating creates a new version | A changed profile revision gives a new `number`, and older numbers remain |
| Regenerating unchanged facts is idempotent | Unique `(profile, profile_revision, format, template_version)`. The existing version is returned with `200` |
| Numbers are unique and ordered | Assigned under a row lock on the profile; unique per profile |
| The original CV is never replaced | Uploaded CVs and generated versions are separate tables and storage purposes |
| Stored bytes are what was generated | The SHA-256 is recorded at creation, and tests re-read the object and compare |

## Employer access

None by default:
- Every route is under `/me/`, scoped to the session user.
- The stored files are candidate-owned, so organization members fail the Package 2B ownership check and get `404`.
- No employer, organization or admin endpoint exposes the Digital Twin, drafts or documents.
- Sharing through applications is Package 5, with immutable submission snapshots (D-030).
