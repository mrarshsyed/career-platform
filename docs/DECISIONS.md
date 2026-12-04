# Decision register
Confirmed: greenfield production project; original Figma source preserved; Next.js + TypeScript frontend; candidate and employer/admin experiences separated; lifelong career intelligence vision; Claude implements approved tasks, ChatGPT specifies/reviews, owner approves; no automatic milestone progression or production deployment.
Established direction, not implementation approval: candidate freemium/employer paid; Digital Twin, Career Agent, skill verification, explainable matching, optional auto-apply, interview practice, lifelong growth, future Recruix integration.
Pending owner decisions: brand/domain, exact implementation contracts and versions, server allocation, provider credentials and privacy terms, pricing, legal policies, job sources, visual tolerance and final launch acceptance. D-020–D-060 resolve high-level backend, identity, tenancy, AI and hosting direction; historical pending references are superseded where inconsistent.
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

## D-020 — Security by Design and Zero Trust
Status: approved by product owner in conversation; consolidated 2026-12-04. OWASP ASVS L2 baseline; defense in depth, server authorization, tenant isolation, privileged MFA, secure sessions, private malware-scanned documents, encrypted backups and restore tests, rate limits, secret management, audit and monitoring. Treat AI inputs and outputs as untrusted; enforce tool permissions, structured validation, injection and leakage tests, provider privacy and quotas. No unresolved critical/high-risk findings at release; legal and independent security review required.
Architecture approval is not implementation or release authorization.

## D-021 — Modular backend architecture
Status: approved by product owner in conversation; consolidated 2026-12-04. Django/DRF modular monolith, Next.js frontend, PostgreSQL/pgvector, Redis/Celery, private S3, provider-independent AI gateway, Docker/Nginx/Cloudflare. Exact versions and contracts pending.
Architecture approval is not implementation or release authorization.

## D-022 — Hybrid identity
Status: approved by product owner in conversation; consolidated 2026-12-04. Established Django authentication libraries, verified email, recovery, session revocation, privileged MFA mandatory, candidate MFA optional; future federation/passkeys. No custom authentication protocols.
Architecture approval is not implementation or release authorization.

## D-023 — Hybrid multi-tenancy
Status: approved by product owner in conversation; consolidated 2026-12-04. Shared PostgreSQL with global candidate-owned profiles, tenant-owned employer records, consent-scoped access, server authorization and applicable RLS; isolate caches, tasks, storage, search and AI. Future dedicated enterprise databases.
Architecture approval is not implementation or release authorization.

## D-024 — Multi-provider AI gateway
Status: approved by product owner in conversation; consolidated 2026-12-04. Task-specific model routing, approved fallbacks, versioned prompts, structured validation, cost budgets, quotas, quality monitoring and emergency disable; encrypted backend-only credentials.
Architecture approval is not implementation or release authorization.

## D-025 — Hybrid cloud-ready infrastructure
Status: approved by product owner in conversation; consolidated 2026-12-04. Isolated Docker environments, Nginx/Cloudflare, private database and Redis, private object storage, restricted deployment credentials, encrypted offsite backups, restore tests and scalable workers. No Kubernetes initially.
Architecture approval is not implementation or release authorization.

## D-026 — Self-hosted OVH and AWS S3
Status: approved by product owner in conversation; consolidated 2026-12-04. Use existing or allocated OVH infrastructure and AWS S3; avoid additional managed subscriptions where practical. Server allocation, sizing, residency and costs pending.
Architecture approval is not implementation or release authorization.

## D-027 — Kimi-first AI
Status: approved by product owner in conversation; consolidated 2026-12-04. Kimi first through configurable gateway; benchmark accuracy, latency, cost and privacy before real data; other providers later.
Architecture approval is not implementation or release authorization.

## D-028 — Progressive onboarding
Status: approved by product owner in conversation; consolidated 2026-12-04. Verified accounts may browse and use getting-started dashboard before completion; applications require applicable mandatory profile and CV; auto-apply separately authorized.
Architecture approval is not implementation or release authorization.

## D-029 — Adaptive profile
Status: approved by product owner in conversation; consolidated 2026-12-04. Requirements adapt to graduates, experienced professionals, career changers and returners. Verified email, name, location, applicable professional information and CV; optional fields do not block. Job-specific eligibility separate.
Architecture approval is not implementation or release authorization.

