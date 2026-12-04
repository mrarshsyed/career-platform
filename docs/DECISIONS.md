# Decision register
Confirmed: greenfield production project; original Figma source preserved; Next.js + TypeScript frontend; candidate and employer/admin experiences separated; lifelong career intelligence vision; Claude implements approved tasks, ChatGPT specifies/reviews, owner approves; no automatic milestone progression or production deployment.
Established direction, not implementation approval: candidate freemium/employer paid; Digital Twin, Career Agent, skill verification, explainable matching, optional auto-apply, interview practice, lifelong growth, future Recruix integration.
Pending owner decisions: product name/domain, backend stack, database and tenancy implementation, authentication provider, AI vendors, hosting, pricing, consolidation of overlapping Grow screens, exact dependency versions and removal inventory, visual comparison tolerance.
Approved decisions D-001 onward supersede earlier proposals and pending references in historical audit documents.
Every new decision must record status, owner approval, rationale, scope and date. Conflicts or ambiguity block affected implementation.
## D-001 — Hybrid application URL architecture
Status: approved by product owner, 2026-12-04. Public website and SEO job listings on apex domain; candidate application under /career, employer on employer subdomain, Super Admin on admin subdomain. Initially one Next.js codebase with logical separation; actual host routing deferred to infrastructure setup. Domain name, backend, cookie/session design and deployment topology remain pending. Subdomains do not substitute for server-side authorization. This decision does not authorize migration or deployment.

## D-002 — Selective hybrid frontend migration
Status: approved by product owner, 2026-12-04. Use incremental component-first migration with individual reuse/refactor/rebuild decisions based on quality. Preserve approved visuals and immutable design-reference. Consolidate duplicated patterns, isolate labelled deterministic fixtures, document missing functionality rather than inventing it. Require strict type checks, automated tests and visual comparison per module. Document component decisions; obtain owner approval for intentional visual or business-function changes. No backend or migration execution authorized by this decision alone. Specific component library, routing implementation and test thresholds remain pending.

## D-003 — Proprietary design system on proven foundations
Status: approved by product owner, 2026-12-04. Build a branded shared design system using Tailwind CSS, shadcn/ui and Radix UI where appropriate. Centralize tokens, typography, spacing, motion, core and advanced components, responsive patterns, accessibility and proprietary AI/career components. Maintain internal component documentation, previews and states. Reuse approved components across candidate, employer and admin experiences. Preserve Figma visual intent; intentional deviations require approval. Verify exact dependency versions and compatibility during foundation milestone. This resolves the component foundation decision, not App Router, dependency removal or implementation authorization.

## D-004 — Intelligent hybrid rendering
Status: approved by product owner, 2026-12-04. Use Next.js App Router, server components by default and client components for necessary interactivity. Select static generation, server rendering, incremental regeneration and caching according to public content freshness and module requirements. Never place private or tenant-specific data in shared public caches. Interactive dashboards and wizards may use client islands; AI streaming, messaging and interview real-time services are future milestones. Document rendering choices per module. No backend, real-time service or migration execution authorized by this decision alone. D-003 resolves component foundation; D-004 resolves App Router and rendering strategy; remaining dependency and mock-session decisions are pending.

## D-005 — Backend-independent contract-driven frontend
Status: approved by product owner, 2026-12-04. Separate presentation, application interactions/state, typed service contracts and data access. Use isolated, deterministic, explicitly labelled mock providers during migration; replace with real API adapters after backend approval. Contracts are provisional, not final API or database specifications. Provide consistent loading, empty, error/retry, permission-denied, incomplete-data, expired-session, processing, insufficient-evidence and success states as applicable. Never fabricate operational or AI results. Keep private data out of shared caches. No backend implementation or migration execution authorized by this decision alone.

## D-006 — Authentication architecture with isolated development simulation
Status: approved by product owner, 2026-12-04. Prepare provisional authentication interfaces, mock sessions, role-aware navigation, development route guards, permission-aware components, simulated tenant context, registration, verification, recovery and MFA interfaces. Provide a development-only control panel for test personas and scenario states. Restrict access to authorized testers in isolated environments; exclude mock authentication and control panel from production builds, fail closed, and never connect them to real candidate data. Mock guards are not security controls. Real identity provider, authorization matrix, tenant isolation and session security remain pending backend approval. No implementation authorized by this decision alone.

## D-007 — Continuous quality assurance and milestone approval gates
Status: approved by product owner, 2026-12-04. Require applicable build, strict type checking, lint, formatting, unit, integration, Playwright browser, visual regression, responsive, accessibility, security and performance checks. Use targeted tests during development and broader regression at milestone gates. Configure GitHub Actions and branch protection in an approved foundation task. Record commands, results, skipped checks and limitations. Claude implements and fixes findings; ChatGPT independently reviews available evidence and code; owner performs acceptance and approves merge. No automatic merge or progression. Define measurable thresholds per milestone; no invented test results. CI and branch protection are not yet configured. This decision alone does not authorize implementation.

