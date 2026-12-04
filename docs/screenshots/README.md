# Screenshots: design reference (Milestone 0.1)

Captured with Playwright/Chromium from the **unmodified** `design-reference/` source, at 1× device scale, saved as JPEG (quality 80).

- `prod-*`: production build (`vite build` + `vite preview`), initial route (candidate landing).
- `desktop-*` (1440×900) and `mobile-*` (390×844): individual routes, opened through an audit-only router shim (see `../PROJECT_STATUS.md`, "Verification method"). File names are the route with `/` replaced by `_`.

Notable captures:
- `mobile-dashboard.jpg`: admin shell is not responsive (KNOWN_ISSUES H-03).
- `mobile-candidate_inbox.jpg`: inbox layout breaks on mobile (M-05).
- `desktop-recruiters.jpg`: example of a "Coming Soon" placeholder (M-04).
