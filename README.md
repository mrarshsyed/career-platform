# career-platform

An **AI-powered Career Operating System**: a long-term platform for managing a career, not just a job portal, recruitment tool or professional social network.

> The commercial product name is not final. "CareerAI" in the design reference is a placeholder.

## Current status

**Milestone 1.1 (Next.js Project Foundation) is implemented and awaiting review.** `frontend/` contains the Next.js foundation and one development placeholder page; no product screens have been migrated yet. The original Figma export in `design-reference/` is a **frontend-only prototype**: authentication, data, AI and workflows are simulated there. See [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md).

## Repository structure

| Path | Purpose |
|---|---|
| [`design-reference/`](design-reference/) | Original Figma Make export (React 18 + Vite + Tailwind 4), preserved unmodified as the approved visual/UX reference. **Do not edit.** |
| [`frontend/`](frontend/) | Next.js + TypeScript application (foundation only). Setup: [`frontend/README.md`](frontend/README.md) |
| [`backend/`](backend/) | Reserved for the future backend (stack not yet selected) |
| [`infrastructure/`](infrastructure/) | Reserved for future deployment configuration |
| [`docs/`](docs/) | Project documentation, audits, evidence |
| [`AGENTS.md`](AGENTS.md) | Shared engineering rules for all contributors and AI agents |
| [`CLAUDE.md`](CLAUDE.md) | Instructions specific to Claude Code |

## Documentation

- [`docs/PROJECT_STATUS.md`](docs/PROJECT_STATUS.md): milestone status, method, assumptions, next steps
- [`docs/FIGMA_SOURCE_AUDIT.md`](docs/FIGMA_SOURCE_AUDIT.md): full technical audit of the design reference
- [`docs/SCREEN_INVENTORY.md`](docs/SCREEN_INVENTORY.md): every route and screen, with implemented, simulated and missing status
- [`docs/FRONTEND_FOUNDATION.md`](docs/FRONTEND_FOUNDATION.md): frontend versions, dependency choices and technical decisions
- [`docs/NEXTJS_MIGRATION_ASSESSMENT.md`](docs/NEXTJS_MIGRATION_ASSESSMENT.md): recommended migration approach (pending approval)
- [`docs/KNOWN_ISSUES.md`](docs/KNOWN_ISSUES.md): severity-ranked findings and build results
- [`docs/audit-logs/`](docs/audit-logs/), [`docs/screenshots/`](docs/screenshots/): raw evidence

## Running the design reference locally (optional)

The reference is kept as exported. To view it, **copy it outside the repository first** so that no `node_modules` or build output lands in `design-reference/`:

```bash
cp -r design-reference /tmp/design-reference && cd /tmp/design-reference
```

```bash
pnpm install --frozen-lockfile --ignore-scripts
```

```bash
pnpm run dev
```

Requires Node 22 and pnpm 10. The dev server listens on `$PORT` (default 8443). The app starts on the candidate landing page. Routing is in memory, so the browser URL does not change.
