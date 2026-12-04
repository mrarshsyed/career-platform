# Package 1 screenshots: visual review index

Final implementation, captured during the **finalization checkpoint (2026-12-04)**. These replace the earlier Package 1 set.

**How they were captured:**
- From a local production build with development previews enabled (`NEXT_PUBLIC_APP_ENV=development pnpm build && pnpm start`).
- Pre-installed Chromium, device scale factor 2, reduced motion.
- The capture script is a scratch Playwright script, not committed; the pages, viewports and themes are exactly as listed below.

**These are review evidence, not regression baselines.** Regression baselines live in `frontend/e2e/__screenshots__/` and are rendered only in the pinned CI container.

**Naming and viewports:**
- File names: `<viewport>-<theme>-<page>.jpg`.
- Viewports: desktop 1440×900, tablet 768×1024 (touch), mobile 390×844 (touch).
- Full-page captures: landing page, component gallery and 404. All others are viewport captures.

**Global error fallback:** a real root-layout failure cannot be triggered on demand. The fallback is therefore captured through a controlled studio harness, which renders the same `GlobalErrorView` used by `app/global-error.tsx`. The harness exists only in development builds.

**RTL samples:** `dir="rtl"` is forced on English text, as no RTL locale exists yet. The punctuation placement in those captures is therefore expected; they show layout mirroring only.

| Page | Route | Light | Dark |
|---|---|---|---|
| Public landing page | `/` | [desktop](desktop-light-public-landing.jpg), [tablet](tablet-light-public-landing.jpg), [mobile](mobile-light-public-landing.jpg) | [desktop](desktop-dark-public-landing.jpg), [tablet](tablet-dark-public-landing.jpg), [mobile](mobile-dark-public-landing.jpg) |
| Candidate shell: Career Home | `/career` | [desktop](desktop-light-candidate-home.jpg), [tablet](tablet-light-candidate-home.jpg), [mobile](mobile-light-candidate-home.jpg) | [desktop](desktop-dark-candidate-home.jpg), [tablet](tablet-dark-candidate-home.jpg), [mobile](mobile-dark-candidate-home.jpg) |
| Candidate shell: Opportunities (unavailable module) | `/career/opportunities` | [desktop](desktop-light-candidate-opportunities.jpg), [mobile](mobile-light-candidate-opportunities.jpg) | — |
| Candidate shell: section 404 | `/career/unknown-section` | [desktop](desktop-light-candidate-404.jpg), [mobile](mobile-light-candidate-404.jpg) | — |
| Employer shell: dashboard | `/employer` | [desktop](desktop-light-employer-dashboard.jpg), [tablet](tablet-light-employer-dashboard.jpg), [mobile](mobile-light-employer-dashboard.jpg) | [desktop](desktop-dark-employer-dashboard.jpg), [tablet](tablet-dark-employer-dashboard.jpg), [mobile](mobile-dark-employer-dashboard.jpg) |
| Employer shell: pipeline (unavailable module) | `/employer/pipeline` | [desktop](desktop-light-employer-pipeline.jpg), [mobile](mobile-light-employer-pipeline.jpg) | — |
| Super Admin shell: dashboard | `/admin` | [desktop](desktop-light-admin-dashboard.jpg), [tablet](tablet-light-admin-dashboard.jpg), [mobile](mobile-light-admin-dashboard.jpg) | [desktop](desktop-dark-admin-dashboard.jpg), [tablet](tablet-dark-admin-dashboard.jpg), [mobile](mobile-dark-admin-dashboard.jpg) |
| Super Admin shell: security (unavailable module) | `/admin/security` | [desktop](desktop-light-admin-security.jpg), [mobile](mobile-light-admin-security.jpg) | — |
| Component gallery (development only) | `/design-system/components` | [desktop](desktop-light-components-gallery.jpg) | [desktop](desktop-dark-components-gallery.jpg) |
| Branded 404 (IMP-042) | `/this-route-does-not-exist` | [desktop](desktop-light-not-found.jpg), [tablet](tablet-light-not-found.jpg), [mobile](mobile-light-not-found.jpg) | [desktop](desktop-dark-not-found.jpg), [tablet](tablet-dark-not-found.jpg), [mobile](mobile-dark-not-found.jpg) |
| Global error fallback (controlled harness, development only) | `/design-system/error-fallback` | [desktop](desktop-light-global-error.jpg), [tablet](tablet-light-global-error.jpg), [mobile](mobile-light-global-error.jpg) | [desktop](desktop-dark-global-error.jpg), [tablet](tablet-dark-global-error.jpg), [mobile](mobile-dark-global-error.jpg) |

## Interaction and direction states

- [Super Admin navigation drawer open (mobile)](mobile-light-admin-drawer-open.jpg)
- [Global error fallback in RTL (mobile)](mobile-light-rtl-global-error.jpg)
- [Branded 404 in RTL (mobile)](mobile-light-rtl-not-found.jpg)

Total: 49 screenshots.

Compare with the reference captures in `../` (for example `desktop-candidate_home.jpg`, `desktop-dashboard.jpg` and `mobile-candidate_home.jpg`). Intentional deviations are listed in `../../audit-logs/package-1/README.md`.
