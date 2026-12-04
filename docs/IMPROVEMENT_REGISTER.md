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
| IMP-011 | No lint or format tooling in `frontend/`; FRONTEND_FOUNDATION.md | Quality tooling | High | Approved roadmap | 1.2 | Open |
| IMP-012 | Next.js 16.5 template enables `cacheComponents`/`partialPrefetching`; not enabled in 1.1 because it changes rendering for every route (D-004); FRONTEND_FOUNDATION.md T-8 | Architecture | Medium | Owner decision | Before 1.5 | Open |
| IMP-013 | TypeScript 7.0.2 is npm `latest`; frontend uses 5.9.3 because Next.js 16.5 templates declare `^5`; FRONTEND_FOUNDATION.md T-3 | Dependency | Low | Verify compatibility first | TBD | Open |

For each new entry record source evidence, affected files, category, priority, approval status, milestone, resolution and test evidence. Do not mark resolved without verification. Preserve original design-reference.
