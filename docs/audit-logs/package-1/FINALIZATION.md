# Package 1: finalization checkpoint

Date 2026-12-04, on branch `milestone/package-1-shared-foundation` (PR #7).

- No new dependencies and no CI workflow changes.
- Nothing merged or deployed. Package 2 not started.
- Visual baselines were re-rendered only for the two sets this checkpoint necessarily changes, with explicit owner approval (§ 6).

## 1. Historical results (before this checkpoint)

| Item | Result |
|---|---|
| CI run `47328706657` on `0c1a1cd` | Failed: the reduced-motion assertion in Firefox (2) and WebKit (3). Fixed in the stabilization checkpoint (`STABILIZATION.md`). |
| CI run `47331503481` on `fe1b65f` (stabilization head) | **Success, independently verified by the owner.** guards, quality, audit: success. Chromium 172 passed / 6 skipped; Firefox 177 passed / 1 skipped; WebKit 256 passed / 11 skipped. |
| Stabilization local logs | `stabilization-*.log` |

Everything below this section is new to the finalization checkpoint. Its logs are named `finalization-*.log`.

## 2. Changes implemented

**Branded 404 (IMP-042):** `src/app/not-found.tsx`.
- Renders `NotFoundState` inside the public frame (header, footer, skip link), now shared by the public layout and the 404 page as `PublicFrame`.
- Uses the approved wording, held in `modules/public/not-found-content.ts`:
  - heading "Page not found";
  - the approved description;
  - one primary action, "Back to home" (`/`).
- Every link on the page resolves: home, landing-page anchors, the skip link.
- Served with HTTP 404 and `noindex`, which is also stated explicitly in metadata.
- Branding comes from the brand configuration: logo, name and footer text.
- Token colours throughout, so light/dark and RTL work through logical properties.
- No error details are shown.

**Global error fallback (IMP-042):** `src/app/global-error.tsx` with `components/states/global-error-view.tsx`.
- Renders its own `<html>`/`<body>` and imports the global styles. It uses no theme controller, router context or toast provider.
- Before hydration, the CSS follows the system colour scheme. After hydration, an effect applies the stored theme preference if storage is readable.
- Uses the approved wording.
- "Try again" calls Next.js `retry()`.
- "Back to home" is a plain `<a href="/">`, so it does a full page load rather than relying on a client router that may have failed.
- The error message and digest are never rendered.
- `noindex` and a document title are included.
- Studio harness: `/design-system/error-fallback` (`page.studio.tsx`, development builds only) renders the same view for tests and screenshots, because a root-layout failure cannot be triggered on demand (IMP-044).

**Toast region (IMP-039):**
- The live region is named "Status messages" (`TOAST_REGION_LABEL`).
- The polite announcement and the error persistence are unchanged.

**Semantic tokens (IMP-040):**
- Seven new semantic roles, typed in `tokens/semantic.ts`, with generated CSS (`pnpm tokens:generate`) and new AA contrast pairs. The roles and their values are in `DESIGN_SYSTEM.md`.
- Applied in:
  - the candidate and workspace shells (`bg-canvas`);
  - navigation active states (`primary-surface*`);
  - avatar and logo mark (`brand-foreground`);
  - the landing page: tiles, eyebrows, card hover borders, the alternating section, and the availability band start stop and badge.
- Decorative brand illustration intentionally stays on palette primitives, as listed in `DESIGN_SYSTEM.md`.
- Appearance is preserved, shown by a pixel comparison of 20 full-page captures before and after (`finalization-token-pixel-comparison.log`):
  - 16 captures are identical.
  - The 4 landing captures differ only in the availability badge, by at most 2/255 per channel. The cause is `white/10` → `foreground/10`, where `foreground` is `#fafaf9` in that dark-scoped band.

**Development preview safeguards (IMP-038):**
- `security/SECURITY_RELEASE_GATES.md` § Deployment artifact verification separates:
  - development-only surfaces, which must be absent from the artifact;
  - Package 2 authenticated routes, which must enforce server-side authentication, authorization and tenant isolation, and must not be expected to return 404.
- It states that `.gitignore`, build-time exclusion and the render-time re-check are not security boundaries.
- It requires explicit environment validation, verification of the exact deployed artifact digest, and runtime confirmation.
- `verify:studio-excluded` must move from path-based to marker/extension-based exclusion for `/career`, `/employer` and `/admin` when Package 2 adds real routes there.

**Tests added or updated:**
- `src/app/error-pages.test.tsx` (new):
  - 404 wording, frame, metadata and link validity;
  - global error document rendered on the server with no leak of message, path or digest;
  - retry callback and full-page home link.
- `interactive.test.tsx`: region name "Status messages", and no "Notifications" region.
- `tokens.test.ts`: `brand-foreground` against both brand gradient stops. The new contrast pairs run through the existing AA test.
- `e2e/not-found.spec.ts`:
  - HTTP 404, wording, noindex, branded header and no default text;
  - "Back to home" navigation; dark theme; RTL mirroring without overflow;
  - global error harness: retry increments, home navigation, dark + RTL action order.
- `e2e/accessibility.spec.ts`:
  - the 404 test changed from "no serious/critical" to **no violations at all**, in both themes;
  - the global error fallback has no violations in both themes;
  - toast announcement through "Status messages".
- `e2e/responsive.spec.ts`: reflow at six widths for the 404 page and the error fallback.
- `e2e/visual.spec.ts`: the 404 heading assertion is updated to "Page not found". Comparison strictness is unchanged.

## 3. Verification in this checkpoint (local)

All commands were run in `frontend/`.

| Check | Result | Log |
|---|---|---|
| Format | pass | `finalization-format-check.log` |
| Lint (zero warnings) | pass | `finalization-lint.log` |
| Strict TypeScript | pass | `finalization-typecheck.log` |
| Unit and component tests | 17 files, 253 tests passed | `finalization-unit-tests.log` |
| Token generation consistency | `tokens:generate` output identical to the committed `tokens.css` | `finalization-token-generation.log` |
| Browser tests, Chromium (desktop + mobile, `--grep-invert @visual`) | 208 passed, 6 skipped (pre-existing device-conditional skips) | `finalization-e2e-chromium-local.log` |
| Production build + exclusion | pass; routes `/`, `/_not-found`, `/brand/icon.svg` only | `finalization-exclusion-production.log` |
| Staging build + exclusion | pass | `finalization-exclusion-staging.log` |
| Staging runtime | `/` 200. Unknown URL **404** with branded wording and `noindex`, no default text. `/career*`, `/employer`, `/admin`, `/design-system*` (including the error harness) 404. | `finalization-production-routes.log` |
| Token appearance | 16/20 identical, 4 with ≤2/255 in one badge | `finalization-token-pixel-comparison.log` |

Firefox and WebKit are not installed in this container, and visual comparisons are authoritative only in the pinned CI container. CI covers both (§ 5).

## 4. Screenshots

The updated set has 49 captures, indexed with direct links in `../../screenshots/package-1/README.md`.
- Coverage: landing, the three shells, gallery, branded 404 and global error fallback.
- Desktop, tablet and mobile; light and dark.
- Plus the drawer-open state and RTL samples.

## 5. CI

**Intermediate run: CI `47337492785` on `eb1fde8`.** This head had the code complete but the old baselines. Overall result: failure, as expected for the visual comparisons.

| Job | Result |
|---|---|
| Repository guards | success |
| Quality (format, lint, types, unit, build, exclusion) | success |
| Dependency audit | success |
| Chromium | 208 passed, 6 skipped, **6 failed**: all visual (`not-found`, `studio-light`, `studio-dark` × 2 projects) |
| Firefox | 213 passed, 1 skipped, **6 failed**: all visual (same 3 × 2 projects) |
| WebKit | 309 passed, 11 skipped, **10 failed**: 9 visual (same 3 × 3 projects), plus 1 timeout |

**The WebKit timeout:**
- Test: `[mobile-webkit] studio.spec.ts` "renders every foundation section…".
- It failed at `page.waitForLoadState("networkidle")` after 30 s.
- The test is unchanged. It passed in desktop and tablet WebKit in the same run, and in every earlier run.
- The job ran 13.2 min against 8.3 min in run `47331503481`. Each failing studio visual comparison retries for up to its 45 s capture timeout, which loads the job.
- Recorded under monitoring (IMP-045) and re-checked on the final head. No retry, skip or timeout change was made.

**Run with the approved baselines: CI `47343428993` on `d4e81e7`.** Overall result: **success**.

| Job | Result |
|---|---|
| Repository guards | success |
| Quality (format, lint, types, unit tests, build, exclusion) | success |
| Dependency audit | success |
| Browser tests (chromium) | success: 214 passed, 6 skipped |
| Browser tests (firefox) | success: 219 passed, 1 skipped |
| Browser tests (webkit) | success: 319 passed, 11 skipped |
| CI result (aggregate) | success |

- All 21 visual comparisons passed: `not-found`, `studio-light` and `studio-dark` in all 7 projects.
- Playwright retries are 0, so every pass is a first-attempt pass, and no test was reported flaky.
- The skips are the existing device-conditional skips.

**IMP-045 did not recur.**
- `[mobile-webkit] studio.spec.ts` "renders every foundation section…" passed in 3.4 s. It previously timed out at 30 s.
- Desktop and tablet WebKit passed in 3.1 s and 3.2 s.
- The WebKit job took 8.1 min, back to the 8.3 min of run `47331503481`.
- This supports the earlier diagnosis: the timeout came from job load caused by the 9 failing visual comparisons, each retrying a full-page capture for up to 45 s.
- The test is unchanged and stays under monitoring.

**Documentation-only follow-up commit:** this section was written after run `47343428993`. The CI run on the resulting head is reported in the PR #7 description and the completion report.

## 6. Visual baselines (owner-approved exception)

**The conflict.**
- The branded 404 necessarily changes the committed `not-found-*` baselines (7 images).
- The new semantic roles appear automatically in the Design System Studio colour section, which changes the `studio-light-*` / `studio-dark-*` baselines (14 images).
- The owner was asked and chose to regenerate both sets now.

**What was done:**
- The manual "Visual baselines" workflow was dispatched on this branch: run `47337498114` on `eb1fde8`, success, artifact `visual-baselines`.
- No workflow was modified.
- Landing page and shell baselines were **not** created (IMP-030 stays open for them).

**Download and verification:**
- The download was approved by the owner. The session's permission check had first refused it; it was then allowed after the owner's explicit approval.
- Network access to the artifact storage host `productionresultssa15.blob.core.windows.net` was added to the session environment through the approval-gated environment tool.

| Check | Result |
|---|---|
| Artifact | ID `15842244141`, name `visual-baselines`, 16,880,591 bytes |
| Source | run `47337498114`, "Visual baselines (manual)", event `workflow_dispatch`, path `.github/workflows/visual-baselines.yml`, head `eb1fde8bc7bb31f965b5bf030f957822a9d4c488`, branch `milestone/package-1-shared-foundation`, conclusion success |
| SHA-256 of the downloaded zip | `680d2a6c6ae694947a4a47cb507f1b4a1f11d9ee43b2003c4832df2a4f4d610c`. Equals GitHub's recorded artifact digest and the digest independently supplied by the owner. |
| Contents | Exactly 21 PNG files, all valid PNG data. The file names are identical to the committed `not-found-*` (7) and `studio-light/dark-*` (14) set; no other baseline names. |
| Inspection | 404 baselines show the branded page (header, approved wording, home action, footer). Studio baselines show the semantic roles and contrast pairs, including the new roles. Heights changed accordingly: desktop 404 720 → 780 px, desktop studio 9,045 → 9,421 px. |
| Committed files | The 21 PNGs, byte-identical to the artifact (per-file SHA-256 compared), in commit `d4e81e7`. The same commit updated only this report and the improvement register; no other baseline, source, test or configuration file changed. |

**Confirmed unchanged:**
- CI workflows (`.github/`), `package.json`, `pnpm-lock.yaml` and `playwright.config.ts`, compared against `main`.
- Test thresholds and retry configuration.
- No skip, `fixme`, retry or screenshot threshold was added since the stabilization checkpoint began (`git diff 0c1a1cd..HEAD`).
