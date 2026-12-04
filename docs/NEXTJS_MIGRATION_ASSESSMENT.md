# Next.js Migration Assessment

**Status:** Recommendation only. Nothing in this document has been implemented, and migration must not start until this milestone is reviewed and approved.
**Input:** `design-reference/` (React 18 + Vite 6 + Tailwind 4 + React Router 7 `MemoryRouter`), audited in `FIGMA_SOURCE_AUDIT.md`.
**Approved direction:** Next.js with TypeScript (frontend). Backend not yet chosen.

---

## 1. Goals and constraints

1. **Preserve the approved visual design.** Pixel parity with `design-reference/` is the acceptance bar for each migrated screen.
2. **Reuse what is reusable.** Lift components rather than redraw them.
3. **Fix the structural gaps:** real URLs, layouts, a data boundary and accessibility.
4. **Stay backend-agnostic.** Pages must consume typed data through an interface that can be backed by fixtures today and by an API later, without choosing that API now.
5. **Keep `design-reference/` untouched** as the visual source of truth.

## 2. Options considered

| Option | Description | Pros | Cons | Verdict |
|---|---|---|---|---|
| A. Wrap SPA in Next.js | Mount the existing `App` under one catch-all client route | Fastest; design is identical | Keeps MemoryRouter, no URLs, no SSR benefits, no structure gained; all debt carried over | ✖ Not recommended (only as a 1-day spike) |
| B. Big-bang rewrite | Re-implement all screens from scratch in Next.js | Clean architecture | High risk of visual drift; long time with nothing shippable; discards working UI | ✖ Not recommended |
| **C. Incremental, component-first port** | Set up the Next.js App Router skeleton, extract a shared design-system layer from the export, then port screens module by module with visual-regression checks against the reference | Preserves design; produces a reusable library; every step is reviewable; mock data stays behind an interface | Requires discipline: an extraction phase before screens | ✔ **Recommended** |

## 3. Recommended target architecture (frontend only)

```
frontend/
├── app/
│   ├── (marketing)/                 public: landing, legal
│   │   └── page.tsx                 ← candidate/Landing
│   ├── (auth)/                      sign-in, sign-up, verify, (future) reset
│   ├── (candidate)/candidate/       CandidateLayout → layout.tsx
│   │   ├── home/ opportunities/ opportunities/[id]/ applications/ apply/ ai-apply/
│   │   ├── interview/ inbox/ notifications/ profile/ profile/edit/ settings/
│   │   └── grow/ assistant/ resume/ career-evidence/ offer-analyzer/ ai-trust/ growth-mode/ promotion/
│   ├── (candidate-onboarding)/candidate/onboarding/
│   ├── (admin)/                     DashboardLayout → layout.tsx (Sidebar + TopNav)
│   │   ├── dashboard/ organizations/ organizations/[id]/ users/ roles/ activity/
│   │   ├── candidates/ jobs/ jobs/[id]/ brand-kit/ components/
│   │   └── (placeholders kept as explicit "coming soon" pages)
│   ├── (admin-fullscreen)/jobs/create/   full-screen wizard
│   ├── not-found.tsx  error.tsx  loading.tsx
├── components/
│   ├── ui/            design-system primitives (Button, Card, Badge, Tabs, Input, Select, Toggle, Modal, Drawer, ProgressRing, ScoreBar, Stepper…)
│   ├── patterns/      composed pieces (JobCard, OpportunityCard, MetricCard, StatCard, EmptyState, FilterBar, DataTable…)
│   └── features/      candidate/, admin/, jobs/, organizations/, users/
├── lib/
│   ├── data/          typed repository interfaces + fixture implementations (moved from page files)
│   ├── types/         domain types (Candidate, Job, Opportunity, Application, Tenant, User…)
│   └── utils/
├── styles/            tokens.css (single reconciled token layer), globals.css
└── tests/             visual regression and component tests
```

Key decisions to be approved:

