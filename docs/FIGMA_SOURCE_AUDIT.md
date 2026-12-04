# Figma Source Audit — Milestone 0.1

| Item | Value |
|---|---|
| Source | `AI_Job_Portal_Design.zip` (Figma Make export, 479,661 bytes, 166 files) |
| Preserved at | `design-reference/` (byte-identical to the archive; verified with `diff -r`) |
| Audit date | 2026-12-04 |
| Audit scope | Import, static inspection, build, type check, format check, dependency audit, rendering of every route |
| Source modified? | **No.** All build/render work was done in a scratch copy outside the repository. |

> **Reading guide.** Throughout this document every capability is labelled as one of:
> **Implemented (frontend only)**: a real client-side interaction (state changes, navigation, UI feedback) that works in the browser.
> **Simulated**: the UI pretends an operation happened (timers, canned responses, hard-coded results). Nothing is persisted or computed.
> **Missing**: referenced, implied or required but not present.
>
> **Nothing in this export is operational.** There is no backend, API, database, authentication, AI model or file processing.

---

## 1. Import and safety review

### 1.1 Archive inspection
- The archive opened and extracted without errors. 188 entries (166 files + directories).
- **No `node_modules/`, `dist/`, build caches, `.env` files, keys, certificates or binaries** were present.
- Secret scan (patterns: `api_key`, `secret`, `token`, `password`, `bearer`, `sk-…`, `AKIA…`, private-key headers, Supabase/Firebase): **no credentials found**. Matches were UI labels only (e.g. password form fields, "Top Secret" security-clearance option, design "tokens").
- External URLs in source: Google Fonts (`fonts.googleapis.com`), placeholder profile URLs (`linkedin.com/in/...`, `aws.amazon.com/certification`) and SVG namespaces. No API endpoints.
- `pnpm-lock.yaml` contains no custom registry or tarball URLs.

### 1.2 Excluded files
**None.** The archive did not contain anything that met the exclusion criteria, so it was imported in full.

| Candidate for exclusion | Decision | Reason |
|---|---|---|
| `node_modules/`, `dist/`, caches | N/A | Not present in archive |
| `.env*`, credentials | N/A | Not present in archive |
| `.figma/` (Figma Make platform scripts) | **Kept** | Part of the original structure; contains only shell wrappers and JSON config, no secrets. Needed to re-import into Figma Make. |
| `src/imports/pasted_text/*.md` | **Kept** | Original design prompts/specs pasted into Figma Make. Useful product context. |
| `.gitattributes` (Git LFS rules) | **Kept** | Original file. Note: Git applies nested `.gitattributes` to `design-reference/` only. It routes future images in that folder to LFS (no images exist today). |
| `.gitignore` (nested) | **Kept** | Original file. It still ignores `node_modules/`, `dist/`, `.env*` inside `design-reference/`, which is the behaviour we want. |

### 1.3 Files inside the export that are agent-instruction files
`design-reference/AGENTS.md`, `design-reference/CLAUDE.md` and `design-reference/guidelines/Guidelines.md` are **Figma Make's own instructions**. They are kept for reference only. The repository-level `AGENTS.md` and `CLAUDE.md` govern this project.

---

## 2. Technology stack and dependency versions

Versions are the **resolved** versions installed from `pnpm-lock.yaml` (`pnpm install --frozen-lockfile` succeeded, so the lockfile matches `package.json`).