## D-008 — Controlled multi-environment architecture
Status: approved by product owner, 2026-12-04. Progressively establish development, staging, production and temporary PR previews where appropriate. Use automated CI/CD with restricted deployment credentials, isolated configuration and data, authorized reviewer access and synthetic test data outside production. Development simulation is excluded from production builds. Require owner approval for production releases, monitoring and rollback readiness. No unrestricted server access. Hosting provider, server sizing, deployment technology, budget and preview implementation remain pending. No infrastructure or deployment execution authorized by this decision alone.

## D-009 — Controlled migration and improvement management
Status: approved by product owner, 2026-12-04. Within an explicitly assigned migration scope, resolve TypeScript, broken existing navigation, duplication, responsive, accessibility, hydration and verified unnecessary dependency defects. Preserve approved visual intent. Seek owner approval for significant visual changes, navigation restructuring, placeholder completion, new interactions, changed journeys, screen consolidation or removal. Defer real authentication, database, AI, payments, messaging, actual applications and external integrations to approved future milestones. Maintain an improvement register with category, priority, evidence, approval requirement, assigned milestone and resolution status. Do not treat this decision as authorization to start migration or expand scope.

## D-010 — Structured AI engineering governance
Status: approved by product owner, 2026-12-04. Owner retains final product, architecture, budget, merge and release authority. ChatGPT specifies and independently reviews; Claude implements approved tasks, tests and fixes. GitHub is the single source of truth. Routine naming, optimization, tests and scoped defect fixes are delegated; new dependencies, product features, architecture, business logic, significant design changes and removals require approval. Report changed files, actual test evidence, limitations, assumptions and recommendations; stop at task end. No automatic progression, merge or deployment. Governance does not itself authorize implementation.

## D-011 — Foundation-first migration execution
Status: approved by product owner, 2026-12-04. Execute frontend migration through 16 focused milestones (1.1–1.16) as defined in ROADMAP.md, subdividing where needed. Each requires explicit scope, deliverables, acceptance criteria, applicable tests, independent review and owner approval. Complete outstanding import verification and governance approval before starting. Backend architecture need not be finalized for frontend migration; no real backend or production deployment authorized. This decision approves sequencing, not execution.

## D-012 — Configurable brand architecture
Status: approved by product owner, 2026-12-04. Centralize platform name, logo variants, favicon, tagline, brand colors, typography, domain configuration, SEO defaults and social assets in one typed brand configuration (`frontend/src/config/brand.ts`). Prepare, but do not implement, future email branding. The permanent brand name remains undecided: use a clearly temporary, configurable identity; do not hardcode any candidate name (including Buraq) or invent a permanent logo. Changing the brand must require edits in one place only.

## D-013 — Extensible theme architecture
Status: approved by product owner, 2026-12-04. Provide light, dark and system-preference themes with persistent user preference, hydration-safe initialization, prevention of theme flicker and WCAG AA contrast. Structure themes so future high-contrast and enterprise (tenant) themes can be added as data, without implementing them now.

## D-014 — Global typography
Status: approved by product owner, 2026-12-04. Establish English and Arabic typography foundations, language-specific font configuration, responsive typography, RTL/LTR readiness and a path to further languages. Fonts are locally hosted and appropriately licensed. Full translations and localized routing are excluded.

## D-015 — Adaptive density
Status: approved by product owner, 2026-12-04. Provide density tokens with defaults of comfortable (candidate), standard (employer) and compact (Super Admin), responsive density adjustments and readiness for a future user preference. Every density keeps accessible interaction target sizes.

## D-016 — Intelligent adaptive motion
Status: approved by product owner, 2026-12-04. Centralize durations, easing and transitions with context-specific motion guidelines. Respect reduced-motion preferences and performance constraints (animate composited properties).

## D-017 — Unified AI intelligence design
Status: approved by product owner, 2026-12-04. Define semantic visual tokens and guidelines that distinguish AI-generated insights, inferred information, verified evidence, uncertainty, recommendations, processing and human oversight. Visual language only: no AI functionality and no fabricated confidence values or results.

## D-018 — Proprietary Design System Studio
Status: approved by product owner, 2026-12-04. Provide an internal, interactive studio previewing design tokens, themes, typography, density, motion, RTL/LTR and the AI visual language, extended with components from Milestone 1.4. The studio is excluded from production builds and from public access.

## D-019 — Multi-layer design tokens
Status: approved by product owner, 2026-12-04. Organize tokens in primitive, semantic, component and experience layers, defined once in typed configuration and integrated with Tailwind CSS 4. Support centralized brand changes and theme overrides without duplicating token definitions.