## D-030 — Career document ecosystem
Status: approved by product owner in conversation; consolidated 2026-12-04. Digital Twin source of truth, preserve original CV, versions, candidate-approved generated/tailored CVs, immutable application snapshots, PDF/DOCX; no fabricated facts. Manual profile may generate CV.
Architecture approval is not implementation or release authorization.

## D-031 — Continuous career intelligence
Status: approved by product owner in conversation; consolidated 2026-12-04. Event-driven, scheduled and on-demand analysis, incremental recalculation, freshness, history, deduplication, budgets and correction. Initial event/on-demand; scheduled market analysis later.
Architecture approval is not implementation or release authorization.

## D-032 — Evidence-based scoring
Status: approved by product owner in conversation; consolidated 2026-12-04. Separate Profile Strength, Career Strength, Job Match and Opportunity Readiness; deterministic/contextual evidence and AI explanation, versioning, insufficient-data states, fairness, no hiring probability. Weights pending.
Architecture approval is not implementation or release authorization.

## D-033 — Multidimensional opportunity engine
Status: approved by product owner in conversation; consolidated 2026-12-04. Structured filters, semantic similarity, weighted matching, career ranking and explanations; mandatory eligibility separate, preferences/exclusions, published active jobs only, confirmed vs inferred evidence; growth/stretch pathways later.
Architecture approval is not implementation or release authorization.

## D-034 — Autonomous application agent
Status: approved by product owner in conversation; consolidated 2026-12-04. Manual, assisted, semi-autonomous and opt-in autonomous modes; candidate controls thresholds, caps, exclusions, CV and approvals; employer permission, eligibility, dedupe, audit, pause, no invented answers. External applications only authorized integrations.
Architecture approval is not implementation or release authorization.

## D-035 — Personal Career Agent
Status: approved by product owner in conversation; consolidated 2026-12-04. Persistent contextual agent with permission-bound tools, inspectable/correctable/deletable memory, recommendations, career planning and preparation; explicit authorization for consequential actions and sharing. One orchestrator initially.
Architecture approval is not implementation or release authorization.

## D-036 — Capability Passport
Status: approved by product owner in conversation; consolidated 2026-12-04. Taxonomy and provenance: self-declared, extracted, inferred, evidence-supported, assessment verified, credential verified. Selective sharing, gaps, transferable skills and renewal; no unsupported equivalence.
Architecture approval is not implementation or release authorization.

## D-037 — Adaptive assessment ecosystem
Status: approved by product owner in conversation; consolidated 2026-12-04. Role-relevant technical, functional, communication, cognitive and practical assessments; validated rubrics, integrity, retakes, appeals and credentials; optional cognitive tests, no universal employability score. Admin question bank and studio.
Architecture approval is not implementation or release authorization.

## D-038 — Interview Mission Control
Status: approved by product owner in conversation; consolidated 2026-12-04. Briefings, scheduling, actual STAR evidence, text/voice/video practice, feedback and readiness; private practice, consent for recordings, no appearance/accent/emotion/deception scoring or covert assistance.
Architecture approval is not implementation or release authorization.

## D-039 — Lifelong growth OS
Status: approved by product owner in conversation; consolidated 2026-12-04. Career modes, goals, roadmap, learning, promotion, market, risk and simulator; candidate-confirmed employment and reversible Growth Mode; evidence-based what-if estimates.
Architecture approval is not implementation or release authorization.

## D-040 — Compensation intelligence
Status: approved by product owner in conversation; consolidated 2026-12-04. Sourced salary benchmarks, preferences, offer extraction/confirmation, compensation comparison, negotiation and relocation; no invented market data or competing offers; private strategy.
Architecture approval is not implementation or release authorization.

## D-041 — Career Memory and Evidence Vault
Status: approved by product owner in conversation; consolidated 2026-12-04. Private achievements, projects, credentials and documents; link evidence to skills, timeline, confirmed capture, authorized reuse, selective sharing, retention/export/deletion; no fabrication.
Architecture approval is not implementation or release authorization.

## D-042 — Consent-based talent discovery
Status: approved by product owner in conversation; consolidated 2026-12-04. Private default, anonymous/selective/discoverable modes, excluded employers, introduction requests and candidate acceptance; anti-harvesting, audit and rate limits; payment never overrides consent.
Architecture approval is not implementation or release authorization.

