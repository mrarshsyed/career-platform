# AGENTS.md — Shared Engineering Instructions

These rules apply to every contributor, human or AI agent, working in this repository.

## Project

- Product: an **AI-powered Career Operating System** (not a job board, ATS or social network). Commercial name not final.
- Delivered in **controlled milestones**. Each milestone is reviewed and explicitly approved before the next one begins.
- Roles: the product owner approves scope. ChatGPT acts as product architect and independent technical reviewer. The implementing engineer (e.g. Claude Code) executes approved milestones only.

## Approved decisions (do not change without written authorization)

| Area | Decision |
|---|---|
| Frontend | Next.js + TypeScript (to live in `frontend/`) |
| Visual/UX reference | `design-reference/`: original Figma export, **read-only** |
| Backend | Django/DRF, PostgreSQL/pgvector, Redis/Celery, private S3 (D-021–027). Implement only within an explicitly approved package. |
| Hosting / infrastructure | OVH, Docker, Nginx, Cloudflare, AWS S3 (D-025–026). Allocation pending; no deployment without approval. |

Read `docs/DECISIONS.md` and `docs/ENGINEERING_GOVERNANCE.md` before work. Approved decisions:

| ID | Decision |
|---|---|
| D-001 | Hybrid application URL architecture (public apex, `/career`, employer and admin subdomains) |
| D-002 | Selective hybrid frontend migration |
| D-003 | Proprietary design system on Tailwind CSS, shadcn/ui and Radix UI |
| D-004 | Intelligent hybrid rendering (App Router, server components by default) |
| D-005 | Backend-independent, contract-driven frontend with labelled mock providers |
| D-006 | Authentication architecture with isolated development simulation |
| D-007 | Continuous quality assurance and milestone approval gates |
| D-008 | Controlled multi-environment architecture |
| D-009 | Controlled migration and improvement management |
| D-010 | Structured AI engineering governance |
| D-011 | Historical foundation-first sequence; future sequencing superseded by D-060 |
| D-012 | Configurable brand architecture (temporary identity; permanent name undecided) |
| D-013 | Extensible theme architecture (light, dark, system) |
| D-014 | Global typography (English and Arabic, RTL/LTR readiness) |
| D-015 | Adaptive density (comfortable, standard, compact) |
| D-016 | Intelligent adaptive motion (reduced-motion aware) |
| D-017 | Unified AI intelligence design (visual language only) |
| D-018 | Proprietary Design System Studio (never in production builds) |
| D-019 | Multi-layer design tokens (primitive, semantic, component, experience) |

The table above is the historical foundation subset. The complete authoritative register is D-001–D-060 in `docs/DECISIONS.md`. Read `docs/product/MASTER_PRODUCT_BLUEPRINT.md` and `docs/delivery/PRODUCTION_LAUNCH.md` before scoped work. Read `docs/PRODUCT_VISION.md` and relevant domain specifications as needed. Pending decisions remain in the decision register; resolve conflicts with the owner. No approved architectural direction alone authorizes implementation.

## Mandatory rules

1. Never modify approved architecture without authorization.
2. Never introduce backend technologies (or any new dependency) without approval.
3. Never commit credentials, secrets, `.env` files, keys or real personal data.
4. Never report simulated functionality as operational. Say clearly what is **implemented**, **simulated** or **missing**.
5. Never fabricate test, build or audit results. Record commands run and their real output.
6. Never silently bypass or suppress build, type or lint errors. Document them or fix them within approved scope.
7. Never remove existing screens or features without authorization.
8. Never deploy to production without explicit approval.
9. Never push directly to `main`. Use a feature branch named `milestone/<n>-<slug>` and open a pull request. Do not merge your own PR.
10. Document all assumptions, limitations and technical decisions in `docs/`.
11. Preserve `design-reference/` exactly as imported. Run or build it only from a copy outside the repository.

## Working agreement

- **Scope discipline:** do only what the current milestone specifies. Write ideas for later work down as recommendations; do not implement them.
- **Stop at milestone end** and wait for review and approval.
- **Evidence:** put logs, screenshots and reports under `docs/audit-logs/` and `docs/screenshots/` (or a milestone-specific folder).
- **Status:** update `docs/PROJECT_STATUS.md` at the end of every milestone.
- **Commits:** small, descriptive and scoped to the milestone.

## Repository map

```
design-reference/   original Figma export (read-only)
frontend/           Next.js app (foundation 1.1; tests and tooling 1.2; design foundations 1.3)
.github/            CI workflows, Dependabot, proposed branch ruleset
backend/            future backend (approved stack; implementation pending)
infrastructure/     future deployment config
docs/               documentation and evidence
```

## Quality bar for future code (once frontend work is approved)

- TypeScript `strict` with zero errors; lint and format clean; CI green before review (`docs/TESTING_AND_CI.md`).
- Visual parity with `design-reference/` unless a deviation is documented and approved.
- Accessibility: labelled controls, keyboard operable, reduced-motion respected, axe checks pass.
- No mock data inside components. Fixtures live behind typed data interfaces.

## Delegated authority
Routine naming, scoped optimization, test implementation and approved-scope defect fixes are delegated. New features, dependencies, architecture, business logic, significant visual changes and removals require owner approval. Maintain `docs/IMPROVEMENT_REGISTER.md`. Report changed files, actual test evidence, limitations, assumptions, technical decisions and recommendations. Stop at task end. GitHub is the single source of truth. Owner approves merges and releases.
