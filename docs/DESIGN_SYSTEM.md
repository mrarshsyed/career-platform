# Design system foundations (Milestone 1.3)

Status: implemented on branch `milestone/1.3-design-foundations`, 2026-12-04. Awaiting review and owner approval.
Implements D-012 to D-019 (`DECISIONS.md`). Components arrive in Milestone 1.4; this milestone delivers tokens, themes, typography, density, motion, the AI visual language, a temporary brand configuration and the Design System Studio.

## File map (`frontend/`)

| Path | Purpose |
|---|---|
| `src/config/brand.ts` | **Brand configuration (D-012).** Name, monogram, tagline, logo variants, favicon path, brand palettes, font choices, domain, SEO, social and future email settings |
| `src/config/site.ts` | Site URL (`NEXT_PUBLIC_SITE_URL`) validation and root metadata built from the brand |
| `src/config/studio.ts` | Studio availability rule, route, page extension and build marker (D-018) |
| `src/design-system/tokens/primitives.ts` | Layer 1: palettes, radius, shadow, durations, easing, breakpoints |
| `src/design-system/tokens/semantic.ts` | Layer 2: semantic color roles, light and dark themes, required contrast pairs |
| `src/design-system/tokens/component.ts` | Layer 3: component tokens (focus ring, controls, buttons, cards, badges, gradients) |
| `src/design-system/tokens/experience.ts` | Layer 4: density, motion contexts, AI states, experience contexts |
| `src/design-system/tokens/typography.ts` | Font stacks, type scale, locale typography (English, Arabic) |
| `src/design-system/tokens/css.ts` | Renders all layers to CSS for Tailwind CSS 4 |
| `src/styles/tokens.css` | **Generated.** Never edit; run `pnpm tokens:generate` |
| `src/design-system/fonts.ts`, `src/fonts/` | Self-hosted fonts via `next/font/local`, with licenses |
| `src/design-system/theme/` | Pre-paint script, theme store, `useTheme`, `ThemeController`, `ThemeSwitcher` |
| `src/design-system/brand/` | Placeholder `Logo` component and favicon SVG generator |
| `src/design-system/motion/` | `usePrefersReducedMotion` hook |
| `src/design-system/studio/`, `src/app/design-system/page.studio.tsx` | Design System Studio (development builds only) |
| `src/app/brand/icon.svg/route.ts` | Favicon generated from the brand configuration (static) |
| `scripts/generate-tokens.ts` | Writes `src/styles/tokens.css` |
| `scripts/verify-studio-exclusion.mjs` | Fails if a staging or production build contains the studio |

## Token layers (D-019)

Tokens are defined **once**, in TypeScript. `renderTokenCss()` turns them into CSS; `pnpm tokens:generate` writes `src/styles/tokens.css`, which `globals.css` imports after Tailwind. A unit test fails if the committed CSS differs from the generator output, so the TypeScript and CSS can never drift. The generator runs on Node.js 22.18+ type stripping, so token modules import each other with explicit `.ts` extensions and avoid runtime-only TypeScript syntax (enums, namespaces).

| Layer | Contents | CSS form | Who uses it |
|---|---|---|---|
| 1. Primitive | Palettes `primary secondary ai neutral success warning error info` (50–950), radius, shadow, easing, type scale, font stacks | `@theme static` (Tailwind utilities such as `bg-primary-600`, `rounded-lg`, `text-h3`, `ease-standard`) | Semantic, component and experience tokens; migrated reference markup during 1.7–1.14 |
| 2. Semantic | Roles: `background foreground card popover muted subtle-foreground primary secondary accent destructive border input ring link` and `success/warning/error/info` × `{solid, -foreground, -surface, -surface-foreground, -border}` | Light defaults in `@theme static`; every theme also as `[data-theme="…"]` | All new UI: `bg-background`, `text-muted-foreground`, `border-border` |
| 3. Component | `--focus-ring-*`, `--control-*`, `--button-primary-*`, `--card-*`, `--badge-radius`, `--overlay-backdrop`, `--ai-gradient`, `--brand-gradient` | Plain custom properties, redeclared on `[data-theme] [data-density] [data-experience] [data-motion]` so references resolve inside scoped regions | Milestone 1.4 components |
| 4. Experience | `--density-*`, `--target-min`, `--duration-*`, `--motion-<context>-duration/easing`, `--ai-<state>-surface/border/foreground/accent` | Custom properties switched by `data-density`, `data-experience`, `data-motion`, `data-theme` and media queries | Layouts and components that adapt to context |

