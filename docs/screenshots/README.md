# Screenshots: design reference (Milestone 0.1)

Captured with Playwright/Chromium from the **unmodified** `design-reference/` source, at 1× device scale, saved as JPEG (quality 80).

- `prod-*`: production build (`vite build` + `vite preview`), initial route (candidate landing).
- `desktop-*` (1440×900) and `mobile-*` (390×844): individual routes, opened through an audit-only router shim (see `../PROJECT_STATUS.md`, "Verification method"). File names are the route with `/` replaced by `_`.

Notable captures:
- `mobile-dashboard.jpg`: admin shell is not responsive (KNOWN_ISSUES H-03).
- `mobile-candidate_inbox.jpg`: inbox layout breaks on mobile (M-05).
- `desktop-recruiters.jpg`: example of a "Coming Soon" placeholder (M-04).

## Launch preparation (`launch/`)

Representative screens from the public-launch parity pass (`../launch/FIGMA_PARITY.md`). Playwright Chromium, 1× scale, JPEG quality 68, cropped to the first 2600 px.
- `figma-*`: the reference, from a scratch copy whose start route was patched; `design-reference/` itself was not changed.
- `before-*`: the product at `main` `8b79453`.
- `after-*`: this branch.
- Viewports: `desktop` 1440×900, `mobile` 390×844.
- Data: synthetic `example.test` accounts, *Northwind Analytics (synthetic)* and full-stack test organizations; no real data.
- The round *N* button at the lower left is the Next.js development indicator (development server only).

## Onboarding and profile (`onboarding-profile/`)

Representative states from the onboarding and profile parity checkpoint (`../launch/ONBOARDING_PROFILE_PARITY.md`). Playwright Chromium, 1× scale, JPEG quality 72, cropped to the first 2600 px.
- `figma-*`: the reference, from a scratch copy whose onboarding phase and step were read from the URL; `design-reference/` itself was not changed.
- `before-*`: the product at `main` `0240155`.
- `after-*`: this branch.
- States: `onb-new` (new candidate), `onb-manual-personal` and `onb-manual-experience` (partly completed), `onb-review` and `profile-full` (populated), `profile-new` (empty profile), `onb-cv-upload` and `onb-cv-review` (CV path, synthetic CV and the AI test provider).
- Data: synthetic `example.test` candidates only. The round *N* button at the lower left is the Next.js development indicator.