## D-043 — Hybrid employer recruitment ecosystem
Status: approved by product owner in conversation; consolidated 2026-12-04. Standalone recruitment plus future ATS-connected model; jobs, applicants, pipeline, matching, communications, interviews, offers, analytics and Hiring Agent; complement Recruix, not duplicate full ATS.
Architecture approval is not implementation or release authorization.

## D-044 — Risk-based employer verification
Status: approved by product owner in conversation; consolidated 2026-12-04. Verified email, organization profile, manual/risk-based business checks, progressive access, standard roles and invites. Unverified employers draft only; verified publishing; verification independent of paid plan; suspension and audit.
Architecture approval is not implementation or release authorization.

## D-045 — Hiring Blueprint and job lifecycle
Status: approved by product owner in conversation; consolidated 2026-12-04. Scratch/AI/upload/clone/template/import; structured requirements, mandatory/preferred/trainable skills, employer-approved AI criteria, distinct job/approval/publishing/recruitment statuses, SEO, version snapshots and authorized publishing.
Architecture approval is not implementation or release authorization.

## D-046 — Talent discovery and acquisition
Status: approved by product owner in conversation; consolidated 2026-12-04. Structured/semantic search, comparison, pools, radar and consent-based introductions; internal eligible candidates first, external licensed prospect pool separately, voluntary registration, no fake accounts or AI-only rejection.
Architecture approval is not implementation or release authorization.

## D-047 — Recruitment orchestration
Status: approved by product owner in conversation; consolidated 2026-12-04. Standard then configurable stages/statuses, transitions, roles, SLA, automation, application-specific snapshots, notes, evaluations and accurate candidate status; human oversight, withdrawal, audit and ATS record ownership.
Architecture approval is not implementation or release authorization.

## D-048 — Interview and hiring evaluation
Status: approved by product owner in conversation; consolidated 2026-12-04. Manual scheduling and standard feedback initially; later calendar, panels, self-scheduling, rubrics, independent feedback, consent-based recording and AI summaries; human decisions, private candidate practice separate.
Architecture approval is not implementation or release authorization.

## D-049 — Offer and preboarding lifecycle
Status: approved by product owner in conversation; consolidated 2026-12-04. Compensation, templates, versioned secure offers, approvals, negotiation, acceptance, preboarding and confirmed joining; candidate private strategy, no AI binding decisions; legal review and retention.
Architecture approval is not implementation or release authorization.

## D-050 — Autonomous Hiring Agent
Status: approved by product owner in conversation; consolidated 2026-12-04. Organization-aware contextual agent, advisory/assisted/semi-autonomous/authorized routine autonomy, tenant-isolated memory, scoped tools, budgets, human approval for consequential hiring actions; future consent-controlled agent collaboration.
Architecture approval is not implementation or release authorization.

## D-051 — Platform Command and Governance Center
Status: approved by product owner in conversation; consolidated 2026-12-04. Super Admin operations, users, tenants, jobs, AI/agent governance, master data, assessments, billing, communication, security, trust, analytics, infrastructure, flags and support. Granular roles, MFA, audited time-limited support, versioned configuration and rollback; no blanket private data access.
Architecture approval is not implementation or release authorization.

## D-052 — Professional Knowledge Graph and Master Data Studio
Status: approved by product owner in conversation; consolidated 2026-12-04. Central occupations, skills, industries, education, credentials, geography, languages, seniority, compensation and relationships; preserve original terms, reviewed AI enrichment, imports, synonyms, versions, merges and impact analysis. PostgreSQL relationships initially; reference dataset licensing pending.
Architecture approval is not implementation or release authorization.

## D-053 — Hybrid monetization and entitlements
Status: approved by product owner in conversation; consolidated 2026-12-04. Free candidate and employer entry, future subscriptions, credits, purchases, enterprise agreements, promotions and marketplace. Independent entitlements, quotas, auditable credit ledger, transparent pricing, no pay-to-apply or paid ranking boost. Pricing and payment provider pending.
Architecture approval is not implementation or release authorization.

