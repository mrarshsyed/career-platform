# frontend/

Next.js (App Router) + strict TypeScript + Tailwind CSS application. **Foundations (Milestones 1.1–1.3) and the Package 1 shared application foundation:** shared components, the public landing page, development-only candidate/employer/Super Admin shell previews, lint, format, unit, component, browser, accessibility and visual tests, plus design tokens, themes, typography, density, motion, AI visual language, a temporary brand configuration and the internal Design System Studio. No product screens, navigation, authentication, data or AI.

- Visual and UX source of truth: `../design-reference/` (read-only, never modify).
- Decisions, versions and rationale: [`../docs/FRONTEND_FOUNDATION.md`](../docs/FRONTEND_FOUNDATION.md).
- Tests and CI: [`../docs/TESTING_AND_CI.md`](../docs/TESTING_AND_CI.md).
- Design system foundations (tokens, themes, brand, studio): [`../docs/DESIGN_SYSTEM.md`](../docs/DESIGN_SYSTEM.md).

Design System Studio (development builds only): run `pnpm dev` and open http://localhost:3000/design-system (component gallery: `/design-system/components`).

Shell previews (development builds only, no authentication, no data): `/career`, `/employer`, `/admin`. Staging and production builds do not contain them (`pnpm verify:studio-excluded`).

## Requirements

- Node.js 22 (see `.nvmrc`)
- pnpm 10.28.0 (pinned in `package.json` `packageManager`; `corepack enable` selects it)

## Setup

```bash
cd frontend
pnpm install --frozen-lockfile
cp .env.example .env.local   # needed for local `pnpm build`; `pnpm dev` works without it
```

## Commands

| Command                       | Purpose                                                                        |
| ----------------------------- | ------------------------------------------------------------------------------ |
| `pnpm dev`                    | Development server (Turbopack) on http://localhost:3000                        |
| `pnpm build`                  | Production build (requires `NEXT_PUBLIC_APP_ENV`, see below)                   |
| `pnpm start`                  | Serve the production build (run `pnpm build` first)                            |
| `pnpm typecheck`              | Generate route types, then strict `tsc --noEmit`                               |
| `pnpm lint`                   | ESLint (Next.js, TypeScript type-checked, jsx-a11y strict), zero warnings      |
| `pnpm format:check`           | Prettier check (`pnpm format` rewrites)                                        |
| `pnpm test`                   | Vitest unit and component tests                                                |
| `pnpm test:e2e`               | Playwright browser, accessibility (axe-core) and visual tests                  |
| `pnpm audit:deps`             | Dependency audit; fails on high or critical advisories                         |
| `pnpm tokens:generate`        | Regenerate `src/styles/tokens.css` from `src/design-system/tokens`             |
| `pnpm verify:studio-excluded` | Check a staging/production build has no Design System Studio or shell previews |

Use `--port <n>` after `pnpm dev` or `pnpm start` to change the port. Details, browser matrix and screenshot baseline rules: [`../docs/TESTING_AND_CI.md`](../docs/TESTING_AND_CI.md).

## Environment variables

| Variable                  | Values                                 | Default                                    | Notes                                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_ENV`     | `development`, `staging`, `production` | `development` in `next dev` and tests only | Inlined at build time. **Required for production builds**: `next build` fails when it is unset or invalid, so a deployed staging or production build can never silently become `development`. For local production builds set it to `development` (e.g. `.env.local`). |
| `NEXT_PUBLIC_SITE_URL`    | absolute `http(s)` URL                 | `http://localhost:3000` (brand config)     | Canonical origin for metadata. The production domain is not decided. Invalid values fail the build.                                                                                                                                                                    |
| `NEXT_TELEMETRY_DISABLED` | `1`                                    | unset                                      | Optional opt-out of Next.js telemetry.                                                                                                                                                                                                                                 |

Never commit `.env` or `.env.local`. Never put secrets in `NEXT_PUBLIC_` variables.

## Structure

```
e2e/              Playwright browser, accessibility and visual tests
  __screenshots__/  committed screenshot baselines (rendered in CI container)
src/
  app/            App Router routes only (thin); currently the placeholder page
  config/         typed configuration (env, brand, site, studio)
  design-system/  tokens, theme, fonts, brand mark, motion, studio (1.3)
  fonts/          self-hosted font files and OFL licenses
  styles/         generated tokens.css (do not edit)
  components/     shared design-system components (Milestone 1.4)
  lib/            shared utilities, service contracts, adapters
  modules/
    public/       public website and SEO listings
    candidate/    candidate application (/career)
    employer/     employer application (employer subdomain)
    admin/        Super Admin application (admin subdomain)
```

Unit and component tests sit next to the code as `*.test.ts(x)`.

Import with the `@/` alias, for example `import { publicEnv } from "@/config/env"`.