### Naming conventions

- CSS custom properties are kebab-case. Tailwind namespaces are kept so utilities exist: `--color-*`, `--radius-*`, `--shadow-*`, `--ease-*`, `--text-*`, `--font-*`.
- Primitive colors: `--color-<palette>-<step>`. Semantic colors: `--color-<role>` with no step. A role's text color on its own background is `<role>-foreground`; a tinted background is `<role>-surface`, with `<role>-surface-foreground` text on it.
- Semantic names follow shadcn/ui (D-003) where one exists, so 1.4 components need no renaming. Caveat inherited from the reference: `secondary` (semantic, neutral secondary surface) is unrelated to the `secondary-50…950` brand palette (purple). Use `secondary-<step>` only for brand accents.
- Component tokens: `--<component>-<property>[-<state>]`. Experience tokens: `--density-*`, `--motion-<context>-*`, `--ai-<state>-*`.
- TypeScript exports mirror the CSS names (`themes.dark.colors["muted-foreground"]`, `densityScales.compact.controlHeight`).

### Usage guidelines

- Use semantic tokens for color: `bg-card text-card-foreground border-border`. Do not use raw palette steps in new components except for brand accents and data visualisation, and never Tailwind's default palettes (`slate`, `amber`, …).
- Use the type scale (`text-h1` … `text-code-sm`) for new text. Tailwind's default `text-sm` etc. remain available because the reference screens use them.
- Use component tokens for shared decisions (`h-(--control-height)`, `rounded-(--card-radius)`), not literal values.
- Use logical utilities only: `ms- me- ps- pe- start- end- text-start border-s`. Mirror directional icons with `rtl:-scale-x-100`. Put numbers, code and URLs in `dir="ltr"` spans.
- Animate `transform` and `opacity` only, with `duration-(--motion-<context>-duration) ease-(--motion-<context>-easing)`.
- Never pair AI state colors without the label and icon (WCAG 1.4.1).
- Do not hardcode brand names, colors or fonts. Read them from `brand.ts` or tokens.

## Brand configuration (D-012)

`src/config/brand.ts` holds the complete identity. To change the brand, edit that file, run `pnpm tokens:generate`, update the reviewed screenshot baselines, and nothing else. What it drives:

| Field | Drives |
|---|---|
| `name`, `seo.*`, `description` | `<title>` (`Career platform (development)`, environment-suffixed outside production), `applicationName`, Open Graph site name |
| `monogram`, `logo.gradient` | `<Logo>` placeholder mark and the generated favicon `/brand/icon.svg` |
| `colors.primary/secondary/ai` | Primitive brand palettes, hence every semantic role built on them |
| `typography` | Which registered fonts are used (adding a font also needs a `next/font/local` entry in `fonts.ts`, because next/font requires literal options) |
| `domain` | `developmentUrl` fallback for `metadataBase`; `productionDomain` stays `null` until decided. Deployed builds set `NEXT_PUBLIC_SITE_URL` |
| `social`, `email` | Typed placeholders (`null`) for Open Graph images and future email branding; nothing reads `email` yet |

Current values are a **temporary identity**: name `Career platform`, monogram `CP`, tagline `Placeholder tagline (brand pending)`, indexing disabled. The mark is a monogram on the reference's primary→secondary gradient (the same construction as the reference's `Sparkles` square), not a logo. No candidate brand name is hardcoded; a unit test fails if `buraq` appears anywhere in `src/`.

## Theme architecture (D-013)

- **Preference:** `light`, `dark` or `system`, stored in `localStorage["cp-theme-preference"]`. Invalid or missing values mean `system`.
- **No flicker:** an inline script in `<head>` (`themeInitScript`) runs before the body is parsed and sets `data-theme` and `data-theme-preference` on `<html>`. CSS selects colors and `color-scheme` from `data-theme`, so the first paint is already correct. A browser test verifies the attribute is set when `<body>` is first inserted.
- **No hydration mismatch:** the server never renders `data-theme`; `<html suppressHydrationWarning>` covers only that element's attributes. Client state is read with `useSyncExternalStore` and a `null` server snapshot, so the switcher renders identically on the server and during hydration, then updates.
- **Runtime sync:** `ThemeController` (root layout) follows live system changes while the preference is `system` and changes made in other tabs (`storage` event).
- **Fallback:** without JavaScript or storage, no `data-theme` is set and `@media (prefers-color-scheme: dark) { :root:not([data-theme]) }` applies the dark theme from the system preference.
- **Tailwind `dark:` variant** follows `data-theme="dark"`, not the media query.
- **Scoping:** any element with `data-theme="dark"` re-themes its subtree (semantic and component tokens are redeclared there).
- **Future themes:** add an entry to `themes` in `semantic.ts`. The type requires every role; the generator emits its block; contrast tests cover it; `ThemeSwitcher` lists it. A high-contrast theme would be one such entry (possibly paired with `prefers-contrast: more`). Enterprise (tenant) themes would override the brand palettes under a scoped attribute such as `[data-brand="…"]`, which also requires redeclaring the semantic tokens on that element. Neither is implemented.
- **Contrast:** every pair in `contrastPairs` passes WCAG 2.2 AA in both themes (4.5:1 text, 3:1 large text and UI). The studio shows the computed ratios; unit tests enforce them; axe checks the rendered studio in both themes.

