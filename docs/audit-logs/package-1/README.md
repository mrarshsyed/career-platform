# Package 1 — Shared Application Foundation: evidence

Branch `milestone/package-1-shared-foundation`, based on `main` at `32a47e5` (PR #6 merge, verified as an ancestor). Date 2026-12-04. All commands were run in `frontend/` in the implementation container; logs are the real output.

## Results

| Check | Command | Result | Log |
|---|---|---|---|
| Format | `pnpm format:check` | pass | `format-check.log` |
| Lint (zero warnings) | `pnpm lint` | pass | `lint.log` |
| Strict TypeScript | `pnpm typecheck` | pass | `typecheck.log` |
| Unit and component tests | `pnpm test` | 16 files, 226 tests passed | `unit-tests.log` |
| Production build (development env) | `NEXT_PUBLIC_APP_ENV=development pnpm build` | pass, 42 static pages | `build-development.log` |
| Production build + exclusion | `NEXT_PUBLIC_APP_ENV=production pnpm build && pnpm verify:studio-excluded` | pass; routes `/`, `/_not-found`, `/brand/icon.svg` only | `exclusion-production.log` |
| Staging build + exclusion | same with `staging` | pass | `exclusion-staging.log` |
| Exclusion negative control | verify against a development build | fails as expected (manifests, route dirs, markers) | `exclusion-negative-control.log` |
| Production runtime | `next start` on the production build | `/` 200; `/career*`, `/employer*`, `/admin*`, `/design-system*` 404 | `production-routes.log` |
| Browser tests (Chromium) | `playwright test --project=desktop-chromium --project=mobile-chromium --grep-invert @visual` with the pre-installed Chromium (`PLAYWRIGHT_CHROMIUM_EXECUTABLE`) | 166 passed, 6 skipped (keyboard tests on touch projects; bottom-nav test on desktop) | `e2e-chromium-local.log` |
| Dependency audit | `pnpm audit --audit-level=high` | no known vulnerabilities | `dependency-audit.log` |
| design-reference unchanged | `git diff --quiet origin/main -- design-reference` | unchanged | (CI guard also runs) |

Not run here: Firefox and WebKit projects and the `@visual` screenshot comparisons (pinned container, IMP-019); they run in GitHub Actions. An earlier local run showed one failure of an unchanged studio density test under load that did not reproduce in 6 repeats (IMP-036).

## Finalization checkpoint

See `FINALIZATION.md`: the branded 404 and global error fallback, the toast region rename, semantic tokens with pixel-comparison evidence, deployment verification requirements, screenshots, owner-approved baseline re-rendering, and new local results (`finalization-*.log`). The Results table above is the original Package 1 run, kept as history.

## Stabilization checkpoint

See `STABILIZATION.md`: CI results for run `47328706657` and the fix for the Firefox/WebKit reduced-motion assertion, studio flake investigation, self-review findings and fixes, deferred functionality by package, Radix recommendations, branded 404 recommendation and the development-preview enablement analysis.

## Implemented, simulated, missing

- **Implemented:** shared components and states; candidate, employer and Super Admin shells with centralized typed navigation; public layout and landing page; route-level loading, error and not-found boundaries; development-only exclusion of shells and component gallery, with build verification.
- **Simulated:** nothing. No mock sessions, personas, data or AI output were added. Shells show "Not signed in" and an explicit unavailable state for every destination.
- **Missing (out of scope):** authentication and authorization (Package 2), every business module (Packages 3–6), host/subdomain routing (infrastructure), visual baselines for new pages (IMP-030).

## Routes

| Route | Environments | Content |
|---|---|---|
| `/` | all | Public landing page |
| `/career`, `/career/{opportunities,applications,grow,agent,search,inbox,notifications,profile}` | development only | Candidate shell + unavailable state |
| `/employer`, `/employer/{jobs,candidates,pipeline,interviews,offers,talent,intelligence,reports,settings,notifications,account}` | development only | Employer shell + unavailable state |
| `/admin`, `/admin/{organizations,users,candidates,jobs,roles,master-data,ai,assessments,analytics,communications,security,settings,notifications,account}` | development only | Super Admin shell + unavailable state |
| `/design-system/components` | development only | Component gallery |
| any other path | all | HTTP 404 (shell 404 inside an area, root 404 elsewhere) |

## Intentional deviations from the reference (need owner review)

1. Candidate bottom navigation below `lg` (requirement) instead of the reference's drop-down menu at `md` (IMP-028).
2. Landing copy describes planned capabilities; acquisition cards, statistics, pricing claim, Beta score badge and sign-in/sign-up links omitted; the reference's motion-library entrance animations are not reproduced (IMP-029).
3. Workspace top bar without global search, workspace switcher and AI assistant; account menus without sign-out or fictitious users (IMP-034).
4. Temporary brand (`Career platform`, `CP` mark) instead of the reference's `CareerAI` (D-012).
5. Indigo semantic primary and AA-passing text colors from Milestone 1.3 (IMP-023, IMP-025).

## Security verification

- Shell previews and the component gallery are not compiled into staging or production builds (page-extension mechanism, D-018 pattern), re-checked at render time, and verified by `verify:studio-excluded` (extended to `/career`, `/employer`, `/admin` and the preview marker), including a negative control.
- These guards are not described or used as security boundaries; Package 2 provides server-side authorization.
- No credentials, secrets, environment files or personal data added; no backend, authentication, AI provider or data access code; no new dependencies (`package.json` and lockfile unchanged).
- Error boundaries never render error messages (digest only). All pages keep `noindex`. Robots and headers unchanged.
- No new critical or high risks identified. Residual: subdomain routing must block internal prefixes on the apex host when introduced (IMP-031).

## CI optimization recommendation (not implemented; IMP-035)

Current CI runs every job (guards, quality, audit, three browser engines) for every pull request, including documentation-only changes. Recommended change-aware strategy, which keeps every existing gate for code changes:

1. Add an always-running `changes` job that computes flags from `git diff --name-only $BASE_SHA HEAD` (no third-party action needed): `docs` (`docs/**`, root `*.md`), `frontend` (`frontend/**`), `backend` (`backend/**`, when it exists), `infra` (`infrastructure/**`, `.github/**`), `deps` (`frontend/package.json`, `pnpm-lock.yaml`).
2. Rules:
   - Documentation only: run `guards` (design-reference and env-file checks) and, optionally, a Markdown link check; skip quality, audit and browser jobs.
   - Frontend: full current pipeline (quality, audit, all browser engines, visual).
   - Backend: backend lint/type/test/migration jobs (future), plus guards; skip frontend browser jobs unless shared contracts change.
   - Infrastructure or workflow changes: run everything (a workflow change must prove the whole pipeline), plus `actionlint`.
   - Dependency changes: full pipeline plus audit.
   - Unknown or unclassified paths: full pipeline (fail safe).
3. Pushes to `main` and a nightly schedule always run the full pipeline and audit.
4. Keep the single required `CI result` job: it must accept `skipped` only for jobs that the `changes` job marked as not needed, and fail otherwise, so branch protection keeps one stable required check (path filters on the workflow trigger would leave required checks pending).

Expected effect: documentation-only PRs finish in about a minute instead of the full browser matrix; code PRs are unchanged. Needs owner approval before any CI change.

## Decisions requested from the owner

1. Review and approve Package 1 and the screenshots in `../../screenshots/package-1/`.
2. Approve or adjust the visual deviations above (IMP-028, IMP-029, IMP-034).
3. Approve rendering landing and shell visual baselines after review (IMP-030).
4. Decide whether Radix primitives should be approved before complex inputs are needed (IMP-033).
5. Approve or decline the change-aware CI strategy (IMP-035).
