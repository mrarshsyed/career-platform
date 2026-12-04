# Testing and CI (Milestone 1.2)

Status: implemented on branch `milestone/1.2-testing-ci`, 2026-12-04. Awaiting review and owner approval.
Applies D-007 (quality gates). Branch protection is prepared, not active: see [`BRANCH_PROTECTION.md`](BRANCH_PROTECTION.md).

## Local commands

Run from `frontend/` after `pnpm install --frozen-lockfile`.

| Command | What it does |
|---|---|
| `pnpm format:check` / `pnpm format` | Prettier check / rewrite |
| `pnpm lint` | ESLint, zero warnings allowed (`--max-warnings=0`) |
| `pnpm typecheck` | `next typegen` + strict `tsc --noEmit` |
| `pnpm test` / `pnpm test:watch` | Vitest unit and component tests (jsdom) |
| `pnpm test:e2e` | Playwright: builds, starts `next start` on 127.0.0.1:3100, runs browser, accessibility and visual tests |
| `pnpm audit:deps` | `pnpm audit --audit-level=high` (fails on high or critical advisories) |

Useful Playwright filters: `pnpm test:e2e --project=desktop-chromium`, `--grep-invert @visual`, `--ui`, `--debug`.
First run on a new machine: `pnpm exec playwright install --with-deps` (downloads browsers that match `@playwright/test`).

## What is tested

| Layer | Location | Covers |
|---|---|---|
| Unit | `src/config/*.test.ts` | `NEXT_PUBLIC_APP_ENV` validation: valid values, fail-closed production builds, invalid values, module-load behaviour |
| Unit | `next.config.test.ts` | Hardening defaults, rendering model unchanged (IMP-012), Turbopack root |
| Unit | `eslint.config.test.ts` | Effective lint config: Next.js, jsx-a11y strict and type-aware rules active; the 6 rules that crash on ESLint 10 stay disabled (IMP-014) |
| Component | `src/app/*.test.tsx` | Placeholder page content and roles; layout `lang`, environment attribute, `noindex` metadata, failure without env in production |
| Browser | `e2e/foundation.spec.ts` | HTTP 200, no `X-Powered-By`, title, robots meta, content, Tailwind applied, no console or page errors |
| Browser | `e2e/not-found.spec.ts` | Unknown and nested unknown routes return HTTP 404 and the not-found page, never the placeholder |
| Browser | `e2e/responsive.spec.ts` | No horizontal scrolling and content inside the viewport for each project and at 320–1920 px (WCAG 1.4.10 reflow), content width cap |
| Accessibility | `e2e/accessibility.spec.ts` | axe-core, WCAG 2.0/2.1/2.2 A+AA + best practices: **zero** violations on `/`; no serious/critical on the 404 page; no keyboard trap. Full axe results are attached to each test |
| Visual | `e2e/visual.spec.ts` (`@visual`) | Full-page screenshots of `/` and the 404 page per project |

Guards against silent passes: Vitest fails when no test matches (`passWithNoTests: false`); Playwright uses `forbidOnly` in CI and **no retries**; axe tests assert that rules actually ran; missing screenshots fail (`updateSnapshots: "none"`).

## Browser and viewport matrix

| Project | Engine | Emulation | Viewport (CSS px) |
|---|---|---|---|
| `desktop-chromium` | Chromium | Desktop Chrome | 1280×720 |
| `desktop-firefox` | Firefox | Desktop Firefox | 1280×720 |
| `desktop-webkit` | WebKit | Desktop Safari | 1280×720 |
| `tablet-webkit` | WebKit | iPad Mini (touch) | 768×1024 |
| `mobile-chromium` | Chromium | Pixel 7 (mobile, touch) | 412×839 |
| `mobile-webkit` | WebKit | iPhone 15 (mobile, touch) | 393×659 |
| `narrow-firefox` | Firefox | Narrow viewport only; Firefox has no mobile emulation | 390×844 |

## CI (`.github/workflows/ci.yml`)

Runs on pull requests to `main`, pushes to `main` and manual dispatch. No path filters, so required checks always report.

