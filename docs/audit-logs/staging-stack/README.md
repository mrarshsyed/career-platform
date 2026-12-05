# Private staging stack: local evidence

Branch `milestone/staging-stack`, based on `main` at `4a25747` (Package 3 merged). Every file here is real command output from the development sandbox, captured on 2026-12-05. It was **not** captured on `hotowo-server-01`: no deployment was made. The stack ran with secrets generated from the templates into a scratch directory outside the repository, and synthetic `example.test` data only.

| File | What it shows | Result |
|---|---|---|
| `lifecycle.log` | Clean start from empty volumes: Compose validation, both image builds, `verify-artifact.sh` on the exact frontend image, dependencies up, `check --deploy --fail-level WARNING`, migrations, full stack up, `docker compose ps` | Every service healthy; only `frontend` published, on `127.0.0.1:3100` |
| `smoke-test.sh` output in `smoke-test.log` | Landing page, API health, protected routes (anonymous and forged session), development-route exclusion, closed registration, AI disabled, one synthetic invitation through the worker to the SMTP sink, network isolation | **SMOKE TEST PASSED**, exit 0 |
| `rollback.log` | Switching `HOTOWO_RELEASE` from `rc1` to the earlier tag `local1` recreates only the app containers; smoke test; forward again | Passed. Both tags were built from the same source, so this exercises the procedure only |
| `checks.log` | (1) builds with `NEXT_PUBLIC_APP_ENV` set to `development` or empty are refused; (2) the headers the Next.js proxy sends to Django; (3) sign-in over plain-HTTP loopback is refused by CSRF; (4) no secret, proxy or CA traces in image metadata, and non-root users | As described in `docs/infrastructure/STAGING.md` |

**Sandbox-only difference:** this sandbox reaches PyPI and npm through a TLS-inspecting proxy. The images were therefore built with `docker build` using:
- `--network host` and the proxy address as a predefined proxy build argument;
- the proxy CA passed as the optional `build_ca` build secret.

The Dockerfiles, build arguments (`NEXT_PUBLIC_APP_ENV=staging`, `NEXT_PUBLIC_SITE_URL`, `BACKEND_INTERNAL_URL`) and Compose file are the committed ones. The CI job *Staging stack* builds with plain `docker compose build`, without these additions.

**Not covered here:** TLS, Nginx, Cloudflare, live SES, S3 and Kimi, real candidate files, backups and monitoring (see the limitations in `docs/infrastructure/STAGING.md`).
