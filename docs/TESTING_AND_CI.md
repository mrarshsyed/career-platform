# Testing and CI (Milestones 1.2–1.3)

Status: implemented in Milestone 1.2 (approved, PR #4); extended in Milestone 1.3 on branch `milestone/1.3-design-foundations` (design foundations tests, studio exclusion check). Awaiting review and owner approval.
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
| `pnpm tokens:generate` | Regenerates `src/styles/tokens.css` from the typed token sources (Node.js 22.18+) |
| `pnpm verify:studio-excluded` | After a `NEXT_PUBLIC_APP_ENV=production` (or `staging`) build: fails if the Design System Studio or the shell previews (`/career`, `/employer`, `/admin`, Package 1) are in the output |

Useful Playwright filters: `pnpm test:e2e --project=desktop-chromium`, `--grep-invert @visual`, `--ui`, `--debug`.
First run on a new machine: `pnpm exec playwright install --with-deps` (downloads browsers that match `@playwright/test`).

## What is tested

| Layer | Location | Covers |
|---|---|---|
| Unit | `src/config/*.test.ts` | `NEXT_PUBLIC_APP_ENV` validation: valid values, fail-closed production builds, invalid values, module-load behaviour |
| Unit | `next.config.test.ts` | Hardening defaults, rendering model unchanged (IMP-012), Turbopack root |
| Unit | `eslint.config.test.ts` | Effective lint config: Next.js, jsx-a11y strict and type-aware rules active; the 6 rules that crash on ESLint 10 stay disabled (IMP-014) |
| Component | `src/app/*.test.tsx` | (Placeholder page tests removed in Package 1 with the page); layout `lang`, environment attribute, `noindex` metadata, failure without env in production |
| Browser | `e2e/landing.spec.ts` (Package 1, replaces `foundation.spec.ts`) | HTTP 200, no `X-Powered-By`, title, robots meta, landing structure, availability messaging, anchors, no links to development-only routes, no console or page errors |
| Browser | `e2e/not-found.spec.ts` | Unknown and nested unknown routes return HTTP 404 and the not-found page, never the placeholder |
| Browser | `e2e/responsive.spec.ts` | No horizontal scrolling and content inside the viewport for each project and at 320–1920 px (WCAG 1.4.10 reflow), content width cap |
| Accessibility | `e2e/accessibility.spec.ts` | axe-core, WCAG 2.0/2.1/2.2 A+AA + best practices: **zero** violations on `/`; no serious/critical on the 404 page; no keyboard trap. Full axe results are attached to each test |
| Visual | `e2e/visual.spec.ts` (`@visual`) | Full-page screenshots of `/`, the 404 page and the Design System Studio (light and dark) per project |
| Unit (1.3) | `src/design-system/tokens/tokens.test.ts` | Generated CSS in sync with sources; reference values preserved; every theme defines every role; WCAG AA for every required pair in light and dark; AI state contrast and no numeric confidence; density defaults and minimum target sizes; reduced motion collapses durations; Arabic RTL and font stack; no external font URLs |
| Unit (1.3) | `src/design-system/theme/theme.test.tsx` | Pre-paint script (system, stored, invalid, blocked storage), switcher persistence, live system changes, cross-tab sync |
| Unit (1.3) | `src/config/brand.test.ts`, `studio.test.ts`, `src/design-system/brand/logo.test.tsx`, `next.config.test.ts` | Temporary brand, no hardcoded undecided name, site URL validation, metadata, favicon SVG, studio enabled only in development, page extensions per environment |
| Browser (1.3) | `e2e/theme.spec.ts` | System light/dark, theme set before `<body>` is parsed (no flicker), stored preference, persistence across reloads with no hydration errors, live system changes, cross-tab sync, no-JavaScript fallback |
| Browser (1.3) | `e2e/studio.spec.ts` | Studio sections, noindex, AI states with labels and no percentages, favicon; RTL mirroring and Arabic font; density defaults, overrides and 24/44 px targets; reduced motion (system and studio control); no horizontal scrolling 320–1920 px in RTL |
| Accessibility (1.3) | `e2e/accessibility.spec.ts` | axe on the studio in light, dark and RTL+compact: zero violations; studio radios keyboard operable |
| Build (1.3) | CI step + `scripts/verify-studio-exclusion.mjs` | Production build contains no studio route, compiled route or marker string |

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
| Quality | frozen-lockfile install → format check → lint → type check → unit tests → production build (`NEXT_PUBLIC_APP_ENV=development`) → production build with `NEXT_PUBLIC_APP_ENV=production` + studio exclusion check |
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

Milestone 1.3: baselines were rendered by the manual baseline workflow (dispatched on the milestone branch) and downloaded as the `visual-baselines` artifact after the owner approved network access to GitHub's artifact storage host for the session; no workflow change was needed (`audit-logs/milestone-1.3/visual-baselines.md`). The studio screenshots allow up to 45 s per capture because WebKit needs more than 5 s for two identical full-page captures of the long page; comparison strictness is unchanged.

### Package 1 additions

| Layer | Location | Covers |
|---|---|---|
| Unit | `src/components/ui/primitives.test.tsx`, `interactive.test.tsx` | Buttons and icon controls (accessible names), fields (label/description/error wiring), choices, switch, cards, badges, avatars, table, filter bar, alerts, breadcrumbs, page header, pagination range, loading; tabs keyboard model, dialog/confirm (focus, Escape, backdrop), dropdown menu (APG keys, disabled items, outside click), tooltip, toasts (live region, auto-dismiss, errors persist) |
| Unit | `src/components/states/status-state.test.tsx` | Every state has icon plus text; unavailable copy names the package |
| Unit | `src/config/navigation.test.ts` | Required destinations, unique segments, known icons, all modules unavailable, D-001 base paths, no hardcoded hosts, active-path matching, preview availability per environment |
| Unit | `src/components/layout/shells.test.tsx`, `src/modules/public/landing-page.test.tsx` | Shell landmarks, skip link, `aria-current`, drawer, account menu; landing honesty checks (no statistics, testimonials, pricing or operational claims) |
| Browser | `e2e/shells.spec.ts` | (Package 2A: now at `/design-system/previews/<area>`.) Each shell renders with the preview label and unavailable state; unknown sections HTTP 404; responsive top/bottom navigation and sidebar/drawer; density per experience; skip link, menu and drawer keyboard/focus; dark theme; RTL mirroring; reduced motion |
| Accessibility | `e2e/accessibility.spec.ts` | Zero axe violations on `/`, `/career`, `/career/opportunities`, `/employer/pipeline`, `/admin/security` in light and dark, shell 404, open drawer and component gallery |
| Browser | `e2e/responsive.spec.ts` | Reflow 320–1920 px for `/`, `/career`, `/employer`, `/admin` |

### Package 2A additions

| Layer | Location | Covers |
|---|---|---|
| Backend integration (PostgreSQL) | `backend/apps/*/tests/` (136 tests after the review checkpoints, Django test runner) | Candidate journey; expired, reused, tampered and cross-purpose tokens; CSRF on anonymous and authenticated writes; rate limits; identical recovery and registration responses; session revocation and cookie flags; sign-out racing MFA rotation; MFA enrollment, verification, replay, recovery codes and per-session scope; two-organization isolation (list, read, modify, id substitution in path, body, query and session); suspension and removal on the next request; candidate privacy; platform-admin role plus MFA; append-only audit (model and trigger) with no secrets; provisioning commands; environment validation |
| Unit | `src/lib/auth/access.test.ts`, `src/design-system/previews/shell-previews.test.tsx` | Route-boundary decisions per caller state, safe `next` paths, post-sign-in destinations; preview harness re-basing, fixture account and marker |
| Browser (no backend) | `e2e/protected-routes.spec.ts` | Anonymous redirects with the full path, fail-closed rendering for an unconfirmable session, auth pages render with `noindex` and zero axe violations |
| Browser (studio previews) | `e2e/shells.spec.ts`, `accessibility.spec.ts`, `responsive.spec.ts` | Unchanged shell checks, now against `/design-system/previews/<area>` (development builds only) |
| Full stack | `e2e-fullstack/` with `playwright.fullstack.config.ts` | Staging build + Django + PostgreSQL: candidate register/verify (setting the password)/sign-in/recover/sign-out, single-use links, sign-out failure and retry, employer and admin MFA gating, suspension denied on the next request, studio and previews absent (404), protected routes redirect, `/register` follows the backend switch at request time |

#### Review checkpoint additions (PR #8 independent review)

| Layer | Location | Covers |
|---|---|---|
| Backend integration | `apps/identity/tests/test_activation.py` | No password at registration; verification sets the first password and replaces any earlier one; policy checked only after a valid token; reset links never activate; privileged accounts cannot activate by verification; registration switch closed and open |
| Backend integration | `apps/tenancy/tests/test_provisioning.py` (`ExistingUnverifiedAccountTests`) | Provisioning an existing unverified account (member, organization owner, platform admin) discards its password, invalidates the old verification link, revokes sessions and requires the invitation; MFA still required afterwards; `resend_invitation` |
| Backend integration | `apps/identity/tests/test_sessions.py` (`AbsoluteDeadlineTests`) | 14-day and 12-hour deadlines; MFA rotation, organization switching and other writes keep the deadline; a candidate session that becomes privileged gets the 12-hour limit from its original sign-in; missing sign-in time fails closed |
| Backend concurrency (PostgreSQL, `TransactionTestCase`) | `apps/identity/tests/test_mfa_concurrency.py` | Four simultaneous submissions of one recovery code, one TOTP code, or one enrollment confirmation: exactly one succeeds; one confirmed device; database uniqueness of confirmed devices. The append-only audit trigger is suspended only during this class's table cleanup |
| Backend integration | `apps/identity/tests/test_sessions.py` (`FreshSignInTests`) | Employer and platform admin start from an MFA-verified session, sign in again, and are denied (`403 mfa_required`) until fresh MFA succeeds; old session and registry entry deleted; no MFA or organization state in the new session |
| Backend concurrency (PostgreSQL) | `apps/identity/tests/test_mfa_concurrency.py` (`RotationAfterRevocationTests`) | Revocation between authentication and rotation: the MFA request gets `401`, nothing is recreated, the code is not consumed. Revocation during rotation waits for the account lock, then also ends the rotated session |
| Backend unit | `apps/core/tests/test_env.py` (`RegistrationSwitchTests`) | Registration closed by default when deployed, open in development and test, explicit values, invalid values rejected |
| Unit | `src/components/layout/account-menu.test.tsx`, `src/lib/auth/registration.test.ts` | Sign-out success and failure with retry; the `/register` gate fails closed |
| Browser (no backend) | `e2e/protected-routes.spec.ts` | `/register` returns 404 when the backend cannot confirm registration is open |

CI jobs added in `.github/workflows/ci.yml`:

- **Backend:** pinned Python image and PostgreSQL service. Runs ruff, a startup-validation negative check, `check --deploy --fail-level WARNING` with staging-like synthetic settings, `makemigrations --check`, `migrate` and the integration tests.
- **Full stack:** starts the backend in the pinned Python image with file email, installs Chromium for the pinned Playwright version, runs the staging build route check, then `pnpm test:e2e:fullstack`.

Running the full-stack suite locally (backend already running on `127.0.0.1:8000` with `DJANGO_ENV=development`, `FRONTEND_BASE_URL=http://127.0.0.1:3200` and `EMAIL_FILE_PATH=<repo>/backend/.e2e-mail`; since Package 2B, Redis must be running and a Celery worker must be started with the same variables, for example `celery -A config worker --beat --pool solo`, or no email is delivered; the test process needs the same database variables for the operator commands):

```sh
cd frontend
E2E_MAIL_DIR=../backend/.e2e-mail pnpm test:e2e:fullstack
```

### Package 2B additions

| Layer | Location | What it covers |
|---|---|---|
| Backend integration | `apps/notifications/tests/test_outbox.py` | Email queued in the request with no SMTP call; identical public responses; SMTP outage, bounded retry with backoff, permanent rejection; expired and superseded links never sent; failure after dispatch and lease expiry; stale workers cannot overwrite outcomes; broker outage at enqueue; no secrets in logs or rows; operator commands |
| Backend concurrency (PostgreSQL) | `apps/notifications/tests/test_outbox_workers.py` | Four concurrent workers send each of 24 messages exactly once (three rounds); a real Celery worker over Redis delivers a registration email |
| Backend integration | `apps/files/tests/test_storage.py` | Upload validation before any S3 write; writer and reader authorization (404 for foreign and unknown files, 409 until clean); quarantine to clean, infected, scanner unavailable or erroring, bounded retries, rescan, digest mismatch, crash recovery; presigned URLs for `clean/` only, fetched from the moto S3 server |
| Backend concurrency and real clamd | `apps/files/tests/test_scanning_workers.py` | Four concurrent scan workers scan each of 12 files once; EICAR detected, clean files pass, and the complete workflow runs against real `clamd` |
| Backend integration | `apps/ai/tests/test_gateway.py` | Configuration and database switches, task switches, budgets, inputs and malformed outputs all stop or fail without returning output, with zero provider calls where the call is refused; settlement; audited operator commands |
| Backend concurrency (PostgreSQL) | `apps/ai/tests/test_budget_concurrency.py` | 24 concurrent requests against a budget for 5: exactly 5 reach the provider and the budget is never exceeded |
| Backend integration | `apps/ai/tests/test_kimi.py` | Kimi adapter against a local fake server: request shape, usage, retry rules, malformed and oversized responses, deadline; the key never appears in the ledger, logs, exceptions or results |

CI changes: the backend job adds pinned Redis and ClamAV service containers and sets `REQUIRE_TEST_SERVICES=1`, so the Redis and clamd tests fail instead of skipping when a service is missing. S3 is moto's server, started inside the tests. The full-stack job adds a Redis service and a Celery worker container, so the browser tests read emails delivered asynchronously.

Review findings on PR #9 (IMP-071–IMP-073):

| Layer | Location | What it covers |
|---|---|---|
| Backend integration | `apps/files/tests/test_storage.py` (`PromotionBindingTests`) | The quarantined object replaced between scan and promotion stays quarantined with no download URL; the copy carries `CopySourceIfMatch` with the scanned ETag; a refused condition (412) keeps it quarantined; a store that ignores the condition still cannot promote different bytes |
| Backend integration | `apps/notifications/tests/test_outbox.py` (`BrokerOutageTests`) | Password recovery during a Redis outage: identical responses for known and unknown addresses, no broker call and no on-commit callback from either request, delivery once the dispatcher runs |
| Backend integration (Redis) | `apps/notifications/tests/test_outbox_workers.py` (`RealWorkerTests`) | The same recovery case and registration delivered by a real Celery beat and worker over Redis |
| Backend integration | `apps/ai/tests/test_kimi.py` | One attempt per call for timeouts, `429` and `5xx`; with a budget for exactly one call, the unfunded retry never reaches the provider |

The test client models the separate dispatcher: `ApiClient` runs one dispatcher pass after each request has returned its response (`apps.core.testing.run_email_dispatcher`). Request-path tests turn it off with `ApiClient(dispatch=False)` or `dispatcher_stopped()`.

### Package 3 additions

Acceptance IDs refer to `package-3/ACCEPTANCE_TESTS.md`. Synthetic accounts and CVs only.

| Layer | Location | What it covers |
|---|---|---|
| Backend unit | `apps/candidates/tests/test_strength.py` | Deterministic profile-strength rules, versions and blocking items |
| Backend integration | `apps/candidates/tests/test_profile_api.py` | O1–O9, X1: profile and section CRUD with validation and limits, optimistic revisions (`409 stale_revision`), resumable onboarding state, completion rules, ownership (404 for other candidates), employer and admin `403 not_candidate`, anonymous `401` |
| Backend integration | `apps/documents/tests/test_pipeline.py` | U1–U11, U18: upload validation, duplicates, limits; only clean files reach extraction (infected and scan-failed files are `blocked`, the parser and provider are never called); parser limits, encrypted and empty files; AI refusals and invalid output; bounded candidate retries; failed extraction leaves manual entry usable; ownership; no profile value or CV text in logs, audit or ledger; review finding 3: synthetic worker secrets are absent from the parser's environment, which holds only the allowlist and runs in an empty directory |
| Backend integration | `apps/documents/tests/test_review.py` | U12, U13, U16: confirmation validated like manual entry, edits applied with CV provenance, conflicts need explicit `replace`, existing entries never modified, one decision per draft; review finding 1: a confirmation against a stale profile revision is refused with the newer profile and a refreshed draft, nothing applied, then succeeds with the new revision |
| Backend concurrency (PostgreSQL) | `apps/documents/tests/test_concurrency.py` | U14, U15, T5: concurrent confirmations apply once; concurrent, late and taken-over workers create one attempt and one draft; a retry after confirmation is refused; concurrent generation creates one version; review finding 2: concurrent copies of one CV give one document and one job, concurrent distinct CVs stay within the limit |
| Backend integration | `apps/documents/tests/test_storage_cleanup.py` | Review finding 2: database failures after the S3 write (upload, file row, generation) leave no object; a failed immediate delete is removed by the orphan sweep after the grace period; the sweep keeps referenced, recent and unrecognised objects; command dry run and counts-only output; beat schedule |
| Backend real services | `apps/documents/tests/test_real_services.py` | U17: real ClamAV, Celery worker and beat: a clean CV reaches a draft; an infected DOCX (EICAR archive member) is blocked |
| Backend integration | `apps/documents/tests/test_versions.py` | T1–T4, T6–T9: Digital Twin edits, PDF and DOCX generated from confirmed facts only (no phone or email), preview equals the stored snapshot, prior versions and the original upload byte-identical in S3, unsupported characters, immutability, employer, admin and other-candidate denial; review finding 1: generation from a stale preview is refused with the newer preview, nothing stored |
| Frontend unit | `src/modules/candidate/*.test.ts(x)` | Step model and strength copy, wizard save and resume, switching from a blocked upload to manual entry, upload states and retry, draft review body (only accepted items, explicit replace, reviewed revision), choices kept across a `stale_revision` refresh, versions panel and preview (newer preview shown on `stale_revision`) |
| Full stack | `e2e-fullstack/onboarding.spec.ts` | F1–F4 with axe checks: manual onboarding resumed on a second browser context, completed, PDF generated and downloaded; CV-assisted onboarding through scan, extraction, review (one edit, one rejection), Digital Twin edit and two versions; rejected non-CV files with manual fallback; Career Home strength before onboarding |

CI changes: the full-stack job adds a pinned ClamAV service, a local S3 (moto, pinned in `requirements-dev.txt`, run in the pinned Python image with CI-only fake credentials) and sets `AI_PROVIDER=test` and `AI_GATEWAY_ENABLED=true` for the backend and worker. Before the tests it creates the private bucket, switches the AI gateway on and sets a platform budget. No live S3 or AI service is called.

Local full stack: start PostgreSQL, Redis, ClamAV and `moto_server -p 9000`, create the bucket, export the same variables as the CI `backend.env`, then run the backend, `celery -A config worker --beat`, and `E2E_MANAGE=<wrapper> E2E_MAIL_DIR=../backend/.e2e-mail pnpm test:e2e:fullstack`.

### Staging stack additions

| Layer | Location | What it covers |
|---|---|---|
| CI job *Staging stack (build, artifact check, smoke test)* | `.github/workflows/ci.yml` (`staging-stack`, required by *CI result*) | Generates throwaway secrets from the templates, validates `infrastructure/staging/compose.yaml`, builds both images with `docker compose build` (frontend with `NEXT_PUBLIC_APP_ENV=staging`), runs `verify-artifact.sh` on the exact frontend image, starts the dependencies, runs `check --deploy` and migrations, starts the stack, runs `smoke-test.sh`, prints logs and removes the stack and its volumes |
| Artifact check | `infrastructure/staging/verify-artifact.sh` | The image's baked environment is `staging`; `verify:studio-excluded` passes on the image's own `.next` (no network, read-only); no studio or preview source file in the image |
| Smoke test | `infrastructure/staging/smoke-test.sh` | Health of every service, loopback-only publishing, no host access to Django, no outbound route; landing page (`200`, `data-app-environment="staging"`, `noindex`); API health through the frontend; anonymous `/api/v1/me` `401`; protected routes redirect anonymous and forged-session requests; development-only routes and unknown URLs `404`; registration closed; AI disabled; a synthetic invitation reaches the SMTP sink |

Runbook and limitations: `docs/infrastructure/STAGING.md`. Local evidence: `docs/audit-logs/staging-stack/`.

## Package 4: Career Intelligence

| Layer | Location | Covers |
|---|---|---|
| Backend unit and API | `apps/careers/tests/test_analysis.py` | A1–A14 and P1–P4 (docs/package-4/ACCEPTANCE_TESTS.md): level bands and title signals, insufficient information, strengths, missing information, paths and requirement statuses with evidence and basis, action plan, profile edits reflected on the next read, unique evidence refs, cross-candidate isolation, anonymous, employer and admin refusal |
| Backend agent | `apps/careers/tests/test_agent.py` | G1–G13: simulated answers citing supplied facts, insufficient evidence, minimized and escaped input, disabled gateway, platform and candidate budgets, malformed and unsupported output (invalid refs, URLs, uncited claims), throttle, read-only behaviour, isolation |
| Frontend unit | `src/modules/candidate/career-intelligence.test.tsx`, `career-agent.test.tsx` | Overview and Grow states, fixture labels, requirement grouping, action plan links, agent availability, each failure reason, throttling, simulated label and stale marker |
| Full stack | `e2e-fullstack/career.spec.ts` | Career Home, Grow and Career Agent against the real backend and the AI test provider, with axe checks |
| Backend review fixes | `apps/careers/tests/test_review_fixes.py` | PR #12 findings: production fixture gate, evidence-based requirement statuses, consistent snapshot (real transactions: an edit while the provider answers, an edit blocked mid-snapshot) |

No CI change: the full-stack job already runs the test provider with the gateway on and a platform budget; candidates get the development default budget.

## Package 5A: Employer verification and jobs

| Layer | Location | Covers |
|---|---|---|
| Backend API | `apps/jobs/tests/test_jobs.py` | J1–J8 and R1–R5 (docs/package-5a/ACCEPTANCE_TESTS.md): unverified draft-only, verified publish, publishing fields, role grants, MFA on every route, cross-tenant `404`, revisions and transitions, close, expiry boundary with patched time, hidden states, public field allow-list, read permissions, pagination |
| Backend admin | `apps/administration/tests/test_verification.py` | V1–V4: verify and revoke with who and when, audit, revoke hides jobs, invalid transitions, admin-with-MFA only, database constraint |
| Frontend unit | `src/modules/employer/jobs.test.tsx`, `src/modules/admin/organizations.test.tsx`, `src/modules/candidate/opportunities.test.tsx` | Verification notice, role-based buttons, publish confirmation, field errors, not-found; admin verify confirmation; candidate list, empty and not-available states |
| Full stack | `e2e-fullstack/jobs.spec.ts` | Unverified draft refused at publish, admin verification, publish, candidate visibility without private fields, close, not-available direct link, with axe checks |

No CI change: the existing full-stack job picks up the new spec.

## Package 5B: Candidate job discovery and applications

| Layer | Location | Covers |
|---|---|---|
| Backend comparison | `apps/applications/tests/test_comparison.py` | C1–C3 (docs/package-5b/ACCEPTANCE_TESTS.md): each aspect's status, facts and text; missing information; no score, rank or AI call (gateway patched to fail if called); requirements always `not_stated` |
| Backend applications | `apps/applications/tests/test_applications.py` | A1–A6: preview equals the stored snapshot, private profile fields never shared; audit without profile values; closed, draft, expired, revoked and suspended jobs refused with nothing stored; expiry boundary with the submission clock pinned; duplicate `409`; profile edit leaves the snapshot unchanged; the database trigger rejects snapshot changes and un-withdrawing; stale revision and confirmation. W1–W2 withdrawal (once, no re-apply, after the job closed). I1–I2 isolation and non-candidates refused |
| Backend concurrency | `ConcurrencyTests` in the same file (`TruncatingTestCase`, real transactions on separate connections) | A4: four simultaneous submissions create one row and one audit event. A7: a close and a revocation started while a submission holds its locks wait for it, and the application stands; a submission after a committed close is refused. Removing the share lock makes both A7 waiting tests fail (checked locally) |
| Frontend unit | `src/modules/candidate/opportunities.test.tsx`, `apply.test.tsx`, `applications.test.tsx` | Comparison badges, facts and missing information with no score text; review shows every shared section and what is not shared; confirmation required; reviewed revision submitted; stale revision reloads the review; duplicate goes to the existing application; job gone; full name required; list, detail, withdraw confirmation, not-found |
| Full stack | `e2e-fullstack/applications.spec.ts` | Verified employer job (5A API); candidate sees the comparison, reviews, applies, edits the profile (snapshot unchanged), cannot apply twice, employer refused on candidate routes, withdraws; axe on the opportunities list and detail, the review, the application and the list |

Review fixes (`docs/package-5b/REVIEW_FIXES.md`): `test_job_changed_after_review_is_refused`, `test_job_revision_required`, `test_expiry_is_evaluated_after_waiting_for_the_profile_lock`, `test_submitted_at_is_the_instant_checked_after_the_locks`, `test_remote_shows_listed_location_and_unspecified_eligibility`; a Vitest case for the refreshed review and one for the remote text; `applications.spec.ts` edits the job while the review is open.

No CI change: the existing backend and full-stack jobs pick up the new app and spec. `jobs.spec.ts` now matches the organization name exactly, because the job detail also names it in the apply hint.
