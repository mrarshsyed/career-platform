# Figma parity: launch-critical screens

Prepared 2026-12-05 on `claude/career-platform-public-launch-9ntjkm` (base `main` at `8b79453`, the Package 6D merge).

**Method.** The reference was copied to a scratch directory outside the repository. Its `MemoryRouter` start route was patched in that copy only so each route could be loaded directly. `design-reference/` was not changed. The product ran locally: Next.js dev server, Django with PostgreSQL 16, Redis and moto S3, and synthetic `example.test` accounts and organizations. Both were captured with Playwright Chromium at 1440×900 and 390×844, full page.

Screenshots are in `docs/screenshots/launch/`. File names are `<figma|before|after>-<desktop|mobile>-<screen>.jpg`, each cropped to its first 2600 px. *Before* is `main` at `8b79453`; *after* is this branch.

**Status legend.**
- **Aligned:** the layout follows the reference; deviations are listed.
- **Partial:** it works on real data, but the layout differs noticeably.
- **Functional only:** it works, with no Figma alignment yet.
- **Missing:** no route exists.
- **Not in launch:** not part of this launch.

## Candidate journey

| Figma route | Product route | Status | Visual differences remaining | Deliberate deviations | Live-service dependency |
|---|---|---|---|---|---|
| `/candidate` landing | `/` | Partial (Package 1) | Hero and sections match closely. CTA reads *See how it will work*, with an *In development* badge, while registration is closed. | No *Admin / Recruiter →* button; no dead `#` CTA | None |
| `/candidate/signup` | `/register` | **Aligned in this pass**: split layout with brand panel (desktop), card (mobile) | No Google/LinkedIn buttons; the form asks for name and email only | The panel states only what the product does. The reference's invented metrics (*92% match*, *Trusted by 12,000+*) are omitted. No password at sign-up (the password is set from the verification link, Package 2A). | SES for the verification email |
| `/candidate/signin` | `/sign-in` | **Aligned in this pass** | No *Remember me* (sessions have fixed lifetimes, D-063); no show-password toggle | Same panel as sign-up | None |
| `/candidate/verify` | `/verify-email` | Aligned (shared layout) | None | Verification needs a password and a submit (scanner-safe), not a 3-second timer | SES |
| *(missing in Figma)* recovery | `/password-reset`, `/password-reset/confirm` | Aligned (shared layout) | None | New screen; the reference has none | SES |
| `/candidate/onboarding` | `/career/onboarding` | **Aligned** (onboarding checkpoint): step rail, option cards, drop zone, real pipeline stages. See [ONBOARDING_PROFILE_PARITY.md](ONBOARDING_PROFILE_PARITY.md) | Extracted-facts review keeps its long single column; no celebration screen | Real upload, scan, extraction and review. No timers or fake parsing. | S3, ClamAV, AI gateway (Kimi) for extraction; manual entry needs none |
| `/candidate/home` | `/career` | **Aligned in this pass** (hero, Profile Strength ring card) | The analysis cards below use plain links and 16 px body text; the reference has opportunity cards and an applications summary on Home (not built) | No Career Strength score, *+4 this month* or *87%* values: Profile Strength is completeness only (D-028), and the analysis shows evidence, not scores (Package 4) | AI gateway for the agent only |
| `/candidate/profile`, `/profile/edit` | `/career/profile` | **Aligned in structure** (onboarding checkpoint): header card, section links, completeness checklist | Sections remain editable forms (no read-only overview or tabs); no Quick stats | One editing surface instead of two routes | None |
| `/candidate/opportunities` | `/career/opportunities` | **Aligned in this pass** (two-column card grid, organization avatar, meta row, salary in green) | No category rail (*Best Matches*, *Stretch* and so on), search or filters: they need ranking or structured data that do not exist | No match percentages or *High Career Growth*. Per-condition chips only (Package 5B, no score). | None |
| `/candidate/opportunities/:id` | `/career/opportunities/<id>` | **Aligned in this pass** (two columns: job, about, comparison \| apply panel) | No match ring, similar roles or company panel | No *AI Match Analysis* percentages. The comparison lists each stated condition with the saved facts. | None |
| `/candidate/apply` | `/career/opportunities/<id>/apply` | Functional only (Package 5B) | Single review page, not a five-step wizard | No *AI-assisted* or *Quick apply* method (auto-apply is outside this launch). The candidate reviews the exact snapshot and consents. | None |
| `/candidate/applications` | `/career/applications` | **Aligned in this pass** (cards, status badge, stage tracker) | No tabs (*Applied by AI*, *Interviews*, *Offers*), funnel stats or AI insights | The tracker shows only stages that exist: applied → employer review → shortlist. Ended applications show their status only. | None |
| *(new)* public jobs | `/jobs`, `/jobs/<id>` | **New in this pass**, built from the same components | Public header has no *Jobs* link yet (it would 404 while the switch is off) | No comparison for visitors; apply needs a verified candidate account | None |

