# Known Issues — Figma Design Reference

Findings from Milestone 0.1 on the **unmodified** export in `design-reference/`. **None of these have been fixed**: that was out of scope for this milestone, which did not allow modifying the source.
Raw evidence is in `docs/audit-logs/`.

**Severity scale (for carrying this code into production):**
- **Critical**: blocks any production use, or poses a security or data risk.
- **High**: must be resolved during migration.
- **Medium**: should be resolved during migration.
- **Low**: clean-up.

---

## Critical

| ID | Issue | Evidence | Disposition |
|---|---|---|---|
| C-01 | **No authentication or authorization.** Sign-in accepts anything; email verification auto-completes after 3 s; no session; no route guards. The Super Admin console is linked from the public landing page and the candidate avatar menu. | `candidate/Auth.tsx:377,426`; `candidate/Landing.tsx:51`; `candidate/CandidateLayout.tsx:187` | Requires an approved auth design (backend decision). Interim mock session recommended for migration. |
| C-02 | **No backend, persistence or real AI.** All data is hard-coded; every "save", "apply", "parse" and "AI" result is simulated. | `FIGMA_SOURCE_AUDIT.md` §10.2 | By design for a prototype. Must never be presented as operational. |
| C-03 | **No real URLs.** `MemoryRouter` keeps routing in memory: no deep links, refresh resets to landing, browser back/forward broken. | `App.tsx:46` | Resolved by Next.js App Router migration. |
| C-04 | **1 critical dependency advisory**: `tar` ≤ 7.5.18 (DoS) via `@tailwindcss/vite → @tailwindcss/oxide`. Build-time only; not shipped to browsers. | `audit-logs/pnpm-audit.txt` | Resolved by fresh, current dependencies in `frontend/`. Do not run the export's toolchain on untrusted archives. |

## High

| ID | Issue | Evidence |
|---|---|---|
| H-01 | **47 TypeScript errors** under the project's own `strict` config. `vite build` does not type-check, so the build passes anyway. Files: AIApply (20), Applications (20), Sidebar (4), Notifications (1), Components (1), `vite.figma.config.ts` (1). | `audit-logs/tsc-noEmit.log` |
| H-02 | **40 high-severity advisories.** Runtime-relevant: `react-router` 7.13.0 (9 high, 8 moderate, 1 low: constructor injection via turbo-stream, open redirect, CSRF), `lodash` via recharts (code injection in `_.template`). Build-time: `tar`, `rollup`, `postcss`, `picomatch`, `nanoid`, `source-map-js`, `browserslist`. | `audit-logs/pnpm-audit.txt` |
| H-03 | **Admin/recruiter shell is not responsive.** The fixed 256 px sidebar leaves about 130 px of content on a 390 px phone; 35 files have no breakpoints. | `screenshots/mobile-dashboard.jpg` |
| H-04 | **Shared component library unused.** 48 shadcn/ui primitives are never imported; all 26 candidate pages (about 19.6k lines) implement UI inline; about 10 primitives are re-declared across files. | `FIGMA_SOURCE_AUDIT.md` §7, §15 |
| H-05 | **About 209 of 582 buttons (36%) have no handler.** Worst: OrganizationDetail 19, JobCreate 18, Components 15, TopNav 14, Profile 11. | Static JSX scan |
| H-06 | **Accessibility.** Inputs without labels (e.g. ProfileEdit 11/11, Candidates 10/10, AI Apply 9/15), unnamed icon-only buttons (Inbox 16, Candidates 14, AI Trust 13), 15 clickable non-interactive elements, no `prefers-reduced-motion` support, missing or duplicate `<h1>`, no `<main>` in candidate shell, no live regions. | `audit-logs/render-results.json`, §12 of audit |
| H-07 | **Forms lack semantics and validation.** Only 2 `<form>` elements in the app; auth has no validation (password confirmation not compared); `react-hook-form` installed but unused. | `FIGMA_SOURCE_AUDIT.md` §9 |
| H-08 | **Nondeterministic render.** `Math.random()` inside render in `CandidateDetailPanel` (scores change on every re-render) will cause hydration mismatches under SSR. | `components/candidates/CandidateDetailPanel.tsx:671,675` |
| H-09 | **Monolithic files.** 7 page files exceed 1,000 lines (Onboarding 2,403), mixing data, sub-components and logic. | `FIGMA_SOURCE_AUDIT.md` §3 |

## Medium

