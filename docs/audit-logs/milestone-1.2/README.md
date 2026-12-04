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
| Unit and component tests | `unit-tests.log` | ✅ 5 files, 31 tests passed |
| Production build (`NEXT_PUBLIC_APP_ENV=development`) | `build.log` | ✅ exit 0, `/` and `/_not-found` static |
| Build without `NEXT_PUBLIC_APP_ENV` | `build-missing-env.log` | ✅ fails as required (exit 1) |
| Build with invalid value | `build-invalid-env.log` | ✅ fails as required (exit 1) |
| `next dev` without the variable | `dev-without-env.log` | ✅ HTTP 200, environment `development` |
| Dependency audit | `audit.log` | ✅ No known vulnerabilities |
| Browser tests, Chromium projects (visual excluded) | `e2e-local-chromium.log` | ✅ 32 passed |
| Tests can fail (mutation check) | `mutation-check.log` | ✅ 6 failures on overflow + low contrast; page restored |
| Dependency registry metadata | `dependency-metadata.log` | All pinned versions current stable, none deprecated |
| GitHub plan / permissions | `github-repository.log` | Branch protection and rulesets: HTTP 403 (GitHub Free, private) |
| design-reference unchanged | `design-reference.log` | ✅ hash `5c2666b1…` identical to Milestone 1.1; no diff vs `main` |

## GitHub Actions (PR #4, run 47287657991): `ci-run-pr4.log`

| Job | Result |
|---|---|
| Repository guards | ✅ success |
| Quality (install, format, lint, types, 31 unit tests, build) | ✅ success |
| Dependency audit | ✅ success, no known vulnerabilities |
| Browser tests (chromium) | 32 passed, 4 failed: missing screenshot baselines only |
| Browser tests (firefox) | 32 passed, 4 failed: missing screenshot baselines only |
| Browser tests (webkit) | 48 passed, 6 failed: missing screenshot baselines only |
| CI result | ❌ failure (because of the 14 missing baselines) |

All 112 functional, responsive, not-found and accessibility runs passed on Chromium, Firefox and WebKit. The 14 failures are `A snapshot doesn't exist`. That is the intended fail-closed behaviour (`updateSnapshots: "none"`) until reviewed baselines are committed. The baselines could not be retrieved in the implementation environment: artifact downloads are redirected to a blob-storage host that the session proxy blocks. The next step needs the owner (see `docs/TESTING_AND_CI.md` §Screenshot baselines).