## Typography and fonts (D-014)

| Role | Font | Version / source | License | Files (self-hosted, `src/fonts/`) |
|---|---|---|---|---|
| Latin UI and content | Inter (variable, weight 100–900) | Inter 4.1 via `@fontsource-variable/inter` 5.3.0 (npm, downloaded once; not a dependency) | SIL OFL 1.1 | `inter-latin-wght-normal.woff2` (48 KB, preloaded), `inter-latin-ext-wght-normal.woff2` (85 KB, on demand) |
| Arabic | Noto Sans Arabic (variable, 100–900) | `@fontsource-variable/noto-sans-arabic` 5.3.0 | SIL OFL 1.1 | `noto-sans-arabic-arabic-wght-normal.woff2` (166 KB, on demand) |
| Code and data | JetBrains Mono (variable, 100–800) | `@fontsource-variable/jetbrains-mono` 5.3.0 | SIL OFL 1.1 | `jetbrains-mono-latin-wght-normal.woff2` (40 KB, on demand) |

License texts: `src/fonts/licenses/`. SHA-256 of each file: `audit-logs/milestone-1.3/fonts.sha256`.

`next/font/local` serves the files from the application origin, adds size-adjusted fallback faces (reduces layout shift) and exposes `--font-inter`, `--font-inter-ext`, `--font-noto-sans-arabic` and `--font-jetbrains-mono` on `<html>`. Each face has a `unicode-range`, so Latin Extended, Arabic and mono files download only when a page uses those characters. Only Inter Latin is preloaded.

Language configuration (`locales` in `typography.ts`): English → LTR, Inter stack, line height 1.5; Arabic → RTL, Noto Sans Arabic first (Inter for embedded Latin), line height 1.725 (scale 1.15). The generator emits a `:lang(<code>)` rule per locale. `<html>` gets `lang` and `dir` from `defaultLocale`. Adding a language means adding a `locales` entry (and a font if its script needs one). Translations and localized routing are not in scope.

Type scale: the reference `Guidelines.md` scale, implemented as Tailwind `--text-*` tokens with line height, weight and letter spacing: `display-xl/lg/md/sm`, `h1`–`h6`, `body-xl`–`body-xs`, `label-lg/md/sm`, `code-lg/md/sm`. Display sizes and `h1` are fluid (`clamp()`), from a mobile minimum up to the reference size at about 1280 px.

**Deviations from the reference (fonts):**

1. Google Fonts CDN imports replaced by self-hosted files (privacy, performance, offline builds, no third-party request).
2. Variable fonts instead of static weights 300–800. All reference weights render; nothing above 800 is used.
3. Arabic font added (the reference has none). Noto Sans Arabic was chosen for its neutral, humanist design that pairs with Inter, full weight axis, broad Arabic-script coverage and OFL license. IBM Plex Sans Arabic was considered; it has no variable build on npm.
4. Cyrillic, Greek and Vietnamese subsets of Inter are not included (not needed for English and Arabic). Text in those scripts uses system fonts.

## Density (D-015)

| Density | Default for | Control height | Padding x | Control text | Gap | Section gap | Card padding | Row height |
|---|---|---|---|---|---|---|---|---|
| Comfortable | Candidate (and `:root`) | 2.75rem (44 px) | 1.125rem | 1rem | 1rem | 2rem | 1.5rem | 3.5rem |
| Standard | Employer | 2.5rem (40 px) | 1rem | 0.875rem | 0.75rem | 1.5rem | 1.25rem | 3rem |
| Compact | Super Admin | 2rem (32 px) | 0.75rem | 0.8125rem | 0.5rem | 1rem | 1rem | 2.25rem |

