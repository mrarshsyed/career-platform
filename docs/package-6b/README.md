# Package 6B: Occupation and Skills Master Data (design record)

Written and committed **before implementation**. Base: `main` at `c92e984` (Package 6A merge, PR #16). Branch: `claude/package-6b-master-data-j7m7p9` (the branch this session is required to push to; the repository convention is `milestone/6b-…`).

| Document | Contents |
|---|---|
| [API_V1.md](API_V1.md) | Admin catalogue routes, errors and the approved read interface |
| [ACCEPTANCE_TESTS.md](ACCEPTANCE_TESTS.md) | Tests for this package |
| [PROVISIONING.md](PROVISIONING.md) | Granting and removing `manage_catalogue` |
| [REVIEW_FIXES.md](REVIEW_FIXES.md) | Review findings on PR #17 and their fixes |

## Scope (as approved)

1. **Occupations and skills.** A Super Admin screen (`/admin/master-data`) and API to create, edit, approve and retire occupations and skills, with stable identifiers and aliases.
2. **Occupation-to-skill links** with a recorded basis, required before approval. A read interface returning only approved entries and approved links; draft and retired records stay visible to authorized admins with their history.
3. **Permissions and audit.** An explicit `manage_catalogue` grant plus verified MFA, reusing the 6A grant pattern. Creation, edits, approval and retirement audited, with no candidate information.

**Not in scope:** connecting the catalogue to Career Intelligence (the production career-path gate stays as it is, IMP-086) or to the employer job form; production catalogue content (separate approval); imports, merges, versions beyond the audit trail, industries and other master data (D-052); granting through the UI; deployment.

## Decisions taken in this record (flagged for review)

| # | Decision | Why |
|---|---|---|
| DEC-6B-1 | **New permission `manage_catalogue`** in `identity.PlatformPermissionGrant` (choice and check constraint extended in `identity.0005`). Granted and removed only by the 6A operator commands; nobody receives it by migration, provisioning or by holding `verify_employers`. | Reuses the 6A pattern exactly (DEC-6A-1, DEC-6A-2). |
| DEC-6B-2 | **Every `/admin/catalogue/*` route, read or write,** requires an active platform admin, MFA in the session and the grant, re-read on every request. Writes recheck the grant inside their transaction under `FOR UPDATE` on the admin's own user row (the lock the grant commands take, 6A review fix 1). A write refused for a missing grant is audited (`catalogue.access_denied`, `reason: permission`); refused reads are not. | Draft and retired records are for authorized reviewers only; a removal cannot interleave with a write. |
| DEC-6B-3 | **Stable IDs:** every occupation, skill and link has a UUID assigned at creation that never changes. Renaming changes only the name; links, audit history and future references use the ID. Nothing is ever hard-deleted. | Survives renames. |
| DEC-6B-4 | **Names and aliases are terms in one namespace per kind.** A term is normalized (Unicode NFKC, case-folded, whitespace collapsed; punctuation kept, so `C++` and `C#` differ). Within occupations (and separately within skills), a normalized term may belong to **at most one draft or approved entry**, as its name or as an alias. Enforced by a partial unique index (`live = true`), so concurrent creates cannot both succeed. A collision returns `409 duplicate_name` naming the conflicting entry. An alias repeating the entry's own name or another of its aliases is `400 invalid_request`. | Duplicate names and ambiguous aliases (one term resolving to two entries) cannot exist; the read interface resolves a term to zero or one entry. |
| DEC-6B-5 | **Occupation and skill namespaces are separate.** An occupation and a skill may share a term. | They are different things (e.g. occupation *Data Analyst*, skill *Data analysis*); lookups always say which kind. |
| DEC-6B-6 | **Lifecycle** `draft → approved → retired`, and `draft → retired`. Retired is terminal and read-only (no un-retire: create a new entry). Retiring releases the entry's terms (a new entry may reuse them) and retires its open links in the same transaction (each audited, `reason: entry_retired`). | Simple, auditable, no resurrection of stale data. |
| DEC-6B-7 | **Approved entries and links stay editable** (name, aliases, description; link basis) and stay approved; every edit is audited with the before and after values. Edits use an optimistic `revision` (`409 stale_revision`). | A rename must keep the ID and remain usable; re-review on every typo fix would remove entries from the read interface. The audit trail is the history. |
| DEC-6B-8 | **Links:** one open (draft or approved) link per occupation–skill pair (partial unique index). `basis` is free text (≤ 1000 characters) stating where the link comes from; it may be blank in a draft, and **approval requires a non-blank basis and both ends approved** (database check: approved ⇒ basis not blank). An approved link's basis cannot be cleared. Links to retired entries cannot be created. | "Require that basis before approval." |
| DEC-6B-9 | **Read interface is a Python module** (`apps.catalogue.published`), not an HTTP route: approved occupations and skills with aliases, approved links whose both ends are approved, and term resolution. Draft and retired data never appear. Admin routes serve all states with history. | No consumer is approved yet (Career Intelligence and the job form are a separate checkpoint), so no new public HTTP surface or read audience is decided here. |
| DEC-6B-10 | **Candidate data is untouched.** The catalogue has no relation to profiles, CVs, jobs or applications, and nothing rewrites candidate-entered titles or skills. Audit events carry only catalogue IDs, states and catalogue text (names, aliases, descriptions, basis), with no organization or target user. | Preserve candidate wording; keep personal data out. |
| DEC-6B-11 | **No catalogue content ships.** No data migration or seed; tests use synthetic records. Production population needs separate approval. | As instructed. |

## Data model (`apps.catalogue`, migration `catalogue.0001_initial`)

| Model | Fields |
|---|---|
| `Occupation`, `Skill` | `id` UUID; `name` (≤ 120, as written); `description` (≤ 1000); `status` (draft, approved, retired); `revision`; `created_at/by`, `updated_at/by`, `approved_at/by`, `retired_at/by` |
| `OccupationTerm`, `SkillTerm` | entry FK; `label` (as written); `normalized`; `is_primary` (the name) or alias; `live` (false once the entry is retired). Unique `normalized` where `live` |
| `OccupationSkillLink` | `id` UUID; occupation FK, skill FK (`PROTECT`); `basis`; `status`; `revision`; created/updated/approved/retired by and at. Unique pair where status ≠ retired; check approved ⇒ basis ≠ '' |

At most 20 aliases per entry. Lists return up to 500 rows.

## Audit

| Event | Metadata |
|---|---|
| `catalogue.occupation.{created,updated,approved,retired}`, `catalogue.skill.{…}` | `entry_type`, `entry_id`, `from_status`, `to_status`, `changes` (field → [before, after]) |
| `catalogue.link.{created,updated,approved,retired}` | as above plus `occupation_id`, `skill_id`; `reason: entry_retired` when retired with its entry |
| `catalogue.access_denied` | `reason: permission` |

Actor: the admin. No organization, no target user. New allow-listed metadata keys: `entry_type`, `entry_id`, `occupation_id`, `skill_id`.

## Screen

`/admin/master-data` (navigation item becomes available): occupations and skills lists with a status filter; create form (name, aliases, description); detail with edit, approve and retire (confirmation), links with basis, approve and retire, and the audit history. Admins without the grant see a notice that the screen needs the catalogue-management permission and no data.

## Implementation status

| Area | Status |
|---|---|
| Occupations and skills | **Implemented:** `apps.catalogue` (`Occupation`, `Skill`, term tables); create, edit, approve, retire through `/admin/catalogue/<kind>`; UUIDs kept across renames; optimistic revisions |
| Duplicates and aliases | **Implemented:** normalized terms (NFKC, case-fold, whitespace) unique per kind among draft and approved entries by a partial unique index; `409 duplicate_name` names the conflicting entry; concurrent creation tested on real transactions |
| Links | **Implemented:** `OccupationSkillLink` with basis; approval needs a basis (service and database check) and approved ends; retiring an entry retires its open links |
| Read interface | **Implemented:** `apps.catalogue.published` (approved entries, approved links with approved ends, term resolution). **Not connected** to any consumer |
| Permission | **Implemented:** `manage_catalogue` grant (`identity.0005`) via the 6A operator commands; every route needs platform admin + MFA + grant, re-read per request; writes recheck the grant under the admin's user-row lock (race tested in both orders and shown to fail without the lock); refused writes audited |
| Audit | **Implemented:** created, updated (with before and after values), approved, retired for entries and links; history shown per record |
| Screen | **Implemented:** `/admin/master-data` (navigation item now available) |
| Candidate data | **Unchanged and tested:** no relation to profiles; candidate-entered titles and skills untouched by catalogue operations |
| Career Intelligence and job form | **Unchanged:** production career-path gate (IMP-086) still in place; no connection |
| Simulated | Nothing. Synthetic records in tests only; no catalogue content shipped |

## Migration notes

- `identity.0005_platformpermissiongrant_manage_catalogue`: extends the permission choices and the check constraint. Grants nobody. Reversing it fails while any `manage_catalogue` grant exists: remove those grants first (`revoke_platform_permission`).
- `catalogue.0001_initial`: creates empty tables. Reversing drops them and all catalogue data; the audit events stay. Take a backup before reversing in any environment holding catalogue data.
- Both are additive and safe to apply with the application running.
- **After deploying, nobody can use the catalogue** until an operator grants `manage_catalogue` (PROVISIONING.md).

## Limitations

- **One person can create and approve the same entry**; there is no separate reviewer (four-eyes) rule. Who did what is in the audit history.
- Approved entries and links stay approved when edited (DEC-6B-7); there is no re-review of edits.
- Retirement is terminal; there is no merge, un-retire, import, export, bulk edit, versioned snapshot or impact analysis (D-052 later work).
- Normalization does not catch plurals, abbreviations or spelling variants; those need aliases. Terms are not localized (English only; Arabic names later).
- Lists return at most 500 rows without pagination (filters and search run before the limit and `truncated` says when more match); search is a substring match on normalized names and aliases. The link picker shows at most 50 draft or approved skills per search, in name order, and says when there are more. History shows the newest 100 events per record and is looked up through audit metadata (no dedicated index).
- Free-text fields (description, basis) and their audit `changes` are catalogue text; nothing technically stops an admin from typing personal data there. Curators must not.
- The read interface is Python only; no consumer and no HTTP read route exist yet.
- Grants are managed only by operator commands (no listing screen), as in 6A. Writes by one admin are serialized on that admin's row.
