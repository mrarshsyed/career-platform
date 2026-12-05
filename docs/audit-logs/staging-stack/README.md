# Private staging stack: local evidence

Branch `milestone/staging-stack`, based on `main` at `4a25747` (Package 3 merged). The two review-fix logs were captured on top of `8e0a62e`. Every file here is real command output from the development sandbox, captured on 2026-12-05. It was **not** captured on `hotowo-server-01`: no deployment was made. The stack ran with secrets generated from the templates into a scratch directory outside the repository, and synthetic `example.test` data only.

| File | What it shows | Result |
|---|---|---|
| `lifecycle.log` | Clean start from empty volumes: Compose validation, both image builds, `verify-artifact.sh` on the exact frontend image, dependencies up, `check --deploy --fail-level WARNING`, migrations, full stack up, `docker compose ps` | Every service healthy; only `frontend` published, on `127.0.0.1:3100` |
| `smoke-test.sh` output in `smoke-test.log` | Landing page, API health, protected routes (anonymous and forged session), development-route exclusion, closed registration, AI disabled, one synthetic invitation through the worker to the SMTP sink, network isolation | **SMOKE TEST PASSED**, exit 0 |
| `rollback.log` | Switching `HOTOWO_RELEASE` from `rc1` to the earlier tag `local1` recreates only the app containers; smoke test; forward again | Passed. Both tags were built from the same source, so this covers rollback **without** a migration only |
| `preflight-tests.log` | Review fix 1: `tests/preflight-test.sh`. 2 valid configurations pass (external directory, external symlink). 24 invalid ones are refused, each checked for exit code, reason, and no secret value in the output. The invalid cases cover secrets directories in the checkout (direct, via symlink, the checkout itself, a parent, the committed staging folder, another Git working tree), env files symlinked into the checkout, template and development Django keys, template and public database passwords, short, empty and mismatched values, leftover `CHANGE_ME`, a missing file and a group-readable file. It also checks that `compose.sh` refuses before Docker is called | **26 passed, 0 failed** |
| `rollback-drill.log` | Review fix 2: `rollback-drill.sh` on disposable data, release A = `rc1`, revision B = `rc1` plus migration `tenancy/0002_rollback_drill`, which adds a table and a column. Steps: dump with the writers stopped; migrate, start, smoke-test and write with B; refusals (dump or restore while writers run, restore while another session is connected, plain `pg_restore` into the non-empty database); then `restore-db.sh` into an empty database | **ROLLBACK DRILL PASSED**. The newer table, column and migration record are absent. All 31 tables equal the pre-migration fingerprint. A passes `migrate --check` and the 35-check smoke test. The backups path is shown as a placeholder |
| `checks.log` | (1) builds with `NEXT_PUBLIC_APP_ENV` set to `development` or empty are refused; (2) the headers the Next.js proxy sends to Django; (3) sign-in over plain-HTTP loopback is refused by CSRF; (4) no secret, proxy or CA traces in image metadata, and non-root users | As described in `docs/infrastructure/STAGING.md` |

**Sandbox-only difference:** this sandbox reaches PyPI and npm through a TLS-inspecting proxy. The images were therefore built with `docker build` using:
- `--network host` and the proxy address as a predefined proxy build argument;
- the proxy CA passed as the optional `build_ca` build secret.

The Dockerfiles, build arguments (`NEXT_PUBLIC_APP_ENV=staging`, `NEXT_PUBLIC_SITE_URL`, `BACKEND_INTERNAL_URL`) and Compose file are the committed ones. The CI job *Staging stack* builds with plain `docker compose build`, without these additions.

**Not covered here:** TLS, Nginx, Cloudflare, live SES, S3 and Kimi, real candidate files, scheduled backups, retention and monitoring (see the limitations in `docs/infrastructure/STAGING.md`).
