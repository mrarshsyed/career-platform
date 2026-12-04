# frontend/

Next.js (App Router) + strict TypeScript + Tailwind CSS application. **Foundation only (Milestones 1.1–1.2):** one development placeholder page plus lint, format, unit, component, browser, accessibility and visual tests. No product screens, navigation, authentication, data or AI.

- Visual and UX source of truth: `../design-reference/` (read-only, never modify).
- Decisions, versions and rationale: [`../docs/FRONTEND_FOUNDATION.md`](../docs/FRONTEND_FOUNDATION.md).
- Tests and CI: [`../docs/TESTING_AND_CI.md`](../docs/TESTING_AND_CI.md).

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

| Command             | Purpose                                                                   |
| ------------------- | ------------------------------------------------------------------------- |
| `pnpm dev`          | Development server (Turbopack) on http://localhost:3000                   |
| `pnpm build`        | Production build (requires `NEXT_PUBLIC_APP_ENV`, see below)              |
| `pnpm start`        | Serve the production build (run `pnpm build` first)                       |
| `pnpm typecheck`    | Generate route types, then strict `tsc --noEmit`                          |
| `pnpm lint`         | ESLint (Next.js, TypeScript type-checked, jsx-a11y strict), zero warnings |
| `pnpm format:check` | Prettier check (`pnpm format` rewrites)                                   |
| `pnpm test`         | Vitest unit and component tests                                           |
| `pnpm test:e2e`     | Playwright browser, accessibility (axe-core) and visual tests             |
| `pnpm audit:deps`   | Dependency audit; fails on high or critical advisories                    |

Use `--port <n>` after `pnpm dev` or `pnpm start` to change the port. Details, browser matrix and screenshot baseline rules: [`../docs/TESTING_AND_CI.md`](../docs/TESTING_AND_CI.md).

## Environment variables

| Variable                  | Values                                 | Default                                    | Notes                                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_APP_ENV`     | `development`, `staging`, `production` | `development` in `next dev` and tests only | Inlined at build time. **Required for production builds**: `next build` fails when it is unset or invalid, so a deployed staging or production build can never silently become `development`. For local production builds set it to `development` (e.g. `.env.local`). |
| `NEXT_TELEMETRY_DISABLED` | `1`                                    | unset                                      | Optional opt-out of Next.js telemetry.                                                                                                                                                                                                                                 |

Never commit `.env` or `.env.local`. Never put secrets in `NEXT_PUBLIC_` variables.

## Structure

```
e2e/              Playwright browser, accessibility and visual tests
  __screenshots__/  committed screenshot baselines (rendered in CI container)
src/
  app/            App Router routes only (thin); currently the placeholder page
  config/         typed configuration (env.ts, app-environment.ts)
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