- Set the context with `data-experience="candidate|employer|admin"` (from 1.5 layouts). An explicit `data-density` always wins; that is the hook for a future user preference.
- Accessible targets: `--control-height` is `max(density height, --target-min)`. `--target-min` is 24 px for fine pointers (WCAG 2.2 SC 2.5.8) and 44 px under `@media (pointer: coarse)` at every density, so compact controls grow on touch screens (responsive density).

## Motion (D-016)

Primitive durations: `instant 0`, `fast 150`, `base 200`, `slow 300` (reference values), `slower 500`, `loop 1500` ms. Easing: `standard` (reference ease-in-out), `enter` (ease-out), `exit` (ease-in), `linear`.

| Context | Duration | Easing | Use |
|---|---|---|---|
| `hover` | fast | standard | Color, shadow and small transforms on pointer interaction |
| `feedback` | base | standard | Toggles, checkboxes, validation |
| `overlay-enter` | base | enter | Dropdowns, popovers, dialogs, sheets appearing |
| `overlay-exit` | fast | exit | Exits are shorter than entrances |
| `page` | slow | standard | Route-level and large layout changes; sparingly |
| `ai-processing` | loop | linear | Looping progress; becomes a static "In progress" label when motion is reduced |

Reduced motion: under `prefers-reduced-motion: reduce`, and on any element with `data-motion="reduce"` (future user preference; used by the studio), every `--duration-*` and `--motion-*-duration` is `0ms`. The global `!important` safety net from 1.1 still catches animations not built on tokens. Performance: animate `transform`/`opacity` only; no layout-property transitions; loops stop when reduced.

## AI visual language (D-017)

Each state has a text label, an icon, a border style and a color set per theme (`aiStateStyles`, CSS `--ai-<state>-*`). Meaning never depends on color alone.

| State | Label | Border | Color family | Meaning and rule |
|---|---|---|---|---|
| `generated` | AI-generated | solid | ai (cyan) | Produced by a model; always editable or dismissible |
| `inferred` | Inferred | dashed | secondary (purple) | Derived, not stated; invite confirmation |
| `verified` | Verified evidence | solid | success | Only when verification happened; name the source |
| `uncertain` | Uncertain | dotted | warning | Say what is missing; never show unmeasured numeric confidence |
| `recommendation` | Recommendation | solid | primary | A suggestion with its reason; the person decides |
| `processing` | Processing | dashed | neutral | In progress; never show placeholder results |
| `human-review` | Human oversight | double | info | A person reviews before it takes effect |

All foreground and accent colors meet AA on their surfaces in both themes (unit tested). The studio shows specimens only; no AI runs and no confidence values or results are displayed. The reference's AI gradient (`ai-500 → secondary-500`) is available as `--ai-gradient` for decorative emphasis, never as the only signal.

## Design System Studio (D-018)

- **Route:** `/design-system`, **development builds only**.
- **Exclusion mechanism:** the route file is `src/app/design-system/page.studio.tsx`. `next.config.ts` registers the `studio.tsx` page extension only when `NEXT_PUBLIC_APP_ENV` resolves to `development` (an invalid or missing value in a production build counts as "not development"). In staging and production builds the file is not a route and none of its code is compiled. The page additionally calls `notFound()` outside development and is `noindex`.
- **Verification:** CI builds with `NEXT_PUBLIC_APP_ENV=production` and runs `pnpm verify:studio-excluded`, which checks the route manifests, the compiled route directory and every build output file for the studio's unique marker string. Running it against a development build fails, which proves the check can detect the studio (`audit-logs/milestone-1.3/studio-exclusion.log`).
- **Previews:** brand (logo variants, configuration), token layers, primitive palettes, semantic roles in the current theme, computed AA contrast table for both themes, typography (English and Arabic specimens, full type scale), density, motion (play each context), direction, AI visual language, radius and elevation.
- **Controls:** Theme (whole page, persisted), Experience, Density, Language and direction, Motion (preview region only).
- **Run it:** `cd frontend && pnpm dev`, open http://localhost:3000/design-system. Or `pnpm build && pnpm start` with `NEXT_PUBLIC_APP_ENV=development`.
- Package 1 added the shared component gallery at `/design-system/components` (same exclusion).

## Shared components and application shells (Package 1)

Status: implemented on branch `milestone/package-1-shared-foundation`, awaiting review. Evidence: `audit-logs/package-1/`.

**Components** (`frontend/src/components/`): see its README for the list. Principles:

