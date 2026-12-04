# Package 1: stabilization and review preparation

Date 2026-12-04. This covers stabilization work only, on the existing branch `milestone/package-1-shared-foundation` (PR #7).

- No new dependencies and no CI workflow changes.
- No visual baselines regenerated or approved.
- Nothing merged or deployed.
- Package 2 not started.

## 1. CI verification

**Run inspected:** GitHub Actions run `47328706657` on head `0c1a1cd`.

| Job | Result |
|---|---|
| Repository guards (design-reference immutability, exclusions) | success |
| Quality (format, lint, types, unit tests, build, studio/preview exclusion) | success |
| Dependency audit | success |
| Browser tests (chromium) | success: 172 passed, 6 skipped |
| Browser tests (firefox) | **failure:** 2 failed, 175 passed, 1 skipped |
| Browser tests (webkit) | **failure:** 3 failed, 253 passed, 11 skipped |

**Root cause: a genuine test defect, not a product defect.**

- All five failures are the same new Package 1 test, `e2e/shells.spec.ts` › "reduced motion removes transition durations; full motion keeps them".
- It failed on desktop-firefox, narrow-firefox, desktop-webkit, tablet-webkit and mobile-webkit.
- The reduced-motion safety net in `globals.css` sets `transition-duration: 0.01ms`. Each engine serializes that value differently:
  - Chromium returns `1e-05s`.
  - Firefox and WebKit return `0.00001s`.
- The test compared exact strings, so it only accepted Chromium's form.

**Fix:**
- The assertion now parses the computed duration as a number and requires it to be ≤ 0.0001 s.
- This is not weakened. It still fails if the duration is the 0.15 s token or empty (`NaN`).
- The full-motion half of the test still requires exactly `0.15s`.

**Verification:**
- Targeted Chromium run passes; the result is in § 6.
- Firefox and WebKit are not installed in this container (pinned CI container, IMP-019), so the CI run on the new head is the cross-engine verification.

### Design System Studio flake (IMP-036)

The test is `e2e/studio.spec.ts` › "Density (D-015) uses the experience default and explicit overrides". It was observed once, locally under full-suite load, reading 40 px instead of 44 px.

**Reproduction attempts, all passing (local, Chromium):**

| Command | Runs |
|---|---|
| `--repeat-each 25 --workers 6`, the test alone, desktop and mobile Chromium | 50/50 passed |
| `--repeat-each 4 --workers 8`, studio + accessibility + theme specs together, to add load | 296/296 passed |
| Targeted run during this checkpoint | passed |

**Code review:**
- Density is a `data-density` attribute set synchronously by React state.
- Control heights come from CSS custom properties.
- There is no transition on `min-height` or `height`. There is no asynchronous effect between the radio change and the measurement.

**Conclusion: not reproducible, root cause not identified.**
- The single observation is most plausibly a measurement taken before the post-click re-render committed under CPU contention.
- That cannot be confirmed without a reproduction, so the test is left unchanged. No retry, skip or tolerance was added.
- If it recurs in CI, the next step is to replace the immediate `boundingBox()` read with a web-first assertion that polls the computed height.
- It passed in every CI run so far.

## 2. Visual decisions

**Provisionally accepted by the owner:**
- the candidate mobile bottom navigation (IMP-028)
- removal of unsupported marketing claims (IMP-029)
- temporary omission of nonfunctional controls (IMP-034)
- deferral of entrance animations

**Unchanged:** no design token was changed, and Figma intent is preserved. Visual baselines are not regenerated (IMP-030 stays open).

### Deferred functionality and intended packages

| Deferred item | Where the reference has it | Current Package 1 state | Intended package |
|---|---|---|---|
| Sign in / Get started (real) | Public header, landing CTAs | "Get started" anchors to the availability section; no sign-in control | Package 2 (identity, D-022) |
| Sign out, "switch to admin", account identity | Candidate/workspace account menus | Menu shows "Not signed in"; entries omitted | Package 2 |
| Role-based navigation visibility | All shells | Every item shown, each marked unavailable | Package 2 (server-side authorization) |
| Workspace switcher | Employer top bar | Omitted | Package 2 (organization membership), employer UI in Package 5 |
| Global search | Employer/admin top bar, candidate search | Candidate search entry point is an unavailable link; workspace search omitted | Package 3 (candidate), Package 5 (employer), Package 6 (admin) |
| Inbox, notifications | Candidate header | Entry points present, destinations unavailable | Package 3 (candidate messaging/notifications), Package 5 (employer) |
| Profile and photo avatars | Candidate header, menus | Initials avatar only (no image loading) | Package 3 (profile), with media handling per the security docs |
| AI assistant panel | Workspace top bar | Omitted | Package 4 (AI foundation, D-024–D-027), surfaced per module afterwards |
| "Try it now / no account required" acquisition cards | Landing page | Omitted (no backend, would mislead) | Package 3 (candidate onboarding), only if the anonymous flow is approved |
| Landing statistics and testimonials ("Join thousands…") | Landing page | Replaced with honest availability copy | After launch, with real, verifiable figures (Package 7 launch readiness) |
| Entrance and scroll animations | Landing page, shells | Deferred; motion tokens exist and reduced motion is honoured | Visual polish pass with the first module that adopts them (Package 3); needs owner design review |
| Module destinations (jobs, pipeline, interviews, analytics, settings, admin tools) | All shells | Explicit unavailable state per item; `plannedPackage` recorded in `config/navigation.ts` | Packages 3–6 as recorded per item |
| Branded 404 for unknown top-level URLs | n/a | Default Next.js 404 (shell areas have their own) | Recommendation in § 5; implementation awaits approval |

## 3. Independent self-review

Findings are marked **fixed** (in this checkpoint, with tests), **documented** (register entry or note) or **no issue**.

| Area | Finding | Outcome |
|---|---|---|
| Keyboard: switch, checkbox, radio | The `<label>` wrapped the description, so the description was folded into the control's accessible name (e.g. "Email updates Weekly digest"). | **Fixed.** Name comes from the label text via `aria-labelledby`. The description is the accessible description via `aria-describedby`, merged with any caller-supplied ids. Whole row stays clickable. Unit test asserts exact names and descriptions. |
| Focus trapping: Dialog / Drawer / ConfirmDialog | Native `showModal()` makes the rest of the page inert. Initial focus via `data-autofocus`; focus restored to the opener on close. | No issue. The drawer e2e test was strengthened: it now also asserts that focus actually landed inside the drawer at least once, so focus sitting in browser chrome for all 20 Tab presses cannot pass. |
| Dialog behaviour | The page behind a modal dialog could still scroll (wheel/touch). | **Fixed.** `html:has(dialog[open]:modal) { overflow: hidden }` in `globals.css`. The drawer e2e test asserts the lock while open and its release after close. |
| Public mobile menu | Escape closed the disclosure while focus was inside the panel. The panel became `hidden`, so focus fell to `<body>`. | **Fixed.** Focus returns to the toggle when focus was inside. Unit test added. |
| Dropdown menu | APG menu-button pattern: arrows, Home/End, Escape/Tab close, focus returns to the trigger, outside pointer closes. No typeahead and no collision-aware positioning. | Documented (§ 4, Radix). |
| Dropdown menu | Action items take `onSelect` callbacks, which cannot be passed from a server component. Link items work from server components. | Documented (IMP-041). Consumers with actions must be client components until a Radix-based menu is adopted. |
| Tooltip | `role="tooltip"`, `aria-describedby` on the trigger, shown on hover and focus, Escape dismisses. Non-essential text only. | No issue. |
| Toast announcements | Region `aria-live="polite"`. Errors persist (no auto-dismiss). Labelled "Notifications". | Documented (IMP-039). The region's name duplicates the candidate "Notifications" link name. Rename it after an owner naming decision; that changes a user-facing label. `ToastProvider` is not yet mounted in any shell, only in the component gallery. |
| Responsive navigation | Candidate: top nav from `lg`, bottom nav below. Workspaces: sidebar from `lg`, drawer below. No horizontal overflow at 320, 375, 768, 1024, 1440 and 1920 px on `/`, `/career`, `/employer`, `/admin` (e2e). | No issue. |
| RTL | Logical properties throughout; directional icons mirror (`rtl:-scale-x-100`); switch thumb mirrors; covered by e2e RTL checks. | No issue. |
| Dark mode | Token-based colours. Brand-tinted active nav has explicit dark values. axe runs in both themes. | No issue. |
| Hardcoded design values | No hex colours, URLs or brand names in components. Brand name, URLs and SEO come from `config/brand` and `config/site`. Remaining literal palette classes: `text-white` on brand-gradient surfaces (landing hero badge, avatar), the same precedent as the Logo; `bg-white/10` and `from-neutral-900` in the landing availability band; `bg-neutral-50` page canvas in the landing page and both shells. | Documented (IMP-040). Map to semantic tokens (`surface-canvas`, `on-brand`) in the visual polish pass; changing them now would alter approved visuals. |
| Route isolation and production exclusion | Shells and gallery use `*.preview.tsx` / `*.studio.tsx`, compiled only when the environment resolves to `development`. Layouts re-check at render. `verify-studio-exclusion.mjs` checks manifests, route dirs and markers; the negative control fails as expected. | No issue. See § 3.1. |
| Server/client boundaries | Client components limited to interactive primitives and nav (tabs, switch, dialog, dropdown, tooltip, toast, nav-link, drawers, mobile menu, gallery, route error). Shells, pages and states are server components. `useId` in `ChoiceRow` is valid in server components. | No issue. |
| Hydration safety | No `Date`, `Math.random`, `window` or locale-dependent rendering during render. Active nav state derives from `usePathname`, the same on server and client. No hydration warnings in the e2e console guard. | No issue. |
| Navigation consistency | Single typed source (`config/navigation.ts`) for labels, hrefs, icons and planned packages. Shells, sidebar, drawer, bottom nav and tests all consume it. | No issue. |
| Component reusability | Shells compose shared primitives. `AreaPlaceholderPage` and `StatusState` serve every area. | No issue. |
| Test coverage / false positives | The `it.each` in `shells.test.tsx` used `$area` with array rows, so the title printed the literal `$area`. The drawer trap test could pass without focus ever entering the drawer. | **Fixed.** Object rows; the drawer test is strengthened as above. |

### 3.1 Can development-only previews be enabled accidentally?

Verified against `next.config.ts`, `src/config/app-environment.ts`, `src/config/preview.ts`, `.gitignore` and the CI workflow.

**What resolves to what:**

| `NEXT_PUBLIC_APP_ENV` at `next build` | Result |
|---|---|
| unset or empty | The build fails (`resolveAppEnvironment` throws when `NODE_ENV=production`). It fails closed. |
| invalid value | `next.config.ts` treats it as "not development", and the app's env module throws, so the build fails. |
| `staging` or `production` | Preview and studio extensions are not registered. The routes are not compiled and return 404. CI verifies this on every PR (`verify:studio-excluded`). |
| `development` | Previews are included. This is the only path. |

**Ways `development` could reach a deployed build:**
- **Committed `.env*` file:** cannot happen silently. Every `.env*` except `.env.example` is git-ignored at the root and in `frontend/`. Only `.env.example` is tracked, and it is not loaded by Next.js.
- **A build machine with a local `.env.local`:** a pipeline building from a clean checkout has none. Process environment takes precedence over `.env.local` regardless.
- **A deploy pipeline explicitly setting `development`:** this is the one remaining risk. There is no deployment pipeline yet (Package 7).

**Defence in depth:** if a preview route were compiled into a deployed build, the layout calls `notFound()` unless the runtime environment is `development`. So both the compile-time and render-time checks would have to be bypassed by the same misconfiguration.

**Recommendation (IMP-038):** the Package 7 deploy pipeline should:
1. require `NEXT_PUBLIC_APP_ENV` to be exactly `staging` or `production` for deploy targets;
2. run `pnpm verify:studio-excluded` against the exact artifact being deployed, not a separate build;
3. smoke-test `/career`, `/employer`, `/admin` and `/design-system/components` for 404 after deploy.

Until then, previews cannot be enabled accidentally in staging or production. They can only be enabled deliberately, by setting `development` on a build.

## 4. Dependencies: where Radix primitives would help

**Unchanged in this checkpoint:**
- Radix and shadcn/ui remain the intended architecture (D-003, IMP-033).
- Nothing was installed.
- The existing components were not rebuilt.

**Replacement approach:** each replacement keeps the current public props where practical, so call sites change little.

| Component | Current implementation | What Radix adds | Package |
|---|---|---|---|
| Dialog, Drawer, ConfirmDialog | Native `<dialog>` + `showModal()` | `@radix-ui/react-dialog` / `react-alert-dialog`: portal, scroll lock with scrollbar compensation, nested-dialog stacking, animation lifecycle | Package 3 (first module with forms in dialogs) |
| DropdownMenu | Custom APG menu button | `react-dropdown-menu`: typeahead, submenus, checkbox/radio items, collision-aware positioning, works with server-composed children | Package 2 (account menu with sign-out) |
| Tooltip | Custom hover/focus tooltip | `react-tooltip`: delay groups, collision handling, portal, touch behaviour | Package 3 |
| Tabs | Custom roving tabindex | `react-tabs`: automatic/manual activation, orientation, RTL arrow handling | Package 3 |
| Select | Native `<select>` | `react-select`: styled listbox with consistent cross-browser rendering. Keep native for simple forms. | Package 3 (filters), optional |
| Combobox / autocomplete | Not provided | Popover + listbox pattern (e.g. Radix Popover with cmdk): skills, locations, job titles | Package 3 |
| Popover | Not provided | `react-popover`: filter panels, inline help | Package 3 / 5 |
| Toast | Custom live region | `react-toast`: swipe to dismiss, F8 hotkey viewport, pause on hover/focus, queueing | Package 2 (auth feedback) |
| Avatar | Initials only | `react-avatar`: image loading with initials fallback | Package 3 (profile photos) |
| ButtonLink / IconLink | Separate link components | `react-slot` (`asChild`): one Button that renders any element | Any; low priority |
| Checkbox | Native input | `react-checkbox`: indeterminate state for table bulk selection | Package 5 (employer tables) |
| Switch, Radio | Native/ARIA | `react-switch`, `react-radio-group`: mainly styling consistency | Optional |

## 5. Branded 404: recommendation (not implemented)

**Current behaviour:**
- An unknown URL outside the shell areas gets the default Next.js 404 page. It is unbranded, English-only and has no navigation home.
- Unknown shell sections already render the shell's own not-found page with HTTP 404 (`not-found.preview.tsx`).

**Recommendation:**
1. Add `src/app/not-found.tsx`, a server component that:
   - renders the existing `NotFoundState` inside the public header/footer;
   - offers one primary action ("Back to home") and a secondary link to the public sections;
   - uses token colours and supports dark mode and RTL;
   - keeps the HTTP 404 status (Next.js sets it for `not-found.tsx`) and `robots: noindex`;
   - adds no tracking.
2. Add `src/app/global-error.tsx` as a minimal branded fallback for root-layout failures. It must render its own `<html>`/`<body>` and must not depend on providers.
3. Extend `e2e/not-found.spec.ts` to assert status 404, the heading, the home link and the noindex meta. Run axe on the page in both themes.
4. After visual approval, add light/dark, desktop/mobile baselines for the 404 page via the manual visual-baseline workflow.
5. Copy and wording need owner approval, since this is a user-facing label.

**Effort and risk:** small, no dependencies. The production route list grows by no new routes, because `/_not-found` already exists.

## 6. Commands run in this checkpoint

**Changed files:**
- `frontend/e2e/shells.spec.ts`
- `frontend/src/components/ui/{switch,choice}.tsx`
- `frontend/src/components/ui/primitives.test.tsx`
- `frontend/src/components/layout/public-mobile-menu.tsx`
- `frontend/src/components/layout/shells.test.tsx`
- `frontend/src/app/globals.css`
- this document, `PROJECT_STATUS.md`, `IMPROVEMENT_REGISTER.md`, `audit-logs/package-1/README.md`

**Commands** (logs in `stabilization-*.log`):
- `pnpm format:check`, `pnpm lint`, `pnpm typecheck`, `pnpm test`
- `playwright test e2e/shells.spec.ts e2e/landing.spec.ts e2e/accessibility.spec.ts e2e/studio.spec.ts --project=desktop-chromium --project=mobile-chromium --trace off`
