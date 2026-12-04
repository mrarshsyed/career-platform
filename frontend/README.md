# frontend/

Next.js (App Router) + strict TypeScript + Tailwind CSS application. **Milestone 1.1 foundation only:** one development placeholder page, no product screens, navigation, authentication, data or AI.

- Visual and UX source of truth: `../design-reference/` (read-only, never modify).
- Decisions, versions and rationale: [`../docs/FRONTEND_FOUNDATION.md`](../docs/FRONTEND_FOUNDATION.md).

## Requirements

- Node.js 22 (see `.nvmrc`)
- pnpm 10.28.0 (pinned in `package.json` `packageManager`; `corepack enable` selects it)

## Setup

```bash
cd frontend
pnpm install --frozen-lockfile
cp .env.example .env.local   # optional; all variables have safe defaults
```

## Commands

| Command | Purpose |
|---|---|
| `pnpm dev` | Development server (Turbopack) on http://localhost:3000 |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build (run `pnpm build` first) |
| `pnpm typecheck` | Generate route types, then strict `tsc --noEmit` |

Use `--port <n>` after `pnpm dev` or `pnpm start` to change the port. Lint, formatting and tests arrive in Milestone 1.2.

## Environment variables

| Variable | Values | Default | Notes |
|---|---|---|---|
| `NEXT_PUBLIC_APP_ENV` | `development`, `staging`, `production` | `development` | Inlined at build time. An invalid value fails the build. |
| `NEXT_TELEMETRY_DISABLED` | `1` | unset | Optional opt-out of Next.js telemetry. |

Never commit `.env` or `.env.local`. Never put secrets in `NEXT_PUBLIC_` variables.

## Structure

```
src/
  app/            App Router routes only (thin); currently the placeholder page
  config/         typed configuration (env.ts)
  components/     shared design-system components (Milestone 1.4)
  lib/            shared utilities, service contracts, adapters
  modules/
    public/       public website and SEO listings
    candidate/    candidate application (/career)
    employer/     employer application (employer subdomain)
    admin/        Super Admin application (admin subdomain)
```

Import with the `@/` alias, for example `import { publicEnv } from "@/config/env"`.