- Native elements first: `<dialog>` with `showModal()` (focus containment, Escape, inert background) for dialogs, drawers and confirmations; native `<select>`, checkbox and radio inputs; `role="switch"` button. No Radix/shadcn package is installed and none was added (no dependency approval); APIs follow shadcn naming so a later port stays mechanical.
- Tokens only: control height, padding and font size from `--control-*` (density-aware), cards from `--card-*`, badges from `--badge-radius`, overlays from `--overlay-backdrop`, motion from `--motion-<context>-*`. The brand-tinted active navigation state uses the `primary-surface` / `primary-surface-foreground` semantic roles in one constant (`activeNavClass`).
- Accessibility: icon-only controls require a label; fields wire `aria-describedby`; tabs (roving tabindex, arrows mirrored in RTL), menu button (APG keyboard model), tooltip (hover and focus, Escape, WCAG 1.4.13), toasts (persistent polite live region named "Status messages", errors never auto-dismiss, pause on hover/focus); every state pairs an icon with text.
- Reduced motion: transitions use motion tokens (0 ms when reduced); the spinner and skeleton also stop with `motion-reduce:animate-none`.

**Semantic roles added in the Package 1 finalization (IMP-040).** These replace literal palette classes; the light/dark values equal the classes they replace:

| Role | Light | Dark | Use |
|---|---|---|---|
| `canvas` | neutral-50 | neutral-950 | Shell page canvas behind cards |
| `canvas-alternate` | neutral-50 | neutral-900 | Alternating landing sections |
| `primary-surface` / `primary-surface-foreground` | primary-50 / primary-700 | primary-950 / primary-200 | Active navigation (and future selected states) |
| `primary-border` | primary-200 | primary-800 | Brand-tinted hover borders |
| `emphasis-foreground` | primary-600 | primary-300 | Section eyebrows |
| `brand-foreground` | neutral-0 | neutral-0 | Text and icons on brand gradients (logo mark, avatar, landing tiles) |

- New contrast pairs are covered by the AA tests, and `brand-foreground` is tested against both brand gradient stops.
- Decorative brand illustration stays on palette primitives as permitted brand accents: hero and blob gradients, gradient text, the step connector, tile gradients, the hero badge and the availability band end stop.

**Root error pages (IMP-042):**
- `app/not-found.tsx` is the branded 404 inside the public frame, with HTTP 404 and noindex.
- `app/global-error.tsx` replaces the root layout when it fails. It renders its own document, imports the global styles, and uses no providers. It offers retry and a full-page "Back to home". Error details are never shown.
- The fallback view can be inspected at `/design-system/error-fallback`, a development-only studio harness.

**Shells** (`components/layout/`, routes in `src/app/`):

| Area | Route (this codebase) | Planned host (D-001) | Density | Navigation |
|---|---|---|---|---|
| Public | `/` (`(public)` route group) | apex | comfortable | header with in-page anchors, mobile disclosure menu, footer |
| Candidate | `/career` | apex `/career` | comfortable | top navigation from `lg`; bottom navigation below `lg`; search, inbox, notifications and account entry points |
| Employer | `/employer` (internal prefix) | employer subdomain | standard | grouped sidebar from `lg`; modal drawer below |
| Super Admin | `/admin` (internal prefix) | admin subdomain | compact | grouped sidebar from `lg`; modal drawer below |