| Job | Steps |
|---|---|
| Repository guards | PR must not change `design-reference/`; no tracked `.env` files |
| Quality | frozen-lockfile install → format check → lint → type check → unit tests → production build (`NEXT_PUBLIC_APP_ENV=development`) |
| Dependency audit | `pnpm audit --audit-level=high` |
| Browser tests (chromium / firefox / webkit) | In the pinned `mcr.microsoft.com/playwright:v1.65.2-noble` image (by digest); verifies the image version equals `@playwright/test`; runs all browser, accessibility and visual tests for that engine; uploads `playwright-report/` and `test-results/` |
| CI result | Succeeds only if every job above succeeded. **Use this as the single required status check.** |

Security: `permissions: contents: read` for the whole workflow; `actions/checkout` with `persist-credentials: false`; only `pull_request` (never `pull_request_target`), so fork code runs without secrets or write access; no secrets or deployment credentials are used; every action is pinned to a full commit SHA (tag in a comment); the container image is pinned by digest.

`visual-baselines.yml` is a manual workflow that renders screenshots in the same container and uploads them as an artifact. It never commits or approves. GitHub only offers manual dispatch for workflows present on the default branch, so it becomes usable after this milestone is merged.

Dependabot (`.github/dependabot.yml`): weekly npm updates for `frontend/` and GitHub Actions updates. Tooling minor/patch updates are grouped; runtime packages and majors get individual PRs. `@playwright/test` always gets its own PR because the CI image must be updated with it. No auto-merge exists; every update needs CI and owner review.

## Investigating failures

1. Open the failed job log. Playwright uses the `github` reporter, so failures are annotated on the PR diff.
2. Download the `playwright-report-<engine>` artifact, unzip, run `pnpm exec playwright show-report <dir>/playwright-report`. Traces (`trace.zip`) are kept for failed tests: `pnpm exec playwright show-trace <file>`.
3. Accessibility failures print the violated rule ids and selectors; the attached `axe-results.json` has full details and fix guidance URLs.
4. Reproduce locally with the same project, e.g. `pnpm test:e2e --project=mobile-webkit e2e/responsive.spec.ts`.
5. Lint and format: `pnpm lint` and `pnpm format` locally. Never disable a rule or add `eslint-disable` to make CI green; fix the cause or record it in `IMPROVEMENT_REGISTER.md` for a decision.
6. Build fails with `NEXT_PUBLIC_APP_ENV must be set explicitly`: set the variable (see `frontend/README.md`).

## Screenshot baselines

Baselines live in `frontend/e2e/__screenshots__/visual.spec.ts/<name>-<project>-linux.png`.
They are **only authoritative when rendered in the pinned Playwright container**: fonts and rasterisation differ between operating systems and browser builds, so baselines rendered on a laptop will not match CI.

Comparison is strict: `maxDiffPixels: 0` with Playwright's default per-pixel colour threshold, animations disabled, caret hidden, CSS-pixel scale. Visual tolerance is a pending owner decision (`DECISIONS.md`); do not loosen it without approval.

To update baselines after an intended visual change:

1. Render them in the container, either:
   - run the **Visual baselines (manual)** workflow on your branch and download the `visual-baselines` artifact; or
   - locally with Docker: `docker run --rm --ipc=host -v "$PWD":/work -w /work/frontend mcr.microsoft.com/playwright:v1.65.2-noble bash -c "corepack enable && pnpm install --frozen-lockfile && pnpm test:e2e --grep @visual --update-snapshots=all"`. This installs Linux `node_modules` into the mounted folder, so use a separate clone (or reinstall afterwards) on macOS or Windows; or
   - take the `*-actual.png` files from a failed CI run's `test-results/`.
2. Inspect every changed image (the HTML report shows expected / actual / diff side by side).
3. Commit the images in their own commit with a message explaining the visual change. The reviewer and owner approve them in the PR like any other change. Nothing approves screenshots automatically.

Non-Linux machines: run `pnpm test:e2e --grep-invert @visual` locally, or use the Docker command above.

## Local limitations in the implementation environment

The Milestone 1.2 environment could not download Playwright browsers (CDN blocked), run Docker or download Actions artifacts (blob-storage host blocked). Chromium projects were run locally with a pre-installed Chromium via the local-only `PLAYWRIGHT_CHROMIUM_EXECUTABLE` variable, which is never set in CI. Firefox and WebKit ran in GitHub Actions only.

The initial baselines were rendered by the baseline workflow in the pinned container. That workflow briefly had a push trigger and printed the PNGs with their sha256 to the job log; both were removed in the next commit. The PNGs were decoded, hash-verified, reviewed and committed (`audit-logs/milestone-1.2/visual-baselines.log`). Evidence: `audit-logs/milestone-1.2/`.