## Employer journey

| Figma route | Product route | Status | Notes |
|---|---|---|---|
| *(missing in Figma)* employer sign-up | none | **Missing.** Organizations are created only by the operator command `provision_organization`. | Required before public employer launch. Scope proposal in [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) §3, item E1. |
| `/jobs` | `/employer/jobs` | **Aligned in structure** (employer and admin checkpoint) | Stats row from loaded data, shared status labels, stacked rows on phones; no tabs, search or filters (M-E2). See [EMPLOYER_ADMIN_PARITY.md](EMPLOYER_ADMIN_PARITY.md) |
| `/jobs/create` (12 steps) | `/employer/jobs` (create) and `/employer/jobs/<id>` (edit) | Functional, restyled (employer and admin checkpoint): form plus a *Publishing* panel | Single form (DEC-L-19). The reference's AI Blueprint, screening, workflow, matching and documents steps are not built (P1). Structured requirements await approval (see the job requirements proposal in [PROPOSALS.md](PROPOSALS.md)). |
| `/jobs/:id` → Applicants | `/employer/jobs/<id>/applicants` | **Aligned** (employer and admin checkpoint) | Counts by status, candidate cells, stacked rows on phones; detail in two columns; no search, filters or Kanban (M-E2, M-E4) |

## Admin journey

| Figma route | Product route | Status | Notes |
|---|---|---|---|
| `/dashboard` | `/admin` | Placeholder (*not yet available*) | No KPIs. Basic operational reporting is proposed in [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) §3, item O1. |
| `/organizations`, `/organizations/:id` | `/admin/organizations` | **Aligned in intent** (employer and admin checkpoint) | Verify and revoke with `verify_employers` and MFA; table, not cards; no detail tabs, search or billing figures (M-E3) |
| *(none)* | `/admin/jobs` | Restyled (employer and admin checkpoint) | Moderation holds; two-column detail with history timeline |
| *(none)* | `/admin/master-data`, `/admin/catalogue/*` | Functional only (6B) | |
| *(none)* | `/admin/ai` | Functional only (6C) | |
| `/users`, `/roles`, `/activity` | `/admin/users`, `/admin/roles`, `/admin/security` | Placeholder | Grants are operator commands only (6A–6D) |

## Shared-layer changes in this pass

- **Status labels:** one `ApplicationStatusBadge` everywhere (job list, job detail, My Applications, employer applicants).
  - **Defect fixed:** the job list and job detail labelled every non-submitted status as *Application withdrawn* or *You withdrew…*. That included *in review*, *shortlisted* and *not selected*, which existed since Package 5C.
- **Authentication layout** (`AuthCard`): one change covers sign-in, registration, verification, recovery and MFA.
- **Avatar initials** skip punctuation: *Acme (Dubai)* gives *AD*, not *A(*.
- **Unchanged on purpose:** design tokens, `Button`, `PublicFrame` and the status states. The CI screenshot baselines (`/design-system` studio and the 404 page) depend on them, and re-rendering baselines needs the pinned container and owner approval (TESTING_AND_CI.md).
  - So the global body size stays 16 px, against the reference's 14 px in app screens. Changing it is a token decision (IMP-108).

## Remaining parity work, in order

1. ~~Onboarding wizard~~ and ~~profile~~: done in the onboarding checkpoint ([ONBOARDING_PROFILE_PARITY.md](ONBOARDING_PROFILE_PARITY.md)). Missing Figma behaviour M-1 to M-9 awaits decisions DEC-L-15 to DEC-L-18.
3. Career Home lower half: link styling and a compact applications summary.
4. ~~Employer job list and editor, applicant review~~ and
5. ~~admin verification and moderation screens~~: done in the employer and admin checkpoint ([EMPLOYER_ADMIN_PARITY.md](EMPLOYER_ADMIN_PARITY.md)). Missing behaviour E1 and M-E1 to M-E5 awaits decisions (DEC-L-8, DEC-L-19 to DEC-L-21).
6. Token-level type scale for app screens (14 px body), with baseline re-render.
