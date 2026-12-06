# Figma parity: candidate onboarding and Career Profile

Prepared 2026-12-06 on `claude/onboarding-profile-parity`, from `main` at `0240155` (the PR #21 merge). This is a frontend-only checkpoint. There are no API, migration or permission changes. Nothing is deployed.

## Method

The reference was copied to a scratch directory outside the repository. In that copy only, the onboarding page was patched to read its starting phase and form step from the URL (`?phase=…&step=…`), so each Figma state could be loaded directly. `design-reference/` was not changed.

The product ran locally:
- Next.js development server;
- Django with PostgreSQL 16, Redis, Celery and moto S3;
- the AI gateway's test provider;
- for the CV states, a local stand-in for clamd that answers every scan as clean. It ran in the scratch directory only and is **not** in the repository. CI runs real ClamAV.

Synthetic `example.test` candidates were created for each state. Both sides were captured with Playwright Chromium at 1440×900 and 390×844.

| State | Product (synthetic candidate) | Figma equivalent |
|---|---|---|
| New candidate | No path chosen; empty profile | Entry screen |
| Partly completed, manual entry | Personal details filled; one role; at the experience and skills steps; profile with gaps | Form steps 1, 2 and 4 |
| Populated | Every section filled, at the preferences and review steps; full profile | Form steps 6 and 8; profile |
| CV upload and review | Upload step, CV read, extracted facts in review (synthetic CV, labelled *Synthetic test output*) | Upload, processing |

Screenshots are in `docs/screenshots/onboarding-profile/`, named `<figma|before|after>-<desktop|mobile>-<state>.jpg`.

## Shared layer (changed first)

| Change | Where it is used |
|---|---|
| **Step rail** (`OnboardingRail`): vertical numbered steps with done and current states on desktop; a progress bar with numbered dots on narrow screens. Step names stay available to screen readers. Done and current come from the server's saved progress. | Onboarding, both paths |
| **Option card** (`OptionCard`): a radio drawn as a card with an icon. The native radio covers the card, so clicking, the keyboard, form data and test tools act on the same control. Its name is the label; the description is attached with `aria-describedby`. | Path choice; career direction (onboarding and profile) |
| **Section editor**: entries get a section icon, edit and remove have icons, and skills and languages use a two-column grid. Once a section has entries, the add form folds behind an *Add another …* button: focus moves into the form when it opens and back to the button when it closes. An optional section heading is used on the profile. | Onboarding steps; profile sections |
| **Step footer**: a top border, a back chevron, and a primary action with a forward chevron. On phones, *Save and finish later* drops to its own row. | Every onboarding step |
| **CV drop zone**: a dashed upload area. The native file input fills it, so click, drop and keyboard all work, and the label (*Choose your CV*) and description are unchanged. | Onboarding upload; profile *Uploaded CVs* |
| **Pipeline progress**: during the scan and reading states, a list of the real stages: uploaded → security scan → reading → ready to check. | CV upload |
| **Icons**: `graduation-cap`, `globe`, `star`, `pencil`, `plus`, `trash`, `map-pin` added to the shared set. The studio does not render the full set, so baselines are unaffected. | Above |
| **Strength ring**: a `size="sm"` option. | Profile header |

Not changed, as before: design tokens, `Button`, `PublicFrame` and the status states, which the CI visual baselines depend on. App body text stays at 16 px (IMP-108, DEC-L-14).

## Screens

| Figma | Product route | Status after this pass | Remaining visual differences | Deliberate deviations |
|---|---|---|---|---|
| Onboarding entry | `/career/onboarding`, nothing chosen | **Aligned**: centred column, two icon option cards, privacy note | Product keeps the app header and page title; no logo block | No *Recommended* badge and no *~2 min* estimate: both paths are equal, and CV reading depends on scanning and the AI service. No claim that *AI extracts … instantly*. |
| Upload | Upload step | **Aligned**: step rail and dashed drop zone | No separate *Browse file* button (the whole zone is the control); no *3× more complete* tip | The tip is an invented statistic and is omitted |
| Processing | Scan and reading states | **Aligned in intent**: card with spinner and real stage list | Not a full-screen interstitial | Figma's seven parsing stages (*Identifying your experience…*) are simulated. The product shows only the stages that exist and reports a scan failure or reading failure. |
| (none) | *Check extracted details* | Functional, unchanged layout | Long single column of per-field checkboxes | Candidate confirms every extracted fact (Package 3). Unchanged on purpose. Layout polish is possible later without changing the review rules. |
| Form steps 1–8 | Personal details … Review | **Aligned**: step rail, card, footer | Product form uses two columns; Figma uses a narrower column with a three-part name | Fields differ: see *Missing behaviour* below. No autosave label (*Saved just now*): each step saves on *Save and continue* or *Save and finish later*, and entries save when added. |
| Experience step | Experience | **Aligned**: entry cards with icon, *Add another role* | No collapsible per-role editor; no per-role skills | No *AI can strengthen your achievements* rewrite banner (AI writing assistance is not approved for this launch) |
| Career direction | Career direction | **Aligned**: icon option cards | No *desired future role* free text beyond *Target role* | No *AI-guided career counselling* promise on *Not sure yet* |
| Celebration | Review → *Finish onboarding* | Partial: success message and *Go to Career Home* | No celebration screen | None: purely cosmetic (see M-7) |
| Profile | `/career/profile` | **Aligned in structure**: header card (avatar, name, headline, location, career stage, current employer, job-search status, private badge, strength ring, *Open guided setup*), section links bar, two columns with a completeness checklist | Sections stay editable forms, not a read-only overview; no tabs, just in-page links to one page | No *Quick stats*: applications are on My Applications, assessments do not exist, and *profile views* are not tracked (employers cannot see profiles, D-033). The completeness checklist shows the real strength items (D-028), not Figma's categories. |
| Profile edit | Same page | Covered by the single editing surface | No separate edit route | One editing surface (unchanged decision from Package 3) |

## Missing behaviour (flagged for a launch decision, not built)

None of these is shown as working in the product.

| ID | Figma behaviour | What it would need | Recommendation |
|---|---|---|---|
| M-1 | Profile photo upload | A new image type in private storage, scanning, and a decision on whether employers ever see it | Not for launch (DEC-L-15) |
| M-2 | First, middle and last name; email shown in the form; phone with country code | Field model change | Keep the single full name and plain phone; show the account email read-only if wanted (DEC-L-16) |
| M-3 | Nationality and date of birth | New personal data with discrimination and privacy risk (UAE PDPL, D-058) | **Do not collect** at launch (DEC-L-16) |
| M-4 | Total years of experience, current job title and company in personal details | Can be derived from experience entries | Derive and display (the profile header already shows *Currently at …*), no new field (DEC-L-16) |
| M-5 | Per-role employment type, key achievements, skills used | API and migration for experience entries | Defer; consider with the job requirements contract (LP-7, DEC-L-17) |
| M-6 | Preferred salary (as well as minimum), available from, open to international roles | Preference fields, migration | Defer (DEC-L-17) |
| M-7 | Celebration screen after onboarding | Frontend only | Optional polish. No decision needed unless wanted before launch. |
| M-8 | AI writing suggestions (achievements), AI skill suggestions, *Resume Intelligence*, *Career Evidence*, assessments | New AI features and data | Outside this launch pass |
| M-9 | Read-only profile overview with separate edit mode and tabs | Frontend restructure | Keep one editing surface for launch; revisit after usability feedback (DEC-L-18) |

## Defect found and fixed

**CV generation right after a profile save (IMP-115).**
- After the profile was saved, the CV panel reloads its preview in the background, and *Generate PDF* or *Generate Word document* stayed enabled during the reload.
- A quick click sent the previous preview revision. The server correctly refused it with *Your profile was changed on another device or tab*, which was misleading.
- The buttons now wait until the preview of the saved profile has arrived.
- Covered by a unit test that fails without the fix. The full-stack F2 flow hit this in a local run.
- **Review follow-up: refresh failure.** If the preview refresh after a save fails, generation stays disabled. The panel shows *The CV preview could not be refreshed* with a **Retry preview** action. A successful retry clears the error and enables generation with the refreshed revision. The same retry is offered when the CVs cannot be loaded at all. A regression test covers save → refresh failure → retry → generation with the new revision; it fails on the earlier code.

**Test timing (full-stack F2).** The test read the profile through the API right after clicking *Save and continue*, before the save had completed. It now waits for the next step's heading. No assertion was removed or loosened.

## Behaviour preserved

- Saved progress and resume on another device (F1).
- Server-side step machine and path switching.
- Validation messages and required fields.
- CV upload, scan, extraction, per-fact review and confirmation (F2).
- Non-CV file refusal and manual fallback (F3).
- Strength and missing items before onboarding (F4).
- Applying uses the confirmed snapshot (applications spec).
- `IsCareerCandidate` and the `/me/` API scope are unchanged.
- Section anchors used by career guidance links (`/career/profile#profile-skills`) still resolve.

## Test evidence (local, this branch)

| Check | Result |
|---|---|
| `pnpm format:check`, `pnpm lint`, `pnpm typecheck` | pass |
| `pnpm test` | 38 files, 424 tests passed (new: `profile-parity.test.tsx`, 6 tests; the preview-race and refresh-failure tests in `cv-versions.test.tsx`) |
| `pnpm test:e2e` desktop-chromium and mobile-chromium (without `@visual`) | 244 passed, 6 skipped |
| Full-stack suite (staging build, Django, PostgreSQL 16) | 25 passed, including onboarding F1–F4 (F2 against the local clamd stand-in) and `applications`, `career`, `candidate` |
| Staging build + `verify:studio-excluded` | OK |

Not run locally: Firefox and WebKit, visual baselines (authoritative in CI's pinned container), and F2 against real ClamAV (CI runs it).
