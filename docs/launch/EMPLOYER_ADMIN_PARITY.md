# Figma parity: employer jobs and applicants, Super Admin verification and moderation

Prepared 2026-12-06 on `claude/employer-admin-polish`, from `main` at `f27bcc2` (the PR #22 merge). This is a frontend-only checkpoint:
- No API, migration, permission or business-rule changes.
- MFA, tenant isolation, and the moderation and verification rules are unchanged.
- Nothing is deployed.

## Method

The reference was copied to a scratch directory outside the repository. That copy was patched only to read its start route, tab and wizard step from the URL (`?r=…&tab=…&mode=…&step=…`), so each Figma state could be opened directly. `design-reference/` was not changed.

The product ran locally with:
- the Next.js development server;
- Django on a fresh PostgreSQL 16 database, with Redis, Celery and moto S3.

The database was seeded only with synthetic records (`example.test` addresses):
- **Organizations:**
  - *Northwind Analytics (synthetic)*: verified; one owner and one recruiter.
  - *Cedar Health Clinics (synthetic)*: verified.
  - *Harbor Logistics (synthetic)*: unverified, no jobs.
- **Northwind's jobs:**
  - two published;
  - one draft with missing fields;
  - one closed;
  - one published job under a moderation hold.
- **Applicants:** four synthetic candidates applied to one job: submitted, in review (with a note), shortlisted (with a note), and not selected.
- **Super Admin:** one administrator holding `verify_employers` and `moderate_jobs`, and one administrator holding neither.

Both sides were captured with Playwright Chromium at 1440×900 and 390×844. Loading and error states were captured by holding or failing the list request in the browser. No backend was changed for this.

| State | Product | Figma equivalent |
|---|---|---|
| Employer job list | `/employer/jobs` (verified owner) | `/jobs` |
| Job creation | *Start a new job*, then the draft editor | `/jobs/create` (entry, *Basics*, *Compensation*, *Review*) |
| Job editing | Draft, published and held job editors | `/jobs/:id` (*Edit Job*) |
| Applicant list | `/employer/jobs/<id>/applicants` | `/jobs/:id`, *Applicants* tab |
| Applicant detail | `/employer/jobs/<id>/applicants/<id>` | None: Figma links out to a candidate page that does not exist |
| Employer verification | `/admin/organizations` | `/organizations`, `/organizations/:id` |
| Job moderation | `/admin/jobs` (list, held job, hold confirmation) | None: Figma's admin *Jobs* is the employer list |
| Loading, empty, error, permission denied | Request held or failed in the browser; recruiter on applicants; administrator without grants; unverified organization with no jobs | Not designed in Figma |

Screenshots are in `docs/screenshots/employer-admin/`, named `<figma|before|after>-<desktop|mobile>-<state>.jpg`.

## Shared layer (changed first)

| Change | Used by |
|---|---|
| **Table**: uppercase column headings and row hover, as in Figma. Headings may wrap. A table whose wrapper scrolls sideways becomes a keyboard-focusable region named after its caption, and only while it scrolls (axe `scrollable-region-focusable`, WCAG 2.1.1). A new opt-in `stack` mode turns each row into a labelled card below the `sm` breakpoint, instead of scrolling sideways. Stacked tables carry explicit ARIA table roles, so changing the CSS display does not remove table semantics. The repeated column names are `aria-hidden`, because the column headers already name each cell. | Employer jobs, applicants, organizations, moderation |
| **Status labels**: one module (`components/jobs/status-badges.tsx`) provides one wording and tone per state, with a decorative dot. The text always carries the meaning. Unknown values read *Status unavailable*.<br>Labels: job status (*Draft*, *Published*, *Expired*, *Closed*); candidate visibility (*Visible to candidates*, *Not visible*, *On hold by moderation*); verification (*Verified*, *Not verified*); account (*Active*, *Suspended*).<br>The employer list's *Yes* / *No* column is now a visibility label. | Employer and Super Admin |
| **Confirmation dialogs**: a tone icon, and an optional body naming what the action applies to (organization, candidate and job). On phones the buttons are full width and stacked. *Cancel* still receives initial focus, and destructive dialogs still ignore backdrop clicks. | All `ConfirmDialog` uses, candidate withdrawal included |
| **Page header**: an optional icon tile before the title (Figma header). | Employer and Super Admin pages |
| **Stat tiles**: Figma's stats row, using only counts derived from data the page already loaded. The jobs, applicants and organizations lists return at most the latest 200 rows, newest first, and do not report a total. Each row of tiles therefore reads *Counts of the N … shown*. When 200 rows came back, it adds *Only the latest 200 … are listed. More may exist and are not counted here.* That text is the tiles' accessible description. The applicant heading reads *N applications shown*, or *latest 200 applications shown*. The organizations total tile is *Organizations shown*. | Employer jobs, applicants, organizations |
| **Load error with retry** (`LoadError`): replaces bare red alerts. It is announced as an alert, has a heading (level 1 when it is the page's only content) and a *Try again* button. | Job list and editor, applicants, organizations, moderation |
| **Permission denied**: the shared `PermissionDeniedState` with a heading, replacing an error alert (recruiter on applicants) and an info alert (administrator without the moderation grant). | Applicants, moderation |
| **Badge `dot`** and icons `refresh`, `pause-circle`. The studio baseline renders neither, so baselines are unaffected. | Above |

Not changed, as before: design tokens, `Button`, `PublicFrame` and `StatusState` (the 404 visual baseline uses it), and the 16 px app body size (IMP-108, DEC-L-14).

## Screens

| Figma | Product route | After this pass | Remaining visual differences | Deliberate deviations |
|---|---|---|---|---|
| Jobs list | `/employer/jobs` | **Aligned in structure**: icon header; stats row (*Visible to candidates*, *Drafts*, *On hold by moderation*, *Closed or expired*); bold title with location and reference; status and visibility labels; stacked cards on phones | No view tabs, search, filters, export, bulk select or job ID column; the *Create Job* button is an inline *Start a new job* card | Stats use only loaded data. No *Pending Approval*, *Total Openings*, *Applicants* or *AI Matching* counts: there is no approval workflow, no openings field, no applicant count in the list API, and no matching. |
| Job creation (12-step wizard) | *Start a new job* card, then the editor | Functional, restyled | No wizard, step rail, autosave label, AI hints or templates | One form with the fields the job contract has (Package 5A). *AI Blueprint*, *Screening*, *Workflow*, *AI Matching*, *Documents* and *Publishing channels* do not exist (M-E1). No invented *matches 480 candidates* hint. |
| Job detail and edit | `/employer/jobs/<id>` | **Aligned in intent**: icon header with status and visibility labels and an *Applicants* button; two columns with the form, plus a sticky *Publishing* panel (status, closing date, published, last updated, what is missing, save, publish and close) | No hero metrics row (openings, interviews, offers, hired, AI matches); no tabs | One editing surface for the job. Metrics the platform does not record are not shown. |
| Applicants tab | `/employer/jobs/<id>/applicants` | **Aligned**: stats by status (*New*, *In review*, *Shortlisted*, *Not selected or withdrawn*); candidate cell with initials, name and headline; status label; *Applied* and *Last change* dates; stacked cards on phones | No search, filters, source, stage or AI match columns | No AI match score: candidate matching is not built. *Stage* is the application status: there are no interview stages. |
| (none) | Applicant detail | **New layout**: submitted application in the main column; *Status* actions and *Internal notes* in a sticky side column; notes with author initials | None in Figma to compare | The candidate's submitted snapshot stays the only candidate data shown (Package 5C) |
| Organizations | `/admin/organizations` | **Aligned in intent**: icon header; stats (*Organizations*, *Verified*, *Awaiting verification*, *Suspended*); organization cell with initials and identifier; verification and account labels; verifier and date on two lines; stacked cards on phones | Table, not Figma's card grid; no search, filters, plan, MRR or AI usage | No revenue, plan or AI usage figures: billing does not exist (paid billing is outside this launch). The verify and revoke dialogs now show the organization's name, identifier, member count and creation date. |
| Organization detail (tabs) | None | Missing | | M-E3 |
| (none) | `/admin/jobs` moderation | **Restyled**: icon header; search in a filter panel; status, visibility and verification labels; empty state; detail in two columns: job facts and description, plus *Moderation* (active hold highlighted, or the hold form) and a *Moderation history* timeline; *Back to results* at the top | None in Figma to compare | The hold reason stays visible to moderators only |

## Missing behaviour (flagged for separate launch checkpoints, not built)

None of these is shown as working in the product.

| ID | Figma behaviour | What it would need | Recommendation |
|---|---|---|---|
| **E1** | **Employer self-signup** and organization verification requests | Registration and organization-creation flow, verification request queue, abuse controls (LP-6, IMP-112) | **Its own launch checkpoint before public employer launch** (DEC-L-8). Implemented in that checkpoint, in review: [EMPLOYER_SIGNUP.md](EMPLOYER_SIGNUP.md). |
| M-E1 | 12-step job wizard: AI Blueprint, screening questions, workflow stages, matching, required documents, publishing channels, templates, import | New job fields and contracts; AI features | Keep the single form for launch (DEC-L-19); structured requirements await LP-7 (DEC-L-9) |
| M-E2 | Job list tabs, search, filters, export, bulk actions; per-job applicant counts; true totals and paging past the latest 200 rows; applicant search and filters, source column | List query parameters and counts in the API | Defer; consider counts first (DEC-L-20) |
| M-E3 | Organization detail with tabs (team, plan, AI features), organization search and filters, *Create Tenant* | Admin detail API, suspension controls | Defer; provisioning stays an operator command (DEC-L-21) |
| M-E4 | Hiring metrics (openings, interviews, offers, hired), AI match scores, Kanban pipeline | Interviews and offers (D-049), matching | Outside this launch pass |
| M-E5 | Super Admin dashboard KPIs, users, roles, activity | Operations reporting (LP-5) | Already tracked (IMP-111) |

## Defects found and fixed

- **Recruiter on applicants:** the page showed a red *could not be loaded* error with no page heading. It now shows a permission-denied state with a heading and *Back to jobs*. The backend refusal is unchanged.
- **Load errors** on the job editor and applicant pages had no page heading and no way to retry. They now have a heading and *Try again*.
- **Narrow screens:** employer and admin tables scrolled sideways at 390 px, which hid the status and action columns. They now stack.
- **Scrollable tables (found by CI on this PR):** the uppercase, no-wrap headings made the Super Admin AI-controls budget table wider than its card. Its wrapper then scrolled without being reachable by keyboard. Headings may now wrap, and any table that still scrolls is focusable (see Shared layer). The wrapper's `tabIndex` carries a one-line, commented `jsx-a11y/no-noninteractive-tabindex` suppression: the rule cannot see that the region role is set together with it, as already done in `tabs.tsx`.
- **Summary counts looked like totals (review finding on this PR):** the tiles and the applicant heading counted only the loaded rows, which the API caps at 200, without saying so. They now say they count the rows shown, and say when more may exist. This is a frontend-only change: the API still returns no total, so the true total for a full list is unknown (M-E2).
- **Moderation list on phones:** job titles were indented, because the link-style button kept its padding. They are now plain link buttons.

## Behaviour preserved

- Every request, response and revision check is unchanged:
  - jobs: draft, save, publish, close, `stale_revision` reload;
  - applicants: status transitions, notes, `organization_unverified` pause;
  - verification and moderation: hold, lift with `hold_id`.
- Controls still follow the backend's `permissions` block. The backend still enforces scope, role, verification and MFA on every request.
- Confirmation is still required for publish, close or discard, reject, verify, revoke, hold and lift, with the same titles and confirm labels (tests find dialogs by these names).
- The hold reason is still never shown to employers. The employer still sees *On hold by platform moderation*.
- Accessible names of existing controls are unchanged, for example *Verify Acme* and *Revoke verification for Acme*. The *Applicants* link is still a link.

## Test evidence (local, this branch)

| Check | Result |
|---|---|
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | pass |
| `pnpm test` | 39 files, 439 tests passed (after the row-scope fix). New: row-scope wording at 1, 199 and 200 rows, on the shared tiles and on the jobs, applicants and organizations pages. New: `components/ui/employer-admin-shared.test.tsx` (stacked table roles, status labels, retry, stat tiles, dialog summary). Added to the job list, organizations and moderation tests: summary counts, retry and empty state. |
| `pnpm test:e2e`, desktop-chromium and mobile-chromium, without `@visual` | 244 passed, 6 skipped |
| Full-stack after the scrollable-table fix | 4 passed: `ai-controls` (axe on `admin-ai-disabled` and `admin-ai-controls`), `jobs`, `job-moderation`, `pipeline` |
| Full-stack (staging build, Django, PostgreSQL 16, Celery with beat), before that fix | 6 passed: `jobs`, `pipeline`, `job-moderation`, `applications`, both `privileged` (MFA) flows. Their axe checks include `admin-jobs` and `employer-applicants`. |
| Staging build + `verify:studio-excluded` | OK |

Tests changed because the UI wording changed, with no assertion loosened:
- the moderation list reads *Visible to candidates*, not *Visible*;
- the verifier's name and date are now on separate lines;
- the recruiter refusal is now a heading.

Not run locally: Firefox and WebKit, the visual baselines (authoritative in CI's pinned container), and the rest of the full-stack suite (CI runs it).
