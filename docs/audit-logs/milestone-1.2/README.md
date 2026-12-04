# Milestone 1.2 verification evidence

Recorded 2026-12-04. Every file holds real command output; `exit=` lines are the actual exit codes.

## Local (implementation environment, Node 22.23.5, pnpm 10.28.0)

| Check | File | Result |
|---|---|---|
| Frozen-lockfile install, empty store | `install-frozen.log` | ✅ exit 0, 430 packages |
| Peer dependencies (fresh resolution) | `peer-dependencies.log` | ⚠️ 3 ESLint ≤ 9 peer warnings from Next's bundled plugins (IMP-014) |
| ESLint 10 plugins actually run | `eslint-canary.log` | ✅ 7 errors + 1 warning on deliberate violations |
| Format | `format-check.log` | ✅ exit 0 |
| Lint | `lint.log` | ✅ exit 0, 0 warnings |
| Type check | `typecheck.log` | ✅ exit 0 |
| Unit and component tests | `unit-tests.log` | ✅ 5 files, 31 tests passed (before the ESLint guard; CI now runs 6 files / 40 tests) |
| Production build (`NEXT_PUBLIC_APP_ENV=development`) | `build.log` | ✅ exit 0, `/` and `/_not-found` static |
| Build without `NEXT_PUBLIC_APP_ENV` | `build-missing-env.log` | ✅ fails as required (exit 1) |
| Build with invalid value | `build-invalid-env.log` | ✅ fails as required (exit 1) |
| `next dev` without the variable | `dev-without-env.log` | ✅ HTTP 200, environment `development` |
| Dependency audit | `audit.log` | ✅ No known vulnerabilities |
| Browser tests, Chromium projects (visual excluded) | `e2e-local-chromium.log` | ✅ 32 passed |
| Tests can fail (mutation check) | `mutation-check.log` | ✅ 6 failures on overflow + low contrast; page restored |
| ESLint 10 per-rule compatibility | `eslint-plugin-compat.log` | 182/188 bundled plugin rules work; 6 crash, none enabled (guarded by `eslint.config.test.ts`) |
| Dependency registry metadata | `dependency-metadata.log` | All pinned versions current stable, none deprecated |
| GitHub plan / permissions | `github-repository.log` | Branch protection and rulesets: HTTP 403 (GitHub Free, private) |
| design-reference unchanged | `design-reference.log` | ✅ hash `5c2666b1…` identical to Milestone 1.1; no diff vs `main` |

## GitHub Actions: final run (PR #4, commit `05afda7`, run 47289222982): `ci-run-pr4-final.log`

https://github.com/mrarshsyed/career-platform/actions/runs/47289222982

| Job | Result |
|---|---|
| Repository guards | ✅ success (design-reference unchanged, no env files) |
| Quality | ✅ success: frozen install, format, lint, types, **6 files / 40 unit and component tests passed**, production build |
| Dependency audit | ✅ success, no known vulnerabilities |
| Browser tests (chromium) | ✅ 36 passed (desktop + mobile) |
| Browser tests (firefox) | ✅ 36 passed (desktop + narrow) |
| Browser tests (webkit) | ✅ 54 passed (desktop + tablet + mobile) |
| **CI result** | ✅ **success** |

126/126 browser runs passed (18 tests × 7 projects, including 14 visual comparisons), with 0 failed, 0 flaky and 0 skipped. Unit and component tests: 40 = the original 31 + 9 ESLint configuration guard tests added in the review round.

## Visual baselines: `visual-baselines.log`

Rendered by the baseline workflow in the digest-pinned container (job 144891616023, 14 passed). The PNGs were printed base64-encoded with their sha256 to the job log because artifact downloads are blocked in the implementation environment. All 14 were decoded, sha256-verified, visually reviewed and committed. The temporary trigger and log step were removed in the next commit.

## Earlier run (history): `ci-run-pr4-initial-missing-baselines.log`

Run 47287657991: guards, quality and audit passed; browser jobs passed 112/126, and the 14 failures were `A snapshot doesn't exist`, before the baselines were committed. Runs 47288125492 (same cause) and 47288720720 (temporary commit, also before the baselines) failed the same way. Run 47289115558 was cancelled by a newer push.