| ID | Issue | Evidence |
|---|---|---|
| M-01 | `/jobs/:id` falls back to job #1 for unknown ids (silent wrong data). | `pages/JobDetail.tsx:81`; `/jobs/999` renders "Senior Software Engineer" |
| M-02 | `/candidate/opportunities/:id` ignores the id: every opportunity opens the same detail page. | `pages/candidate/OpportunityDetail.tsx` (no `useParams`) |
| M-03 | No 404 route: unknown paths render a blank page. | Router warning `No routes matched location "/does-not-exist"` |
| M-04 | 6 admin routes are "Coming Soon" placeholders (Recruiters, AI Insights, Analytics, Assessments, Reports, Settings). | `App.tsx:62-71` |
| M-05 | Mobile horizontal overflow at 390 px: Inbox (557 px, layout broken), Skills (447), Interview (438), Resume Intelligence (397). | `screenshots/mobile-candidate_inbox.jpg` |
| M-06 | Conflicting design tokens: shadcn `--primary: #030213` (near-black) vs brand `--color-primary-*` (indigo); 167 hex literals and 550 arbitrary Tailwind values in TSX. | `styles/theme.css`, `styles/design-tokens.css` |
| M-07 | 12 unused dependencies, including the full MUI + Emotion stack. | `FIGMA_SOURCE_AUDIT.md` §2 |
| M-08 | `@types/react@19` paired with `react@18`. | Installed versions |
| M-09 | One 1.75 MB (408 KB gzip) JS chunk with no code splitting; Vite warns about chunk size. | `audit-logs/vite-build.log` |
| M-10 | No linter, no tests, no CI; 123/124 source files fail the project's own `oxfmt --check`. | `audit-logs/oxfmt-check.log` |
| M-11 | Dead navigation: recruiter/candidate sidebar variants (never rendered) link to non-existent `/pipeline`, `/ai-matching`, `/applications`, `/skills`. Also causes the Sidebar TS errors. | `components/Sidebar.tsx:160-260` |
| M-12 | Orphan routes with no inbound link: `/candidate/intelligence`, `/candidate/skills`; they overlap with Grow tabs. | Link scan |
| M-13 | Breadcrumb map is incomplete (detail pages, `/user-management`, `/brand-kit`, `/components` show "Dashboard"). | `hooks/useBreadcrumbs.ts` |
| M-14 | Object passing through router state (`location.state.job/tenant`) cannot survive reloads or SSR. | `pages/Jobs.tsx:325`, `pages/Organizations.tsx:174` |
| M-15 | Fonts loaded from Google at runtime (privacy, performance); no CSP. | `styles/fonts.css` |
| M-16 | Admin create-user flow has the admin type the user's initial password. | `components/users/CreateUserModal.tsx:150-160` |
| M-17 | Dark mode tokens defined, but no `dark:` styles or toggle (half-implemented). | `styles/theme.css:48` |

## Low

| ID | Issue |
|---|---|
| L-01 | 16 `console.log` stand-ins for actions (UserManagement, Candidates, Organizations, Components, SuperAdminDashboard). |
| L-02 | 85 `key={index}` usages; 32 `any`/`as any`. |
| L-03 | Page title is "Figma Make App"; `robots: noindex` in `site.json`. |
| L-04 | Placeholder brand "CareerAI" with two different logo marks (Sparkles vs Zap). |
| L-05 | `/users` and `/user-management` are duplicate routes. |
| L-06 | Unused files/components: `globals.css` (empty), `default_shadcn_theme.css`, `EmptyState`, `LoadingState`, `StatsCard`, `AIInsightCard`, `ProgressTrackerWidget`, `ImageWithFallback`. |
| L-07 | `ROUTING_GUIDE.md` documents `BrowserRouter`; code uses `MemoryRouter`. |
| L-08 | `.mise.toml` pins pnpm 10.34.3; the audit environment used pnpm 10.28.0 (install and build were unaffected). |
| L-09 | Nested `design-reference/.gitattributes` routes any future images in that folder to Git LFS. |
| L-10 | Landing page has one CTA pointing to `#`. |

---

## Build and runtime results (summary)

| Check | Result |
|---|---|
| `pnpm install --frozen-lockfile --ignore-scripts` | ✅ Success (3.8 s). Lockfile consistent with `package.json`. |
| `pnpm run build` (`vite build --config vite.figma.config.ts`) | ✅ Success, 2,685 modules, 6.7 s. ⚠ 1 warning: chunk > 500 kB. |
| `tsc --noEmit -p .` | ❌ **47 errors** (exit 2) |
| Lint | ⚪ Not possible: no linter configured in the export |
| `oxfmt --check src` | ❌ 123 of 124 files not formatted |
| `pnpm audit` | ❌ 62 advisories (1 critical, 40 high, 19 moderate, 2 low) |
| Render production build (`vite preview`) | ✅ Landing renders at desktop and mobile; **0 console errors**, 0 failed requests |
| Render all 47 routes × 2 viewports (dev server + audit-only router shim) | ✅ All routes render; **0 page errors, 0 console errors**; 1 expected router warning for an unknown path |

### TypeScript errors (verbatim locations)

| Location | Code | Message (truncated) |
|---|---|---|
| src/app/components/Sidebar.tsx(322,34) | TS2339 | Property 'highlight' does not exist on type … |
| src/app/components/Sidebar.tsx(333,79) | TS2339 | Property 'highlight' does not exist on type … |
| src/app/components/Sidebar.tsx(337,37) | TS2339 | Property 'badge' does not exist on type … |
| src/app/components/Sidebar.tsx(345,41) | TS2339 | Property 'badge' does not exist on type … |
| src/app/pages/Components.tsx(98,19) | TS2739 | Tenant literal missing required properties |
| src/app/pages/candidate/AIApply.tsx(137,83) | TS2345 | Argument of type 'number' is not assignable to parameter of type 'never' |
| src/app/pages/candidate/AIApply.tsx(139–158) | TS7006 ×14 | Parameters implicitly `any` (list, setList, value, setValue, tag, t, e, id) |
| src/app/pages/candidate/AIApply.tsx(159,19/33) | TS2322 ×2 | Type 'any' is not assignable to type 'never' |
| src/app/pages/candidate/AIApply.tsx(229,236,237) | TS7053 ×3 | String index on `{ applied; recommended; skipped }` |
| src/app/pages/candidate/Applications.tsx(241–983) | TS7006/TS7031 ×17 | Parameters/binding elements implicitly `any` |
| src/app/pages/candidate/Applications.tsx(404,34/57) | TS2339 ×2 | Property 'note' does not exist on `{ name; date }` |
| src/app/pages/candidate/Applications.tsx(956,18) | TS7053 | Implicit `any` index |
| src/app/pages/candidate/Notifications.tsx(342,9) | TS2322 | `key: string` not assignable to `"week" \| "today" \| "yesterday"` |
| vite.figma.config.ts(86,51) | TS2349 | Expression is not callable (type `never`) |

Full output: `docs/audit-logs/tsc-noEmit.log`.