## D-054 — Unified communication and engagement
Status: approved by product owner in conversation; consolidated 2026-12-04. Email, in-app, future WhatsApp/SMS/push, inbox, templates, localization, triggers, preferences, quiet hours, consent, suppression, retries, dedupe and authenticated webhooks. SES proposed; other providers pending. Essential transactional delivery independent of AI.
Architecture approval is not implementation or release authorization.

## D-055 — Growth and acquisition
Status: approved by product owner in conversation; consolidated 2026-12-04. Genuine jobs, free career tools, SEO, referrals, partnerships, licensed prospect imports and consent-based invitations; no fabricated accounts or opportunities. Track attribution, activation, retention, outcomes and costs; manual campaigns initially.
Architecture approval is not implementation or release authorization.

## D-056 — Analytics and decision intelligence
Status: approved by product owner in conversation; consolidated 2026-12-04. Separate candidate, employer and platform analytics, standardized events/metrics, authorized reports, aggregation, freshness, validated predictions with uncertainty, natural-language queries via scoped tools; PostgreSQL aggregates initially.
Architecture approval is not implementation or release authorization.

## D-057 — Open ecosystem integration hub
Status: approved by product owner in conversation; consolidated 2026-12-04. Provider adapters, versioned APIs/webhooks, scoped credentials, queues, retries, idempotency, record ownership and revocation. Recruix strategic priority, future competing ATS, Zappilo, OverSeeks, learning and credential providers; no forced dependency.
Architecture approval is not implementation or release authorization.

## D-058 — Trust, safety and digital governance
Status: approved by product owner in conversation; consolidated 2026-12-04. Employer verification, job moderation, abuse reporting, proportionate risk restrictions, human investigation and appeals, granular privacy and consent, retention/deletion across stores, evidence-specific verification, AI fairness and human oversight. UAE/GCC and international legal review; no compliance certification claim.
Architecture approval is not implementation or release authorization.

## D-059 — Global career ecosystem
Status: approved by product owner in conversation; consolidated 2026-12-04. UAE-first, global-ready country configuration, English launch, Arabic RTL foundation, currencies, UTC/time zones, localized policies, future mobility and qualification intelligence. Expansion order, languages and regional legal readiness pending.
Architecture approval is not implementation or release authorization.

## D-060 — Accelerated production launch
Status: approved by product owner in conversation; consolidated 2026-12-04. Integrated packages 0–7 supersede D-011 future sequencing; preserve completed 1.1–1.3. Real candidate intelligence, employer jobs/applications and essential admin/security at launch; progressive advanced activation. ChatGPT specifies/reviews, Claude implements/tests, owner approves; no Codex, no automatic merge/deploy. Two-to-three-day target not a guarantee; security gates mandatory. Detailed scope and contracts pending.
Architecture approval is not implementation or release authorization.

## D-061 — Transactional email provider: AWS SES
Status: approved by product owner, 2026-12-04 (Package 2A review checkpoint). AWS SES is the selected transactional email provider for verification, password recovery and invitation emails, resolving the provider question left open in D-054 for transactional mail. Scope: the choice only. Provider configuration (sending identity, domain authentication, credentials, region, sandbox exit) and any live sending require separate deployment approval. The staging delivery checks are recorded in docs/package-2a/EMAIL_DELIVERY.md. Rationale: owner selection, consistent with the SES proposal in D-054.
Architecture approval is not implementation or release authorization.

## D-062 — Public candidate registration closed by default
Status: approved by product owner, 2026-12-04 (Package 2A review checkpoint). Public candidate registration is closed by default in staging and production. A server-side switch (PUBLIC_REGISTRATION_ENABLED) gates both the registration API and the /register page; the flow stays open and testable in development and CI. Opening registration in staging or production (public registration launch) requires separate owner approval. Resolves DEC-2A-1 for this checkpoint.
Architecture approval is not implementation or release authorization.

## D-063 — Absolute session limits and MFA for every employer role
Status: approved by product owner, 2026-12-04 (Package 2A review checkpoint). Sessions have absolute deadlines from sign-in: 14 days for candidates and 12 hours for privileged sessions (any active employer membership or the platform-admin role). Later session writes never extend them, and a session that becomes privileged is limited to the privileged lifetime from its original sign-in. MFA is mandatory for every employer role and for platform administrators. Resolves DEC-2A-3.
Architecture approval is not implementation or release authorization.
