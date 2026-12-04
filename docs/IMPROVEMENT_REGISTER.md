# Improvement register
Approved policy: D-009. Initial entries below are based on Claude's reported audit, not independently reproduced. Priorities are provisional; milestone assignments require approval. No fixes authorized by this register alone.

| ID | Finding / evidence | Category | Priority | Approval | Proposed milestone | Status |
|---|---|---|---|---|---|---|
| IMP-001 | 47 TypeScript errors; KNOWN_ISSUES.md | Technical defect | High | Within assigned scope | Screen migration | Open |
| IMP-002 | MemoryRouter and broken/invalid routes; audit | Navigation defect | High | Existing behavior fixes only | Shells and screen migration | Open |
| IMP-003 | Mobile sidebar and page overflow; audit | Responsive defect | High | Within assigned scope | Shells and screen migration | Open |
| IMP-004 | Missing accessible names and keyboard/semantic issues; audit | Accessibility | High | Within assigned scope | Design system and screen migration | Open |
| IMP-005 | Repeated UI patterns and oversized components; audit | Technical debt | Medium | Within assigned scope | Design system and screen migration | Open |
| IMP-006 | Dependency advisories and unused dependencies; audit | Security/dependency | High | Verify before changes; approval for new dependencies | Foundation | Open |
| IMP-007 | Six admin placeholders; audit | Product scope | Pending | Owner approval | TBD | Deferred |
| IMP-008 | 209 of 582 buttons without identified handlers in static scan; audit | Interaction inventory | Pending | Classify individually; new interactions require approval | Screen migration | Unverified |
| IMP-009 | Overlapping Grow screens and duplicate routes; audit | Product/navigation | Pending | Owner approval | TBD | Open |
| IMP-010 | Simulated authentication and operational data; audit | Backend functionality | High | Future approved milestone | Identity and backend | Deferred |
| IMP-011 | No lint or format tooling in `frontend/`; FRONTEND_FOUNDATION.md | Quality tooling | High | Approved roadmap | 1.2 | Resolved in 1.2 (pending review): ESLint + Prettier + Vitest + Playwright + axe; evidence `audit-logs/milestone-1.2/` (lint.log, format-check.log) |
| IMP-012 | Next.js 16.5 template enables `cacheComponents`/`partialPrefetching`; not enabled in 1.1 because it changes rendering for every route (D-004); FRONTEND_FOUNDATION.md T-8 | Architecture | Medium | Owner decision | Before 1.5 | Open |
| IMP-013 | TypeScript 7.0.2 is npm `latest`; frontend uses 5.9.3 because Next.js 16.5 templates declare `^5`; FRONTEND_FOUNDATION.md T-3 | Dependency | Low | Verify compatibility first | TBD |Open. 1.2: `eslint-config-next` 16.5.0 and `typescript-eslint` 8.74.0 declare `typescript <6.1.0`, so 7.x is currently incompatible with the lint stack |
| IMP-014 | `eslint-plugin-react` 7.37.5, `eslint-plugin-jsx-a11y` 6.10.2 and `eslint-plugin-import` 2.32.0 (bundled by `eslint-config-next` 16.5.0) declare ESLint ≤ 9 peers while ESLint 10 is used, as in `create-next-app@16.5.0`; ESLint 9 is deprecated. Rules verified working by canary; `audit-logs/milestone-1.2/peer-dependencies.log`, `eslint-canary.log` | Dependency | Low | None (monitor) | Dependabot / future | Open: re-check when the plugins publish ESLint 10 peers |
| IMP-015 | Branch protection and rulesets unavailable: private repository on GitHub Free returns HTTP 403 "Upgrade to GitHub Pro or make this repository public"; ruleset prepared, disabled; `BRANCH_PROTECTION.md`, `audit-logs/milestone-1.2/github-repository.log` | Governance / platform | High | Owner decision (plan or visibility) | Owner action | Open |
| IMP-016 | PRs are authored from the owner's account, so a required approving review would block every merge (GitHub forbids self-approval). Ruleset proposal uses 0 required approvals + admin PR-only bypass; `BRANCH_PROTECTION.md` | Governance | Medium | Owner decision | When applying the ruleset | Open |
| IMP-017 | Visual comparison tolerance is a pending owner decision (DECISIONS.md). Strict default used: `maxDiffPixels: 0`, Playwright default per-pixel threshold; `TESTING_AND_CI.md` | Quality threshold | Medium | Owner decision | Before 1.3 visual work | Open |
| IMP-018 | Firefox cannot emulate mobile devices in Playwright (`isMobile` unsupported); mobile coverage is Chromium (Pixel 7) and WebKit (iPhone 15), Firefox covers a 390 px viewport only; `playwright.config.ts` | Test coverage | Low | None | n/a | Accepted limitation |
| IMP-019 | The implementation environment could not download Playwright browsers or run Docker: Firefox, WebKit and screenshot baselines were executed only in GitHub Actions; local Chromium was the pre-installed build 1243, not the 1.65.2 build; `TESTING_AND_CI.md` | Verification gap | Low | None | n/a | Accepted; CI is the authoritative run |
| IMP-021 | Initial screenshot baselines (14 PNGs) not committed: CI renders them, but artifact downloads are blocked in the implementation environment; `CI result` fails closed until they are committed. `audit-logs/milestone-1.2/ci-run-pr4.log` | Verification gap | High | Owner action | 1.2 (before merge) | Open |
| IMP-020 | Not-found page is the Next.js default (unbranded, no navigation back). Only serious/critical axe violations are gated on it | UX / accessibility | Low | Owner approval for design | 1.5 or 1.7 | Open |

For each new entry record source evidence, affected files, category, priority, approval status, milestone, resolution and test evidence. Do not mark resolved without verification. Preserve original design-reference.
