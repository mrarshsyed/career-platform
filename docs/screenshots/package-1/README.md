# Package 1 screenshots (for independent visual review)

Captured 2026-12-04 from a local production build (`NEXT_PUBLIC_APP_ENV=development pnpm build && pnpm start`) with the pre-installed Chromium, device scale factor 2, reduced motion. These are **review evidence, not regression baselines** (IMP-030): baselines are rendered in the pinned CI container only after the owner approves the visuals.

File names: `<viewport>-<theme>-<page>.jpg`. Viewports: desktop 1440×900, tablet 768×1024, mobile 390×844 (touch). Landing page and component gallery are full page; shells are viewport captures.

| Page | Route | Desktop | Tablet | Mobile | Dark |
|---|---|---|---|---|---|
| Public landing | `/` | ✓ | ✓ | ✓ | desktop, tablet, mobile |
| Candidate Career Home | `/career` | ✓ | ✓ | ✓ | desktop, tablet, mobile |
| Candidate Opportunities | `/career/opportunities` | ✓ | | ✓ | |
| Employer dashboard | `/employer` | ✓ | ✓ | ✓ | desktop, tablet, mobile |
| Employer pipeline | `/employer/pipeline` | ✓ | | ✓ | |
| Super Admin dashboard | `/admin` | ✓ | ✓ | ✓ | desktop, tablet, mobile |
| Super Admin security | `/admin/security` | ✓ | | ✓ | |
| Shell 404 | `/career/unknown-section` | ✓ | | ✓ | |
| Component gallery (dev only) | `/design-system/components` | ✓ | | | |
| Admin navigation drawer open | `/admin` | | | `mobile-light-admin-drawer-open.jpg` | |

Compare with the reference captures in `../` (e.g. `desktop-candidate_home.jpg`, `desktop-dashboard.jpg`, `mobile-candidate_home.jpg`). Intentional deviations are listed in `../../audit-logs/package-1/README.md`.
