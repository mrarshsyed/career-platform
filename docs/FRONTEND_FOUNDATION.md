# Frontend foundation (Milestone 1.1)

Status: implemented on branch `milestone/1.1-nextjs-foundation`, 2026-12-04. Awaiting review and owner approval.

## Scope delivered

- Next.js App Router application in `frontend/`, strict TypeScript, Tailwind CSS v4, pnpm with committed lockfile.
- Directory structure for the public, candidate, employer and Super Admin areas (D-001), as empty, documented folders.
- `@/*` path alias, typed public environment configuration with `.env.example`, frontend `.gitignore`.
- One page at `/`, clearly marked as a **development placeholder**. It is not a product screen.
- Scripts: `dev`, `build`, `start`, `typecheck`.

Not included (excluded by the milestone): Figma screen migration, design tokens or design system, navigation, authentication or mock sessions, backend, database, AI providers, lint/format/test tooling, CI/CD, deployment.

## Dependencies

Only six packages are direct dependencies; all are part of the approved stack (Next.js, TypeScript, Tailwind CSS: AGENTS.md, D-003, D-004). No other dependency was added. Versions are pinned exactly; the lockfile pins the transitive tree (54 packages installed).

| Package | Version | Type | Why |
|---|---|---|---|
| `next` | 16.5.0 | runtime | Framework. Latest stable (`latest` tag), released 2026-12-02. |
| `react`, `react-dom` | 19.3.1 | runtime | Versions selected by `create-next-app@16.5.0`. |
| `tailwindcss` | 4.3.5 | dev | Approved styling foundation (D-003). Latest stable. |
| `@tailwindcss/turbopack` | 4.3.5 | dev | Tailwind's official Turbopack loader. It is the integration `create-next-app@16.5.0` uses; it replaces the older PostCSS setup, so no `postcss` package is needed. |
| `typescript` | 5.9.3 | dev | Latest 5.x. See decision T-3. |
| `@types/node` | 22.20.7 | dev | Matches the Node 22 runtime. |
| `@types/react`, `@types/react-dom` | 19.3.3, 19.3.0 | dev | Match React 19.3. |

Runtime and tooling: Node.js 22.23.5, pnpm 10.28.0.

`sharp` is an optional transitive dependency of Next.js (image optimisation). Its install script is not allowed to run (`pnpm-workspace.yaml` `ignoredBuiltDependencies`); image optimisation is not used yet.

Security: `pnpm audit` on 2026-12-04 reported **No known vulnerabilities found** (`docs/audit-logs/milestone-1.1/audit.log`).

## Technical decisions (routine, delegated under D-010)

| ID | Decision | Rationale |
|---|---|---|
| T-1 | Base files from `create-next-app@16.5.0` (generated in a scratch directory, then reduced by hand). | Matches the framework's own current conventions. Sample assets, Google fonts and the generated `AGENTS.md` were not copied. |
| T-2 | Exact version pins in `package.json`. | Reproducible installs; upgrades become explicit, reviewable changes. |
| T-3 | TypeScript 5.9.3, not 7.0.2. | TypeScript 7 (the native rewrite) is the npm `latest`, but `create-next-app@16.5.0` still declares `typescript ^5`. Staying on 5.x avoids an unverified toolchain combination. Re-evaluate later (IMP-013). |
| T-4 | Extra strictness: `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `allowJs: false`. | Cheaper to adopt now than after migration. |
| T-5 | `pnpm typecheck` runs `next typegen` before `tsc --noEmit`. | Next.js generates route types into `.next/`; without them a clean checkout cannot type-check. |
| T-6 | `agentRules: false` and `experimental.agentUpgrade: false` in `next.config.ts`. | By default `next dev` writes or rewrites `AGENTS.md`/`CLAUDE.md` in `frontend/`. Agent rules are governed by the root `AGENTS.md` (D-010), so generated files must not appear. The build log notes the disabled experiment (`⨯ agentUpgrade`); this is expected. |
| T-7 | `turbopack.root` pinned to `frontend/`. | The repository root contains other lockfiles (`design-reference/`); pinning prevents wrong workspace-root inference. |
| T-8 | `cacheComponents` / `partialPrefetching` **not** enabled, although the 16.5 template enables them. | They change the rendering model for every route. D-004 chooses rendering per module, so this is left for an explicit decision before screens are migrated (IMP-012). |
| T-9 | `poweredByHeader: false`, `reactStrictMode: true`, page `robots: noindex`. | Small hardening defaults; development builds should not be indexed. |
| T-10 | Environment config in `src/config/env.ts`: only `NEXT_PUBLIC_APP_ENV`, validated without a schema library, defaults to `development`, invalid values fail the build. | No secrets exist yet. Avoids a new dependency. Fails closed. |
| T-11 | Application areas live under `src/modules/<area>/`; routes in `src/app/` stay thin. Modules do not import each other. | Logical separation in one codebase per D-001, without creating routes or navigation in this milestone. |
| T-12 | No brand name in the UI or metadata. | Product name is undecided. |
| T-13 | A global `prefers-reduced-motion` rule in `globals.css`. | Accessibility baseline from AGENTS.md. No other visual tokens are defined before Milestone 1.3. |

## Assumptions

1. Node 22 remains the runtime (matches `design-reference/.mise.toml` and the environment).
2. `frontend/` is a standalone pnpm project; no root workspace is created.
3. Next.js 16.5.0 being two days old is acceptable because it carries the `latest` (stable) tag and no advisories. The previous line, 16.4.6, is a fallback if review prefers a longer-released version.

## Verification

Evidence: `docs/audit-logs/milestone-1.1/`, `docs/screenshots/milestone-1.1/`.

| Check | Command | Result |
|---|---|---|
| Clean install (empty pnpm store) | `pnpm install --frozen-lockfile` | ✅ 54 packages, exit 0 |
| Type check | `pnpm typecheck` | ✅ exit 0, no errors |
| Production build | `pnpm build` | ✅ exit 0; `/` and `/_not-found` prerendered static |
| Dependency audit | `pnpm audit` | ✅ No known vulnerabilities |
| Dev server | `pnpm dev --port 3100` | ✅ ready; `/` 200; unknown path 404 |
| Production server | `pnpm start --port 3200` | ✅ ready; `/` 200; no `X-Powered-By` header |
| Render | Playwright/Chromium 1280×800, dev and prod | ✅ heading present, Tailwind styles applied, environment `development`, 0 console errors |
| Env validation | `NEXT_PUBLIC_APP_ENV=bogus pnpm build` | ✅ build fails with a clear error (expected) |
| Design reference unchanged | `git ls-files -s design-reference \| sha256sum` before and after | ✅ identical (`5c2666b1…`), no working-tree changes |

The `ELIFECYCLE Command failed` line at the end of `dev.log` and `start.log` comes from stopping the servers with a signal after the checks. It is not a startup failure.

## Not verified

- No lint or format check: tooling is Milestone 1.2.
- Rendering was checked at one viewport in Chromium only.
- Audit results reflect the advisory database on 2026-12-04.