| # | Decision | Recommendation |
|---|---|---|
| D1 | Router | **App Router** with route groups mirroring the two shells; nested `layout.tsx` instead of `<Outlet/>` |
| D2 | Rendering | Server Components by default for page shells and static content; `'use client'` only on interactive islands. First pass may be client-heavy; tighten it over time. |
| D3 | Styling | **Keep Tailwind CSS v4.** Reconcile `design-tokens.css` (brand, actually used) with the shadcn semantic tokens into **one** token file. Brand indigo becomes `--primary`. |
| D4 | Component base | Use the export's **shadcn/Radix primitives** (already present, unused) as the accessible foundation, restyled with the brand tokens to match the Figma visuals. Do not reinvent dialogs, menus or tabs. |
| D5 | Data boundary | Pages read data only through `lib/data/*` repository functions that return typed fixtures for now. **No backend technology is introduced.** |
| D6 | URL state | Tabs, filters and wizard steps that should be linkable become search params (`?tab=billing`), replacing in-memory state where appropriate. |
| D7 | Auth placeholder | A clearly labelled **mock session provider** plus a route-group guard (middleware stub), so UI flows can be exercised. It must be visibly marked as non-production. A real auth provider is a separate, later decision. |
| D8 | Package manager / runtime | pnpm, Node 22 (matches the export's `.mise.toml`). |
| D9 | Quality gates | ESLint (next/core-web-vitals + jsx-a11y), `tsc --noEmit`, formatter, Playwright visual-regression against `design-reference/` screenshots, axe accessibility checks. |
| D10 | Dependencies | Bring over only what is used: `lucide-react`, `motion`, `recharts`, Radix packages as adopted, `class-variance-authority`, `clsx`, `tailwind-merge`. **Drop** MUI, Emotion, react-dnd, react-slick, masonry, popper, canvas-confetti, date-fns (re-add later if needed). |

## 4. Route mapping

| Current (MemoryRouter) | Next.js App Router |
|---|---|
| `/candidate` | `app/(marketing)/page.tsx` → `/` (or keep `/candidate`; product decision) |
| `/candidate/signup` · `signin` · `verify` | `app/(auth)/signup` · `signin` · `verify` |
| `/candidate/onboarding` | `app/(candidate-onboarding)/candidate/onboarding` |
| `/candidate/*` (22 routes) | `app/(candidate)/candidate/*` under a shared `layout.tsx` |
| `/candidate/opportunities/:id` | `.../opportunities/[id]/page.tsx` (**must actually use `id`**) |
| `/candidate/intelligence`, `/candidate/skills` | Decide: keep, or redirect into `/candidate/grow?tab=…` (they duplicate Grow tabs) |
| `/` → `/dashboard` | `app/(admin)/dashboard`; root redirect decided by product |
| `/users` and `/user-management` | One route (`/admin/users`) plus a redirect for the other |
| `/organizations/:id`, `/jobs/:id` | `[id]` segments that fetch by id; remove `location.state` passing; real not-found handling |
| `/jobs/create` | `app/(admin-fullscreen)/jobs/create` |
| 6 "Coming Soon" routes | Explicit placeholder pages, kept until designed |
| *(none)* | `not-found.tsx`, `error.tsx`, `loading.tsx` |

Open product question: should admin routes live under `/admin/*` and candidate routes at the root? The current flat admin paths (`/dashboard`, `/jobs`) would clash with a future public jobs site. **Recommendation: prefix `/admin` (and later `/employer`).** This needs approval.

## 5. Migration challenges and mitigations

| # | Challenge | Impact | Mitigation |
|---|---|---|---|
| 1 | `MemoryRouter` with 47 routes; `useNavigate`, `NavLink`, `useParams`, `useLocation` in 24 files | High | Mechanical mapping to `next/link`, `useRouter`, `usePathname`, `useParams`; active-state helper for nav |
| 2 | `location.state` object passing (Jobs, Organizations) | Medium | Fetch by id from `lib/data`; handle not-found |
| 3 | Every page is client-side (`useState` ×311, `motion`, `document` listeners, recharts) | Medium | Start with `'use client'` page components, then push the boundary down |
| 4 | `Math.random()` during render (CandidateDetailPanel, Onboarding, JobCreate confetti) | High under SSR (hydration mismatch) | Replace with deterministic fixture values or compute in effects |
| 5 | Monolithic pages (7 files > 1,000 lines) with inline sub-components and data | High (maintainability) | Split into feature components and fixtures during the port; no visual change |
| 6 | Shared library unused; ~10 primitives duplicated across pages | High | Extract a design-system phase **before** porting candidate screens |
| 7 | Two conflicting token layers; 167 hex literals; 550 arbitrary values | Medium | Single token file; replace hex literals with tokens where they match the palette |
| 8 | 47 TypeScript strict errors | Medium | Fix while porting; CI type-check from day one |
| 9 | Admin shell not responsive; 4 candidate pages overflow on mobile | Medium | Responsive sidebar (drawer < lg) and overflow fixes during the port, verified by mobile screenshots |
| 10 | Accessibility gaps (unlabelled inputs, unnamed icon buttons, clickable divs, no reduced-motion) | High (compliance) | Radix primitives, lint rules (jsx-a11y), axe checks in CI, `useReducedMotion` |
| 11 | Vite-specific config (`vite.figma.config.ts`, `figma:asset/`, `@` alias) | Low | Not ported; `@/*` alias re-created in `tsconfig.json` |
| 12 | Google Fonts via CSS `@import` | Low | `next/font` (self-hosted, no layout shift, better privacy) |
| 13 | Single 1.75 MB bundle | Medium | Route-level code splitting comes free with App Router; lazy-load recharts |
| 14 | Simulated auth/AI timers baked into components | Medium | Move simulation into fixture/mock services behind interfaces, so components stay unchanged when real services arrive |
| 15 | Placeholder brand "CareerAI" and two logo variants | Low | Centralise brand name/logo in one config; await naming decision |

## 6. Proposed phased plan (each phase = one milestone, reviewed before the next)

| Phase | Scope | Exit criteria |
|---|---|---|
| **0.2 Foundation** | Next.js + TS + Tailwind 4 skeleton in `frontend/`; reconciled tokens; fonts; lint/type/format/test tooling; CI; empty layouts for both shells; route map with placeholder pages; 404/error pages | `pnpm build`, `tsc`, lint all green; every route returns a page |
| **0.3 Design system extraction** | Primitives and patterns extracted from the export (Button, Card, Badge, Tabs, Inputs, Toggle, Modal/Drawer, ProgressRing, ScoreBar, Stepper, JobCard, MetricCard, DataTable, EmptyState…), on Radix where applicable; showcase page (replaces Brand Kit / Components) | Visual parity with the reference for each primitive; a11y checks pass |
| **0.4 Shells and navigation** | CandidateLayout and DashboardLayout (responsive) with active states, breadcrumbs, menus; mock session provider | Navigation parity; mobile admin usable |
| **0.5+ Module ports** | Candidate core (Home, Opportunities, Detail, Apply, Applications) → Profile/Settings/Onboarding → Grow and AI tools → Admin (Dashboard, Orgs, Users, Roles, Activity) → Jobs and JobCreate → Candidates (ATS) | Each screen: screenshot diff against reference within tolerance, no TS/lint errors, fixtures behind `lib/data` |
| Later | Backend integration once the backend stack is approved | Out of scope |

Rough sizing (to be validated): Foundation 1 milestone; Design system 1–2; Shells 1; module ports about 6–8 milestones, grouped as above. These estimates are indicative only.

## 7. Visual-parity verification approach

1. Keep the audit harness approach (render `design-reference/` per route at fixed viewports) to produce **baseline screenshots**.
2. Render the same route in `frontend/` with identical fixture data.
3. Compare with Playwright `toHaveScreenshot` (pixel-diff threshold to be agreed), at 1440×900 and 390×844.
4. Intentional deviations (responsive fixes, a11y fixes) are documented per screen and approved.

## 8. Risks

- **Scope creep during the port:** fixing UX while porting blurs review. Mitigation: port first, then propose improvements separately.
- **Hidden behaviour in 2,000-line files:** mitigated by splitting into components before modifying anything.
- **Fixture shape becoming a de-facto API contract:** document the types as provisional until the backend is designed.

## 9. Decisions needed from the product owner

1. Approve **Option C** (incremental, component-first port).
2. Approve the **App Router** and the route-group structure; decide on `/admin` (and future `/employer`) prefixes and the root URL for the candidate landing page.
3. Approve **shadcn/Radix + Tailwind v4** as the component foundation, restyled to the Figma design.
4. Approve the **dependency drop list** (MUI, Emotion, etc.).
5. Confirm **mock session + fixtures** as the interim strategy until the backend is chosen.
6. Decide whether `/candidate/intelligence` and `/candidate/skills` remain standalone or merge into Grow.
