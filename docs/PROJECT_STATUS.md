# Project Status

| | |
|---|---|
| Current milestone | **1.2: Testing and CI Infrastructure** |
| Status | **Implemented. Awaiting independent review and owner approval.** |
| Branch / PR | `milestone/1.2-testing-ci` / PR #4 |
| Date | 2026-12-04 |
| Next milestone | 1.3 Design tokens and brand foundations. **Not started; requires explicit approval.** |

## Approved roadmap (D-011)

Preparation milestones:

| Milestone | Status |
|---|---|
| 0.1 Figma source import and technical audit | ✅ Approved and merged to `main` (PR #1). Import verified byte-identical (`IMPORT_VERIFICATION.md`). |
| 0.2 Independent review | ✅ Recorded in `INDEPENDENT_REVIEW.md` (partial verification, see that file). |
| 0.3 Product knowledge / 0.4 Governance | ✅ Approved and merged to `main` (`PRODUCT_VISION.md`, `DECISIONS.md` D-001–D-011, `ENGINEERING_GOVERNANCE.md`, `ROADMAP.md`, `IMPROVEMENT_REGISTER.md`). |

Frontend migration sequence (`ROADMAP.md`):

| Milestone | Deliverable | Status |
|---|---|---|
| 1.1 | Next.js project foundation | ✅ Approved and merged to `main` (PR #3) |
| 1.2 | Testing and CI infrastructure | **Implemented, in review (PR #4)** |
| 1.3 | Design tokens and brand foundations | Not started |
| 1.4 | Shared UI component library | Not started |
| 1.5 | Application layouts and navigation | Not started |
| 1.6 | Mock providers and development controls | Not started |
| 1.7 | Public website | Not started |
| 1.8 | Candidate registration and onboarding | Not started |
| 1.9 | Candidate Career Command Center | Not started |
| 1.10 | Candidate profile and Digital Twin | Not started |
| 1.11 | Opportunities and applications | Not started |
| 1.12 | Career growth and AI interfaces | Not started |
| 1.13 | Super Admin application | Not started |
| 1.14 | Employer application screens available in Figma | Not started |
| 1.15 | Complete frontend regression testing | Not started |
| 1.16 | Staging deployment and acceptance | Not started |

## Current implementation status

| Area | Status |
|---|---|
| `frontend/` | **Implemented (foundation only):** Next.js 16.5.0 App Router, React 19.3.1, strict TypeScript 5.9.3, Tailwind CSS 4.3.5, pnpm 10.28.0 lockfile, typed env config, module folders. One development placeholder page. |
| Lint, format, tests | **Implemented (1.2):** ESLint 10, Prettier 3, Vitest 5 + React Testing Library, Playwright 1.65 (7 browser/viewport projects), axe-core, visual regression. |
| CI | **Implemented (1.2):** GitHub Actions `CI` workflow; Dependabot for npm and Actions. |
| Branch protection | **Prepared, not active.** Blocked by the GitHub plan (private repository on Free); owner decision required (`BRANCH_PROTECTION.md`). |
| Product screens, navigation, design system | **Missing.** Not migrated yet (1.3–1.14). |
| Authentication, data, AI | **Missing** in `frontend/`. Only simulated inside `design-reference/`. No mock providers exist yet (1.6). |
| Backend, database, hosting, deployment | **Not decided, not started.** |
| `design-reference/` | Unchanged since import. |

## Milestone 1.2 deliverables

| Task | Result |
|---|---|
| 1. ESLint and Prettier, no suppressed errors | ✅ Strict config, `--max-warnings=0`, no `eslint-disable` comments; existing code passed after Prettier formatting (Markdown tables only) |
| 2. Vitest + React Testing Library | ✅ 5 files, 31 tests |
| 3. Playwright desktop and mobile, Chromium/Firefox/WebKit | ✅ 7 projects (`TESTING_AND_CI.md`) |
| 4. axe-core accessibility testing | ✅ WCAG 2.0/2.1/2.2 A+AA + best practices |
| 5. Reproducible visual regression | ⚠️ Configured and running in CI (pinned container, strict comparison, fails closed). **Baseline images not yet committed**: they could not be downloaded from the implementation environment. 14 screenshots pending owner action (below) |
| 6. Tests for foundation page, env validation, unknown routes, responsive rendering | ✅ 18 browser tests × 7 projects = 126 runs, plus 31 unit/component tests |
| 7. GitHub Actions | ✅ Workflow runs on PR #4: guards, quality and audit green; browser jobs 112/126 passed, the 14 failures are the missing baselines (`audit-logs/milestone-1.2/ci-run-pr4.log`) |
| 8. Dependabot, review required, no auto-merge | ✅ |
| 9. Branch protection requirements | ⚠️ Prepared (disabled ruleset + docs); cannot be applied on the current plan |
| 10. Testing and CI documentation | ✅ `TESTING_AND_CI.md` |
| 1.1 findings: AGENTS.md D-001–D-011 | ✅ |
| 1.1 findings: direct dependency count | ✅ Corrected to nine in `FRONTEND_FOUNDATION.md` |
| 1.1 findings: Next.js version verification | ✅ 16.5.0 retained; metadata in `audit-logs/milestone-1.2/dependency-metadata.log` |
| 1.1 findings: explicit environment for deployed builds | ✅ `next build` fails without `NEXT_PUBLIC_APP_ENV`; `next dev` and local builds still supported |

Evidence: `audit-logs/milestone-1.2/` (summary in its `README.md`).

## Limitations

- **Visual baselines not committed yet; `CI result` is red until they are** (IMP-021).
- Branch protection is not active (IMP-015, IMP-016).
- Firefox, WebKit and screenshot baselines could only be run in GitHub Actions, not in the implementation environment (IMP-019).
- Firefox has no mobile emulation; it covers a narrow viewport only (IMP-018).
- Visual tolerance is strict pending an owner decision (IMP-017).
- ESLint 10 peer warnings from Next's bundled plugins (IMP-014).
- Rendering model (`cacheComponents`) still at the Next.js default; decision pending (IMP-012).
- Earlier milestone limitations remain recorded in `KNOWN_ISSUES.md` and `INDEPENDENT_REVIEW.md`.

## Decisions requested from the product owner

1. Provide the visual baselines: either download the `playwright-report-<engine>` artifacts of PR #4's CI run and send or commit the `*-actual.png` files, or allow Claude to add a temporary log-output step to retrieve them (see final report). Then review the images.
2. Review and approve Milestone 1.2.
3. Branch protection: upgrade to GitHub Pro (recommended), make the repository public, or accept process-only protection (`BRANCH_PROTECTION.md`).
4. Approval rule: confirm 0 required approvals while PRs come from the owner's account (IMP-016).
5. Visual comparison tolerance (IMP-017).
6. Approve the scope of Milestone 1.3 before it starts.
