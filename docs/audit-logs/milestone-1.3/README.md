# Milestone 1.3 evidence

All output below is real command output from the implementation environment (Node 22.23.5, pnpm 10.28.0) or from GitHub Actions.

| File | What it shows | Result |
|---|---|---|
| `install.log` | `pnpm install --frozen-lockfile` | OK, lockfile unchanged (no new dependencies) |
| `format-check.log` | `pnpm format:check` | exit 0 |
| `lint.log` | `pnpm lint` (zero warnings allowed) | exit 0 |
| `typecheck.log` | `pnpm typecheck` (strict) | exit 0 |
| `unit-tests.log` | `pnpm test` | 11 files, 176 tests passed |
| `dependency-audit.log` | `pnpm audit --audit-level=high` | No known vulnerabilities |
| `studio-exclusion.log` | Production and staging builds + `verify:studio-excluded`; positive control on a development build | Production and staging: studio absent (exit 0). Development build: detected (exit 1, as expected) |
| `e2e-chromium-local.log` | Playwright, desktop-chromium + mobile-chromium, non-visual (local pre-installed Chromium 1243) | 79 passed, 1 skipped (keyboard test on a touch project, by design) |
| `ci-run-pr5.log` | GitHub Actions run 47296150789 on PR #5 (commit c88b517) | All jobs green: unit 176/176; browser 305 passed + 3 skipped across 7 projects (chromium 87+1, firefox 88, webkit 130+2) including visual |
| `visual-baselines.md` | Baseline provenance, intentional changes, review notes, SHA-256 | 14 re-rendered, 14 new |
| `fonts.sha256` | SHA-256 of committed font files | 4 files |
| `design-reference-unchanged.log` | `git diff` against `main` and the import checksums | Unchanged |

Firefox, WebKit and screenshot rendering ran only in GitHub Actions (IMP-019). The final CI run for the last commit is linked from the PR.