All navigation is defined once in `src/config/navigation.ts` (typed; hrefs built from each area's `basePath`; every module marked `unavailable` with its planned package). Destinations render `UnavailableState`; unknown sections return HTTP 404 with the shell's not-found page; unknown deeper paths use the root 404.

**Development-only previews:** shell route files use the `.preview.tsx` page extension, registered only when `NEXT_PUBLIC_APP_ENV` is `development` (as `.studio.tsx`, D-018). Layouts re-check at render time. `pnpm verify:studio-excluded` now also checks `/career`, `/employer`, `/admin` and the preview marker. This is not access control (D-006); Package 2 provides server-side authorization.

**Intentional visual deviations (need owner review):** candidate bottom navigation below `lg` instead of the reference's drop-down menu at `md`; no motion-library entrance animations; landing copy adapted to describe planned capabilities, without the reference's acquisition cards, statistics, pricing claim or sign-in/sign-up links; workspace top bar without the reference's global search, workspace switcher and AI assistant button (they would be non-functional); generic avatar instead of fictitious users. See `IMPROVEMENT_REGISTER.md` IMP-028–IMP-036.

## Reference audit and reconciliation

Sources inspected: `design-reference/src/styles/{design-tokens,theme,fonts}.css`, `default_shadcn_theme.css`, `Guidelines.md`, `src/app/pages/BrandKit.tsx`, the shadcn primitives in `src/app/components/ui/`, and utility usage across all 118 `.tsx` files. Rule applied: **the values that actually render in the reference win**. In the reference, `design-tokens.css` is unlayered `:root` CSS, so it overrides Tailwind's layered theme variables for the same names.

| # | Inconsistency in the reference | Resolution |
|---|---|---|
| R1 | `BrandKit.tsx` documents different hex values from `design-tokens.css`: secondary as fuchsia (`#d946ef`), AI as violet (`#8b5cf6`), neutral as cool gray (`#737373`), several primary steps differ (e.g. `primary-400 #8b92f8`) | `design-tokens.css` values adopted (purple, cyan, warm stone): they are what renders, and match `Guidelines.md` |
| R2 | `BrandKit.tsx` labels radius with Tailwind defaults (`rounded-lg` = 8 px) while the tokens set `--radius-lg: 12px`, which is what renders | Token values adopted (`sm 6, md 8, lg 12, xl 16, 2xl 20, 3xl 24`); `xs 4px` added so `rounded-xs` keeps Tailwind's value |
| R3 | shadcn `--primary: #030213` (near-black) coexists with brand `--color-primary-500/600` (indigo). Bare `bg-primary` is used only in 9 shadcn primitives (18 uses), none of which pages use | Semantic `primary` = brand `primary-600`. **Owner awareness:** shadcn components ported in 1.4 will be indigo, not near-black (IMP-023) |
| R4 | `Guidelines.md` type scale (`text-h3`, `text-body-sm`, …) is never defined in CSS; screens use Tailwind's default sizes; base styles set h1–h4 to `font-weight: 500` | Guidelines scale implemented as tokens; Tailwind defaults kept for migrated screens; base heading styles not adopted (components set weights) |
| R5 | Dark mode is shadcn's grayscale default; brand palettes have no dark mapping; only 15 shadcn files use `dark:` | Brand-derived dark theme designed (needs design review, IMP-024) |
| R6 | Fonts from the Google Fonts CDN; no Arabic font; `font-[Inter,sans-serif]` literal in one file | Self-hosted fonts, Arabic added (see Typography) |
| R7 | Several reference text colors fail AA on white: `text-neutral-400` (2.5:1, 291 uses), `text-ai-500` (2.4:1), `text-success-500` (2.3:1), `text-warning-500/600` (2.1/3.2:1). Light input borders (`neutral-200/300`) and shadcn's `--input: transparent` give controls under 3:1 boundary contrast | Semantic tokens use AA-passing steps (`muted-foreground` neutral-600, `subtle-foreground` neutral-500, `input` neutral-500). Migrating screens must map these utilities to semantic tokens; tracked as IMP-025 (visual change, owner approval in the screen milestones) |
| R8 | Focus: Guidelines specify a 2 px `primary-500` outline with 2 px offset; shadcn uses a 3 px `ring/50` ring | Guidelines version adopted as `--focus-ring-*` |
| R9 | Status palettes have only steps 50/100/500/600/700 (info lacks 700); secondary and AI lack dark steps | Missing steps added from the matching Tailwind palettes (`primitives.ts` marks them) |
| R10 | Transitions: tokens define 150/200/300 ms, screens also use 500/700/1000 ms ad hoc | 150/200/300 kept; `slower 500` and `loop 1500` added; context tokens defined |
| R11 | Product name `CareerAI` hardcoded in reference navigation | Not used. Temporary configurable identity (D-012) |

## Visual baselines changed in this milestone

The foundation placeholder and the 404 page now render with Inter, the semantic warning colors and the reference radius (`rounded-md` 8 px instead of 6 px). Their 14 existing baselines were re-rendered in the pinned Playwright container, reviewed and committed; 14 new studio baselines (light and dark × 7 projects) were added. Details and hashes: `audit-logs/milestone-1.3/visual-baselines.md`.

## Limitations

- The dark theme, Arabic typography and AI state colors are engineering proposals derived from the reference palettes; a design review is recommended (IMP-024).
- High-contrast and enterprise themes are prepared structurally but not implemented.
- Package 1: shared components consume the component tokens; the shells set `data-experience` (candidate, employer, admin).
- Firefox and WebKit run only in CI (as in 1.2).