| Layer | Package | Version | Used by source? |
|---|---|---|---|
| Runtime | react / react-dom | 18.3.1 | Yes |
| Language | typescript | 5.9.3 (`^5.7.0`) | Yes (`strict: true`) |
| Types | @types/react / @types/react-dom | **19.2.6 / 19.3.0** | ⚠ Mismatch with React 18 |
| Bundler | vite | 6.4.6 (override) | Yes |
| Bundler plugin | @vitejs/plugin-react | 4.7.0 | Yes |
| Styling | tailwindcss / @tailwindcss/vite | 4.1.12 | Yes |
| Styling | tw-animate-css | 1.3.8 | Yes |
| Routing | react-router | 7.13.0 | Yes (`MemoryRouter`) |
| Icons | lucide-react | 0.487.0 | Yes (53 files) |
| Animation | motion | 12.23.24 | Yes (6 files) |
| Charts | recharts | 2.15.2 | Yes (5 files) |
| UI primitives | 26 × @radix-ui/*, cmdk, vaul, sonner, input-otp, embla-carousel-react, react-day-picker, react-resizable-panels, next-themes, react-hook-form, class-variance-authority, clsx, tailwind-merge | various | **Only inside `components/ui/` (shadcn), and that folder is never imported by the app** |
| Unused | @mui/material 7.3.5, @mui/icons-material 7.3.5, @emotion/react 11.14.0, @emotion/styled 11.14.1, @popperjs/core, react-popper, canvas-confetti, date-fns, react-dnd, react-dnd-html5-backend, react-responsive-masonry, react-slick | various | **Not imported anywhere** |
| Formatter | oxfmt | 0.2.0 | Configured as `pnpm format` |
| Linter | — | — | **None configured** |
| Tests | — | — | **None** |
| Toolchain pin | `.mise.toml` | Node 22, pnpm 10.34.3 | Audit ran Node 22.23.5, pnpm 10.28.0 |

---

## 3. Directory structure

```
design-reference/
├── .figma/                     Figma Make platform scripts (install/dev/deploy) and site.json
├── guidelines/Guidelines.md    Figma Make guideline stub
├── Guidelines.md               Design-system guideline (brand, colour, type, spacing) — 17 KB
├── ROUTING_GUIDE.md            Routing notes (⚠ says BrowserRouter; code uses MemoryRouter)
├── USER_MANAGEMENT_README.md   Notes on admin user-management module
├── ATTRIBUTIONS.md             shadcn/ui (MIT), Unsplash licence notes
├── default_shadcn_theme.css    Reference copy of the shadcn theme (not imported)
├── index.html                  Vite entry with Figma placeholder comments
├── package.json, pnpm-lock.yaml, pnpm-workspace.yaml, .mise.toml
├── vite.config.ts              User Vite config (React + Tailwind, `@` alias)
├── vite.figma.config.ts        Figma Make wrapper config (site meta, asset resolver, dev server)
├── postcss.config.mjs, tsconfig.json
└── src/
    ├── main.tsx                ReactDOM.createRoot → <App/>
    ├── styles/                 index.css → fonts.css, tailwind.css, theme.css (+ design-tokens.css); globals.css is empty
    ├── imports/pasted_text/    4 product/design spec prompts (6,681 lines of Markdown)
    └── app/
        ├── App.tsx             Single route table (MemoryRouter)
        ├── data/               jobs.ts, tenants.ts (mock data)
        ├── hooks/              useBreadcrumbs.ts
        ├── pages/              12 admin/recruiter pages
        │   └── candidate/      26 candidate pages (incl. CandidateLayout)
        └── components/
            ├── layouts/        DashboardLayout
            ├── Sidebar, TopNav, DataTable, EmptyState, LoadingState
            ├── admin/ candidates/ organizations/ users/ widgets/   feature components
            ├── figma/ImageWithFallback.tsx
            └── ui/             48 shadcn/ui primitives (unused by the app)
```

### Size

| Area | Files | Lines |
|---|---|---|
| Candidate pages (`pages/candidate/`) | 26 | 19,615 |
| Admin/recruiter pages (`pages/*.tsx`) | 12 | 6,541 |
| Feature components (non-`ui`) | 32 | 6,470 |
| shadcn `components/ui/` | 48 | 5,110 |
| Data + hooks | 3 | 434 |
| Styles | 6 | 407 |
| **TypeScript/TSX total** | **124** | **38,290** |
| Markdown specs in `src/imports` | 4 | 6,681 |
| All files excl. lockfile | 165 | ≈48,000 |
| All files incl. lockfile | 166 | ≈52,400 |

Largest files: `candidate/Onboarding.tsx` (2,403), `candidate/ProfileEdit.tsx` (1,529), `JobCreate.tsx` (1,411), `candidate/Settings.tsx` (1,331), `candidate/Grow.tsx` (1,223), `candidate/Applications.tsx` (1,075), `OrganizationDetail.tsx` (1,059).

---

## 4. Application architecture

- **Single-page app**, client-rendered, one entry (`src/main.tsx`) and one route table (`src/app/App.tsx`).
- **No state management layer.** 311 `useState` calls; no context providers, reducers, query cache or stores. State is local to each page and resets on navigation.
- **No data layer.** No `fetch`, API client, service modules or environment configuration. All data is hard-coded in page files (≈92 top-level constant data sets) or in `data/jobs.ts` and `data/tenants.ts`.
- **No persistence.** No `localStorage`, `sessionStorage` or cookies (except an unused shadcn sidebar cookie helper).
- **Two independent shells:**
  - `DashboardLayout`: left `Sidebar` (role `admin`) + `TopNav` + `<Outlet/>`. Used for all admin/recruiter routes.
  - `CandidateLayout`: top navigation bar with avatar menu and mobile drawer + `<Outlet/>`. Used for authenticated candidate routes.
  - Public candidate pages (landing, auth, onboarding) and `/jobs/create` render without a shell.
- **Composition style.** Pages are large, self-contained modules. Each one defines its own local sub-components (up to 19 per file) and its own mock data. The shared component folders are used only by the admin pages (see §9).

---

## 5. Routing architecture

- **Router:** `MemoryRouter` with `initialEntries={['/candidate']}`.
  - **The browser URL never changes.** There are no deep links or bookmarks, and reloading always returns to the candidate landing page. Browser back/forward does not work across in-app navigation.
  - `ROUTING_GUIDE.md` in the export documents a `BrowserRouter`. The documentation is out of date.
- **47 route definitions** (19 admin, 1 full-screen wizard, 5 public candidate, 22 authenticated candidate). The full list is in `SCREEN_INVENTORY.md`.
- **No catch-all/404 route.** An unknown path renders a blank page, and React Router logs `No routes matched location`.
- **No route guards.** Every "authenticated" route is reachable without signing in. The admin console can be reached from the public landing page ("Admin / Recruiter →") and from the candidate avatar menu ("Switch to Admin View").
- **Dynamic routes:**
  - `/organizations/:id`: reads `location.state.tenant`, then looks the id up in `data/tenants.ts`. Shows "Organization not found" for unknown ids. ✔
  - `/jobs/:id`: reads `location.state.job`, then looks it up in `data/jobs.ts`, **then falls back to the first job**. An unknown id (`/jobs/999`) silently shows "Senior Software Engineer". ✖
  - `/candidate/opportunities/:id`: **ignores the `:id` parameter.** It always renders the same hard-coded opportunity. ✖
- **Passing objects through router state** (`navigate(url, { state: { job } })`) does not survive a reload. Next.js has no equivalent, so this must be replaced with fetch-by-id.
- **Breadcrumbs** come from a static map in `useBreadcrumbs.ts`. Detail pages, `/user-management`, `/brand-kit` and `/components` are missing from the map and fall back to "Dashboard".
- **Dead navigation:** `Sidebar.tsx` contains `recruiter` and `candidate` menu variants that are never rendered (only `userRole="admin"` is used). They link to routes that do not exist: `/pipeline`, `/ai-matching`, `/applications`, `/skills`.

---

## 6. Modules

### 6.1 Candidate-facing (Career OS): 26 screens
Public: Landing, Sign up, Sign in, Email verification, Onboarding (CV upload or manual, 8 steps).
Authenticated: Career Home, Opportunities (8 categories) and Opportunity Detail, Job Apply (5-step wizard), AI Apply (auto-apply rules and activity), Applications (6 tabs, pipeline tracker), Interview (4 tabs: upcoming, preparation, AI practice, past), Career Inbox (11 categories), Notifications, Profile, Profile Edit (7 sections), Settings (11 sections), Career Intelligence, Skills & Assessments, Grow hub (8 tabs: intelligence, skills, assessments, capability passport, learning plan, salary, simulator, risk radar), Career Agent (AI chat), Resume Intelligence, Career Evidence, Offer Analyzer, AI Trust/Control Center, Growth Mode, Promotion Readiness.

### 6.2 Employer / recruiter-facing
There is **no separate employer portal or employer shell**. Employer and recruiter features sit inside the Super Admin shell, under a hard-coded "Platform Admin" workspace:
- **Jobs**: list with filters, stats and row menus; **Job Detail** with 10 tabs (overview, requirements, candidate matches, applicants, workflow, hiring team, vendors, screening, AI intelligence, activity).
- **Job Creation Wizard** (`/jobs/create`, full-screen): 5 start modes (scratch, AI, upload JD, template, clone) and 12 steps (Basics → Review), with AI hints and a submit-for-approval confirmation.
- **Candidates** (ATS-style "Candidate Intelligence"): grid/list, filters, saved filters, bulk actions, comparison, detail panel, Add Candidate modal with simulated resume parsing.
- **Missing:** Recruiters page (placeholder), pipeline/Kanban, interview scheduling, offer management, employer onboarding, company profile, team management (outside the org-detail tab), billing self-service.

### 6.3 Super Admin
- **Dashboard**: platform KPIs, AI intelligence centre, charts, live activity feed, quick actions, data table.
- **Organizations (tenants)**: list, filters, cards, create-tenant modal, detail panel; **Organization Detail** with 6 tabs (overview, team, jobs, billing, branding, AI config).
- **User Management** (`/user-management` and `/users` render the same page): user cards, filters, detail panel, create-user modal.
- **Roles & Permissions**: role list and permission matrix (read-only visual).
- **Activity Logs**: log panel with search.
- **Brand Kit** and **Component Library**: internal design-system showcase pages.
- **Placeholders ("Coming Soon"):** Recruiters, AI Insights, Analytics, Assessments, Reports, Settings.

---

## 7. Reusable UI components

| Folder | Components | Consumers |
|---|---|---|
| `components/` | Sidebar, TopNav, DataTable, EmptyState, LoadingState | Sidebar/TopNav via DashboardLayout; DataTable by SuperAdminDashboard; **EmptyState and LoadingState unused** |
| `components/admin/` | MetricCard, AIInsightPanel, LiveActivityFeed | SuperAdminDashboard |
| `components/widgets/` | ChartWidget, QuickActionsWidget, StatsCard, AIInsightCard, ProgressTrackerWidget | Only ChartWidget and QuickActionsWidget are used |
| `components/candidates/` | CandidateCard, CandidateFilters, SavedFilters, BulkActionsBar, CandidateComparison, CandidateDetailPanel, AddCandidateModal, AIProductivityPanel | Candidates page (CandidateCard is also shown on Components) |
| `components/organizations/` | TenantCard, TenantFilters, TenantDetailPanel, CreateTenantModal | Organizations page |
| `components/users/` | UserCard, UserFilters, UserDetailPanel, CreateUserModal, ActivityLogsPanel | UserManagement, ActivityLogs |
| `components/figma/` | ImageWithFallback | **Unused** |
| `components/ui/` | 48 shadcn/ui primitives (button, dialog, select, tabs, form, table, chart, sidebar, …) | **None — not imported by any page or feature component** |

**Key observation:** the 26 candidate pages (≈19,600 lines) import **no** shared components. Every card, badge, progress bar, tab strip, toggle, input and modal is written inline with Tailwind classes. Functions such as `Step`, `InputField`, `SelectField`, `Toggle`, `ToggleRow`, `ProgressBar`, `ScoreBar`, `Logo` and `JobCard` are re-declared in several files.

---

## 8. Design system and styling

- **Tailwind CSS v4** with `@theme inline` mapping in `src/styles/theme.css`.
- **Two token layers that conflict:**
  - `design-tokens.css`: the brand palette. Primary is indigo (`--color-primary-600: #4f46e5`); there are also secondary (purple), AI (cyan), neutral, semantic, spacing, radius, shadow and typography scales. **This is what the screens actually use** (`bg-primary-600`, `text-neutral-500`, etc.).
  - shadcn semantic tokens in `theme.css`: `--primary: #030213` (near-black), `--ring`, `--chart-*`, dark-mode block. Only the unused `components/ui` primitives consume these.
- **Typography:** Inter (UI) and JetBrains Mono (code), loaded at runtime from Google Fonts.
- **Dark mode:** variables are defined, but no component uses `dark:` classes and there is no theme toggle. **Not implemented.**
- **Design drift:** 167 hard-coded hex colours and 550 arbitrary Tailwind values (`w-[…]`, `text-[…]`) appear in TSX, plus 68 inline `style={{}}` blocks.
- **Brand:** the placeholder name "CareerAI" appears throughout, with two different logo marks (Sparkles icon in the shells, Zap icon in onboarding). The page `<title>` is "Figma Make App" and `site.json` sets `robots: noindex`.
- `Guidelines.md` (17 KB) documents the brand system and is the best written source of design intent.

---

## 9. Forms and validation

- **Only 2 `<form>` elements in the entire app** (CreateUserModal, CreateTenantModal). All other "forms" are loose inputs with button `onClick` handlers, so Enter-to-submit and native validation do not work.
- 216 inputs/selects/textareas, of which 49 are uncontrolled with no handler (display only). There are 19 `required` attributes.
- `react-hook-form` and the shadcn `form.tsx` are installed but **unused**.
- Validation found:
  - CreateUserModal / CreateTenantModal: the submit button is disabled until the required fields are filled (presence only).
  - JobCreate: required markers on fields; navigation between steps is not blocked.
  - Auth: **no validation.** Any email/password is accepted, and password confirmation is not compared.
  - Onboarding / ProfileEdit / Settings: no field validation; "Save" shows a toast or confirmation only.
- **No schema validation, no error messages from a server, no field-level error states** apart from visual styling.

---

## 10. Navigation and interactive functionality: implemented, simulated, missing

### 10.1 Implemented (frontend only)
- Navigation between all screens via sidebar, top nav, cards and buttons (in memory).
- Tabs, accordions, expanders, dropdown and avatar menus, mobile drawer (candidate shell), modals and side panels.
- Client-side filtering, search-as-you-type and sorting of the in-file mock arrays (Jobs, Candidates, Organizations, Users, Opportunities, Inbox, Notifications).
- Multi-step wizards with step state: Onboarding (8 steps), Job Apply (5), Job Create (12), Add Candidate.
- Selecting, bulk-selecting and comparing candidates; saved filters (in memory, lost on navigation).
- Mark-as-read, archive and category switching in Inbox/Notifications (in memory).
- Toggles and preference controls in Settings / AI Apply (in memory).

### 10.2 Simulated
| Area | What the UI shows | What actually happens |
|---|---|---|
| **Authentication** | Sign up → verify email → onboarding; sign in → home; Google/LinkedIn buttons | No credential check. "Verify" auto-succeeds after a **3-second timer**; resend is a 1.2 s timer; sign-in navigates directly to `/candidate/home`; social buttons do nothing. Sign-out just navigates to `/candidate/signin`. |
| **Identity** | "Sarah Chen", "Admin User / admin@careerai.com" | Hard-coded strings |
| **CV upload & parsing** (Onboarding) | Upload progress, multi-stage AI processing, extracted profile | No file input. Progress uses `setInterval` with `Math.random`, stages use timers, and the "extracted" data is hard-coded. |
| **Resume parsing** (Add Candidate) | File picker, "AI parsing…", populated form | Accepts a file, waits 2.5 s, then fills hard-coded "Sarah …" data. The file is never read. |
| **AI Career Agent** | Chat with typing indicator | Exact-match lookup in `AI_MOCK_RESPONSES`, otherwise one generic canned paragraph after a timeout |
| **AI job description generation** (JobCreate) | "Generate with AI" | 2-second timer, then static text |
| **Match scores, Career Strength, Profile Strength, salary intelligence, risk radar, promotion readiness, offer analysis, resume scoring, skill verification** | Percentages, charts, recommendations | Hard-coded numbers. In `CandidateDetailPanel` some scores use `Math.random()` **during render**, so they change on every re-render. |
| **AI Auto-Apply** | Rules, "Automatically applied" activity, skipped/recommended lists | Static lists; toggles change local state only |
| **Applying to a job** | 5-step wizard → "Application submitted" | 1.8-second timer, then a success screen; no record is created |
| **Job submission for approval** | Spinner → confirmation with confetti | 1.8-second timer |
| **Create user / tenant / candidate, bulk actions, row actions, exports, reports** | Buttons and modals close successfully | `console.log(...)` only (16 call sites) |
| **Settings / Profile save** | "Saved" toast | Local `useState` toast; nothing persisted |
| **Notifications counts, unread badges, live activity feed** | Numbers and feed | Static data |

### 10.3 Missing
- Backend, API, database, file storage, email delivery, real AI/ML services: **none exist**.
- Real authentication, sessions, authorization, roles/permissions enforcement, multi-tenancy isolation.
- URL routing, deep links, 404 page, error boundaries, loading states wired to data (LoadingState exists but is unused).
- **≈209 of 582 buttons (36%) have no `onClick` handler** and do nothing. Hotspots: OrganizationDetail (19/23), JobCreate (18/38), Components (15/15), TopNav (14/19), Profile (11/17), JobDetail (9/12), AITrustCenter (8/10).
- Six admin routes are "Coming Soon" placeholders (see §6.3).
- Employer self-service portal, recruiter pipeline/Kanban, interview scheduling, offer management (see §6.2).
- Internationalisation, analytics, observability, feature flags.

Per-screen detail is in `SCREEN_INVENTORY.md`.

---

## 11. Responsive design

- Breakpoint usage: `sm:` 93, `md:` 71, `lg:` 49, `xl:` 16, `2xl:` 0.
- **Candidate experience:** mostly responsive. It has a mobile drawer navigation and stacked layouts. At 390 px wide, these pages overflow horizontally: **Inbox (557 px)**, **Skills (447 px)**, **Interview (438 px)**, **Resume Intelligence (397 px)**. Inbox is visibly broken (message list squeezed to a sliver).
- **Admin / recruiter experience: not responsive.** The 256 px sidebar is always visible and does not collapse. On a 390 px viewport the content area is about 130 px wide and unusable (see `docs/screenshots/mobile-dashboard.jpg`). 35 component/page files contain no breakpoints at all, including Sidebar, TopNav, DataTable, Jobs, JobDetail, JobCreate, Applications, Settings, ProfileEdit, Notifications, Assistant and JobApply.

## 12. Accessibility concerns

Indicative automated checks via Playwright DOM inspection (not a full WCAG audit):
- **Unnamed icon buttons** (no text, `aria-label` or `title`): e.g. Inbox 16, Candidates 14, AI Trust Center 13, Organizations 11, Jobs 11, Users 9, AI Apply 9.
- **Inputs without an associated label**: Candidates 10/10, Profile Edit 11/11, AI Apply 9/15, Settings 4/4, Sign up 3/4, Sign in 2/3, and the TopNav search on every admin page.
- **Clickable `div`/`span`/`tr`/`li`** with `onClick` and no keyboard support: 15 occurrences.
- Almost no ARIA in app code (most of the 25 aria/role attributes are inside unused shadcn primitives). There are no `aria-live` regions for toasts, typing indicators or async status.
- **No `prefers-reduced-motion` handling**, although `motion` animations and confetti are used.
- Some screens have no `<h1>` (Assistant, Profile Edit, Settings, AI Apply, Verify, Job Create) and some have two (admin pages: the logo is also an `h1`). The candidate shell has no `<main>` landmark.
- `site.json` disables Figma's skip-link (`addBypassLinks: false`). There is no `lang` problem: it resolves to `en`.
- Colour contrast was not measured. Light grey (`text-neutral-400`) on white is common and should be checked.

## 13. Security concerns

The prototype has no server, so most of these are **risks if the code were carried forward as-is**:
1. **No authentication or authorization.** All screens, including the Super Admin console, are reachable by anyone. The public landing page links straight to admin.
2. **PII-shaped mock data** (names, emails, salaries, phone-like values) is hard-coded in client bundles. It is fictional, but the pattern must not continue with real data.
3. **Password fields in CreateUserModal:** an admin sets the user's initial password in clear text. This flow is not recommended for production (use invitations or magic links instead).
4. **Dependency advisories:** `pnpm audit` reports **62** (1 critical, 40 high, 19 moderate, 2 low); see `KNOWN_ISSUES.md`. Runtime-relevant: `react-router` 7.13.0 (open redirect, turbo-stream constructor injection, CSRF advisories) and `lodash` via recharts. The rest are build-time (`tar`, `rollup`, `postcss`, `picomatch`, `nanoid`, `@babel/core`, `browserslist`).
5. Third-party font loading from Google (privacy/GDPR consideration). No Content-Security-Policy.
6. `chart.tsx` (shadcn, unused) uses `dangerouslySetInnerHTML` for CSS variables. This is the standard shadcn pattern and low risk, but note it if the component is adopted.
7. Clear-text sensitive UI concepts (salary, visa status, security clearance, IQ/cognitive scores) imply future data-protection, consent and audit requirements. The AI Trust Center and Data & Consent screens are UI only.

## 14. Dependency concerns

- **12 unused runtime dependencies**, including the full **MUI + Emotion** stack. They add install weight and supply-chain surface, but they are tree-shaken out of the bundle.
- **48 shadcn primitives and their ≈30 Radix/cmdk/vaul/etc. dependencies are installed but unused.**
- `@types/react@19` with `react@18`: type definitions don't match the runtime.
- `react-router` 7.13.0 has open advisories; the minimum safe version is ≥ 7.18.0 (moot after migrating to Next.js).
- Vite is pinned via a pnpm override; Figma Make manages the version.
- Production bundle: **one 1.75 MB JS chunk (408 KB gzip)** plus 171 KB CSS. There is no code splitting.

## 15. Code duplication

- About 10 small UI primitives are re-implemented across pages (`Step` ×10, `InputField` ×4, `Toggle`, `ToggleRow`, `SelectField`, `ProgressBar`, `ScoreBar`, `Logo`, `JobCard`, `AssessmentsTab` ×2 each).
- **Profile data model duplicated** across Onboarding (8 steps), ProfileEdit (7 sections), Profile (8 sections) and Settings (career preferences), with three slightly different shapes.
- **Opportunity/job card** variants appear in Home, Opportunities, OpportunityDetail, AIApply, Applications, Jobs and JobDetail.
- **Score/progress visualisations** (rings, bars, strength meters) are re-implemented in Home, Intelligence, Grow, PromotionReadiness, ResumeIntelligence and OfferAnalyzer.
- Two near-identical user-management routes (`/users`, `/user-management`).
- Two theme files (`theme.css` shadcn block vs `default_shadcn_theme.css`).

## 16. Technical debt summary

- 47 TypeScript errors under the project's own `strict` config (see `KNOWN_ISSUES.md`). `vite build` does not type-check, so the build still passes.
- No linter, no tests, no CI. 123 of 124 source files fail the project's own formatter check (`oxfmt --check`).
- Monolithic page files (7 files over 1,000 lines), with mock data, sub-components and logic mixed together.
- 85 `key={index}` usages, 32 `any`/`as any`, 16 `console.log` handlers.
- `Math.random()` in render paths (nondeterministic UI; it will cause hydration mismatches under SSR).
- Dead code: recruiter/candidate sidebar variants, unused widgets, unused shadcn library, `globals.css` empty, `default_shadcn_theme.css` not imported.
- Documentation drift (`ROUTING_GUIDE.md`).

## 17. Next.js migration challenges (summary)

See `NEXTJS_MIGRATION_ASSESSMENT.md` for the full assessment. In short:
1. `MemoryRouter` → file-system routing: 47 routes and 2 layouts must be remapped; `useNavigate`/`NavLink`/`useParams`/`location.state` must be replaced.
2. Every page is fully client-side (hooks, `motion`, `document` listeners, recharts). The first pass will need `'use client'` boundaries almost everywhere.
3. `Math.random()` in render will cause hydration mismatches.
4. Vite-specific config (`vite.figma.config.ts`, `figma:asset/` resolver, `@` alias, `import.meta`) must be dropped or re-expressed.
5. Tailwind v4 works in Next.js, but the two token layers need reconciling before components are extracted.
6. Mock data is embedded in pages and must be extracted to fixtures/services so pages can later switch to real APIs.
7. Admin layout responsiveness and accessibility should be fixed during extraction, not after.
