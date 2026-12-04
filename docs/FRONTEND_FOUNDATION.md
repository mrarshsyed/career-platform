# Frontend foundation (Milestone 1.1)

Status: Milestone 1.1 approved and merged to `main` (PR #3), 2026-12-04. Updated in Milestone 1.2 (testing dependencies, environment rule, corrected dependency count); those changes await review. Testing and CI details: [`TESTING_AND_CI.md`](TESTING_AND_CI.md).

## Scope delivered

- Next.js App Router application in `frontend/`, strict TypeScript, Tailwind CSS v4, pnpm with committed lockfile.
- Directory structure for the public, candidate, employer and Super Admin areas (D-001), as empty, documented folders.
- `@/*` path alias, typed public environment configuration with `.env.example`, frontend `.gitignore`.
- One page at `/`, clearly marked as a **development placeholder**. It is not a product screen.
- Scripts: `dev`, `build`, `start`, `typecheck`.

Not included in 1.1 (excluded by the milestone): Figma screen migration, design tokens or design system, navigation, authentication or mock sessions, backend, database, AI providers, lint/format/test tooling (added in 1.2), CI/CD (CI added in 1.2), deployment.

## Dependencies

### Milestone 1.1: application dependencies

Milestone 1.1 has **nine** direct packages: three runtime (`next`, `react`, `react-dom`) and six development (`tailwindcss`, `@tailwindcss/turbopack`, `typescript`, `@types/node`, `@types/react`, `@types/react-dom`). All are part of the approved stack (Next.js, TypeScript, Tailwind CSS: AGENTS.md, D-003, D-004). Versions are pinned exactly; the lockfile pins the transitive tree (54 packages installed in 1.1).

> Correction (Milestone 1.2 review finding): the 1.1 version of this document said "only six packages are direct dependencies". The correct count is nine, as listed below.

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

T-1 to T-13 are from Milestone 1.1; T-14 onward from Milestone 1.2.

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
| T-10 | Environment config in `src/config/env.ts`: only `NEXT_PUBLIC_APP_ENV`, validated without a schema library, invalid values fail the build. **Changed in 1.2 (T-21):** the `development` default now applies only to `next dev` and tests; production builds require an explicit value. | No secrets exist yet. Avoids a new dependency. Fails closed. |
| T-11 | Application areas live under `src/modules/<area>/`; routes in `src/app/` stay thin. Modules do not import each other. | Logical separation in one codebase per D-001, without creating routes or navigation in this milestone. |
| T-12 | No brand name in the UI or metadata. | Product name is undecided. |
| T-13 | A global `prefers-reduced-motion` rule in `globals.css`. | Accessibility baseline from AGENTS.md. No other visual tokens are defined before Milestone 1.3. |
| T-14 | Lint stack = `create-next-app@16.5.0` config + jsx-a11y `strict` + typescript-eslint `strictTypeChecked` + `eslint-config-prettier`; `--max-warnings=0`. | Strict from the start, while there is almost no code to fix. |
| T-15 | ESLint 10, not 9. | ESLint 9 is deprecated on npm; Next's own template uses 10. 6 bundled plugin rules crash on ESLint 10; none is enabled and a test guards that (see peer-dependency section). |
| T-16 | Prettier with `printWidth: 100`, double quotes, trailing commas, LF. | Matches the existing code, so formatting the codebase changed only Markdown tables and one line wrap. |
| T-17 | Unit/component tests colocated (`*.test.ts(x)`), Vitest globals off, explicit imports. | No ambient test globals in application types. |
| T-18 | Browser tests against a production build (`next build` + `next start`), 7 projects, no retries. | Tests what would be deployed; flakiness must be fixed, not retried away. |
| T-19 | All browser tests in CI run in the digest-pinned official Playwright container. | Identical browsers and fonts on every run make screenshot baselines reproducible. |
| T-20 | Strict screenshot comparison (`maxDiffPixels: 0`), baselines never auto-written (`updateSnapshots: "none"`). | Visual tolerance is a pending owner decision; strict is the safe default. |
| T-21 | `NEXT_PUBLIC_APP_ENV` must be explicit for production builds; validated in `src/config/app-environment.ts` and evaluated by the root layout (`data-app-environment` on `<html>`), so every route fails closed. A check in `next.config.ts` was rejected because `next typegen` loads the config in the same phase as `next build`. | Deployed staging/production cannot silently run as `development`; `next dev` stays zero-config; local production builds set the value in `.env.local`. |
| T-22 | One aggregate CI job, `CI result`, is the intended required status check. | Branch protection then needs only one check name, which stays stable when jobs change. |

## Milestone 1.2: testing and quality dependencies

All are development dependencies, approved by the Milestone 1.2 testing stack (ESLint, Prettier, Vitest, React Testing Library, Playwright, axe-core) plus necessary supporting packages. Pinned exactly; versions are the npm `latest` stable releases on 2026-12-04 unless noted. Registry metadata (versions, publish dates, peers, deprecation): `audit-logs/milestone-1.2/dependency-metadata.log`. Total installed after 1.2: see `audit-logs/milestone-1.2/install-frozen.log`.

| Package | Version | Role | Notes |
|---|---|---|---|
| `eslint` | 10.16.0 | Linter | Same major as `create-next-app@16.5.0` (`eslint: ^10`). ESLint 9.39.x is marked **deprecated / no longer supported** on npm, so 10 was chosen (T-15). |
| `eslint-config-next` | 16.5.0 | Next.js, React, Hooks, import, baseline jsx-a11y and TypeScript rules | Matches `next` exactly. Wraps its plugins with a rule-context compatibility shim for ESLint 10. |
| `eslint-plugin-jsx-a11y` | 6.10.2 | Accessibility lint rules (`strict` set) | Already a dependency of `eslint-config-next`; direct only to import its rule set. Same instance as Next's. |
| `typescript-eslint` | 8.74.0 | Type-aware rules (`strictTypeChecked`) | Already a dependency of `eslint-config-next`; direct for the config import. |
| `eslint-config-prettier` | 10.1.9 | Turns off formatting rules that conflict with Prettier | Supporting. |
| `prettier` | 3.10.2 | Formatter | Published 2026-12-03 (one day old); patch release of the 3.10 line. |
| `vitest` | 5.1.2 | Unit and component test runner | |
| `vite` | 8.4.1 | Peer of `@vitejs/plugin-react`; resolves `@/*` via `resolve.tsconfigPaths` | Direct so the peer is explicit; used only by Vitest, never for the app build (Next.js/Turbopack builds the app). |
| `@vitejs/plugin-react` | 6.3.1 | JSX transform for Vitest | Supporting. |
| `jsdom` | 31.0.1 | DOM environment for component tests | Requires Node ≥ 22.22.2 (runtime is 22.23.5). |
| `@testing-library/react` | 16.3.3 | React Testing Library | |
| `@testing-library/dom` | 10.4.2 | Required peer of React Testing Library | |
| `@testing-library/jest-dom` | 8.0.0 | DOM matchers (`toHaveTextContent`, …) | v8 is the line that supports Vitest 5. |
| `@playwright/test` | 1.65.2 | Browser tests, visual regression | Must equal the CI container tag (`mcr.microsoft.com/playwright:v1.65.2-noble`); CI checks this. |
| `@axe-core/playwright` | 4.14.1 | axe-core accessibility engine for Playwright | Brings `axe-core` 4.14.1. |

Not added: `@testing-library/user-event` (no interactive UI yet), coverage tooling (no threshold decided), `prettier-plugin-tailwindcss` (class ordering would be a formatting policy change; propose later if wanted).

### Peer-dependency warnings: investigated (IMP-014)

Fresh resolution reports three unmet peers. All come from plugins bundled by `eslint-config-next@16.5.0` that declare ESLint ≤ 9: `eslint-plugin-react` 7.37.5, `eslint-plugin-jsx-a11y` 6.10.2 and `eslint-plugin-import` 2.32.0 (`audit-logs/milestone-1.2/peer-dependencies.log`). The warnings are not suppressed.

Findings (2026-12-04):

- **No compatible release exists.** All three are at their npm `latest`. Their only other dist-tags are older pre-releases, and `eslint-config-next@canary` (16.6.0-canary.2) keeps the same version ranges. `create-next-app@16.5.0` itself pairs these plugins with `eslint ^10`.
- **Downgrading is not better.** ESLint 9.39.x, the last line those peers accept, is marked deprecated ("no longer supported") on npm.
- **Runtime test.** `eslint-config-next` wraps the plugins in a rule-context shim for ESLint 10. All 188 rules of the three plugins were run one at a time on ESLint 10.16.0 (`audit-logs/milestone-1.2/eslint-plugin-compat.log`). **182 ran correctly; 6 crash** because they call `SourceCode` methods removed in ESLint 10:
  - `react/jsx-curly-spacing`, `react/jsx-equals-spacing`, `react/jsx-one-expression-per-line`, `react/jsx-space-before-closing` (deprecated) and `react/jsx-tag-spacing` call `isSpaceBetweenTokens`.
  - `import/order` calls `getTokenOrCommentBefore`.
- **Impact on this project: none today.** None of the six is enabled by `eslint.config.mjs`; five are formatting rules that Prettier replaces. `eslint.config.test.ts` fails if any of them becomes enabled, and it also checks that the Next.js, jsx-a11y and type-aware rule sets stay active. A canary file confirms the configured rules report real errors (`eslint-canary.log`).

Decision: keep ESLint 10.16.0. Re-check when the plugins publish ESLint 10 support; Dependabot will propose those releases.

### Next.js version verification (Milestone 1.1 review finding)

Checked against npm registry metadata on 2026-12-04 (`dependency-metadata.log`):

- `next` 16.5.0 is the `latest` dist-tag (published 2026-12-02, not deprecated). Newer builds exist only on `canary` (16.6.0-canary) and `rc`/`preview` tags.
- Peers satisfied: `react`/`react-dom` `^19.0.0` ← 19.3.1; `react-dom` requires `react ^19.3.1` ← 19.3.1; optional `@playwright/test ^1.51.1` ← 1.65.2. Engine `node >=20.9.0` ← 22.23.5.
- `eslint-config-next` and `typescript-eslint` require `typescript >=4.8.4 <6.1.0` ← 5.9.3 (also rules out TypeScript 7 for now; IMP-013).
- `pnpm audit`: no known vulnerabilities.

Result: **existing versions retained**; no security or compatibility issue requires a change.

## Assumptions

1. Node 22 remains the runtime (matches `design-reference/.mise.toml` and the environment).
2. `frontend/` is a standalone pnpm project; no root workspace is created.
3. Next.js 16.5.0 being two days old is acceptable because it carries the `latest` (stable) tag and no advisories. The previous line, 16.4.6, is a fallback if review prefers a longer-released version.

## Verification (Milestone 1.1)

Milestone 1.1 evidence: `docs/audit-logs/milestone-1.1/`, `docs/screenshots/milestone-1.1/`. Milestone 1.2 evidence: `docs/audit-logs/milestone-1.2/` and `TESTING_AND_CI.md`.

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

## Not verified (Milestone 1.1)

- No lint or format check in 1.1: added in Milestone 1.2.
- Rendering was checked at one viewport in Chromium only in 1.1; Milestone 1.2 adds seven browser/viewport projects.
- Audit results reflect the advisory database on 2026-12-04.
