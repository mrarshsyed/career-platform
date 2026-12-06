# Private staging stack (repository preparation)

Status: **prepared in the repository; not deployed.** The owner asked for repository preparation for a private staging stack on `hotowo-server-01`. This document is the runbook. Deployment on OVH, Nginx, Cloudflare, live SES, S3 and Kimi, real candidate files and Package 4 are outside this task. Each needs its own approval (D-008, D-025, D-026, D-058).

Files:

| File | Purpose |
|---|---|
| `infrastructure/staging/compose.yaml` | The stack: project name `hotowo-staging` |
| `backend/Dockerfile` | One image for the API (gunicorn), the Celery worker and Celery beat |
| `frontend/Dockerfile` | The Next.js build and runtime; refuses any build environment other than `staging` or `production` |
| `infrastructure/staging/backend.env.example`, `postgres.env.example` | Secret templates with placeholder values only |
| `infrastructure/staging/smtp-sink/smtp_sink.py` | Local SMTP test sink (standard library) |
| `infrastructure/staging/verify-artifact.sh` | Route check on the exact frontend image |
| `infrastructure/staging/smoke-test.sh` | Smoke test of the running stack |
| `infrastructure/staging/preflight.sh`, `preflight_env.py` | Fail-closed secret check on the environment Compose resolves; run by `compose.sh` before every Compose command |
| `infrastructure/staging/compose.sh` | The documented way to run Compose for this stack: preflight, then `docker compose -f compose.yaml` |
| `infrastructure/staging/backup-db.sh`, `restore-db.sh` | Pre-migration dump, and restore into an empty database (see *Rollback*) |
| `infrastructure/staging/rollback-drill.sh` | Rollback drill across a real schema change, on disposable data only |
| `infrastructure/staging/tests/preflight-test.sh` | Tests for the preflight (CI) |

## Architecture

```
 tester ── SSH tunnel ──► 127.0.0.1:3100 (loopback only)
                              │
                     ┌────────┴─────────┐  network "edge" (frontend only)
                     │ frontend (Next)  │
                     └────────┬─────────┘
   network "private" (internal: no route out, no published ports)
        │ /api/v1 rewrite and server-side session checks → http://backend:8000
   ┌────┴────┐   ┌────────┐ ┌──────┐  ┌───────┐  ┌────────┐ ┌─────────┐ ┌──────────┐
   │ backend │   │ worker │ │ beat │  │postgres│ │ redis  │ │ clamav  │ │smtp-sink │
   │gunicorn │   │ celery │ │celery│  └───────┘  └────────┘ └─────────┘ └──────────┘
   └─────────┘   └────────┘ └──────┘
```

| Service | Image | Notes |
|---|---|---|
| `postgres` | `postgres:16.11@sha256:468e1f12…0702` (CI pin) | Volume `pgdata`; credentials from `postgres.env` |
| `redis` | `redis:7.4@sha256:6b645a37…b738` (CI pin) | Broker only (job state is in PostgreSQL); volume `redisdata` |
| `clamav` | `clamav/clamav:1.4@sha256:55e069d5…e9a8` (CI pin) | Bundled signatures, no freshclam, because the network is internal (see limitations) |
| `smtp-sink` | `python:3.13.13-slim-bookworm@sha256:355bfa66…f03f` (CI pin) | Stores each message as `.eml` in volume `maildata`; never relays |
| `backend`, `worker`, `beat` | `hotowo-staging/backend:<release>`, built on the CI Python pin | Non-root (UID 10001), read-only root filesystem, `/tmp` tmpfs, all capabilities dropped |
| `frontend` | `hotowo-staging/frontend:<release>`, built on `node:22.23.5-bookworm-slim@sha256:be979e55…d6eb` | Non-root (`node`), read-only root filesystem, published on `127.0.0.1:${HOTOWO_FRONTEND_PORT:-3100}` only |

Every service has `no-new-privileges`, `restart: unless-stopped` and rotated JSON logs (10 MB × 5).

**Why the frontend forwards `/api/v1`:** there is no reverse proxy in this stack, so the frontend image is built with `BACKEND_INTERNAL_URL=http://backend:8000`. That compiles the existing `/api/v1/*` rewrite (`next.config.ts`) and lets the browser use same-origin API calls. Server-side session checks use the same URL at runtime. When Nginx is added, `/api/v1` should be routed by Nginx and the rewrite left out of the build.

### Decisions recorded for this task

- **gunicorn 27.0.1** (new runtime dependency, pinned in `backend/requirements.txt`). The owner approved it at this task's checkpoint, as the recommended option. Configuration: 3 sync workers, 60 s timeout. The access log records method, path without the query string, status, size and duration. It never records query strings, headers or bodies.
- **Node base image `node:22.23.5-bookworm-slim`**, pinned by digest, approved at the same checkpoint. Its Node version matches `frontend/.nvmrc`. pnpm 10.28.0 comes from `packageManager` through corepack.
- **SMTP sink in the standard library**, approved at the same checkpoint: no new image or package.
- **Optional `build_ca` build secret** in both Dockerfiles. It supplies an extra CA bundle for builds behind a TLS-inspecting proxy, and it is not stored in any layer. The OVH server does not need it. It was used only for the local verification in the development sandbox.
- **`TRUSTED_PROXY_COUNT=0`**, deliberately. Verified locally: the Next.js rewrite proxy does not add `X-Forwarded-For`. It passes client-supplied `X-Forwarded-For` and `X-Forwarded-Proto` through unchanged. Trusting one hop would let a client choose the IP its rate limits apply to. With 0, all testers share the per-IP limits (IMP-083).

## Secrets

Secrets never enter Git or an image. On the server, keep them in a directory outside the checkout:

```sh
sudo install -d -m 700 -o deploy -g deploy /srv/hotowo-staging/secrets
cp infrastructure/staging/backend.env.example  /srv/hotowo-staging/secrets/backend.env
cp infrastructure/staging/postgres.env.example /srv/hotowo-staging/secrets/postgres.env
chmod 600 /srv/hotowo-staging/secrets/*.env
python3 -c 'import secrets; print(secrets.token_urlsafe(64))'   # DJANGO_SECRET_KEY
python3 -c 'import secrets; print(secrets.token_urlsafe(32))'   # POSTGRES_PASSWORD (both files)
```

Replace every `CHANGE_ME` and keep the other values. In particular:
- `DJANGO_ENV=staging`;
- `PUBLIC_REGISTRATION_ENABLED=false` (D-062);
- `PUBLIC_EMPLOYER_REGISTRATION_ENABLED=false` (employer self-signup, LP-6);
- `AI_PROVIDER=disabled` and `AI_GATEWAY_ENABLED=false`;
- `EMAIL_HOST=smtp-sink`;
- `S3_BUCKET` empty.

Compose refuses to start without `HOTOWO_STAGING_SECRETS` and `HOTOWO_RELEASE`.

**Preflight (fails closed).** Run every Compose command through `infrastructure/staging/compose.sh`. It runs `preflight.sh` first and starts nothing if the preflight fails. `compose.sh` refuses `-f`/`--file`, `--env-file` and `--project-directory`, because those would make Compose resolve a different project from the one the preflight checked.

The credential checks run on the **environment Docker Compose itself resolves**. The preflight runs `docker compose config` on the same `compose.yaml` with your shell environment, and checks the values the `backend`, `worker`, `beat` and `postgres` containers will receive. Any env-file syntax Compose accepts is therefore read exactly as Compose reads it: quotes, `export`, inline comments, multi-line values, a repeated key (the last one wins) and `$VAR` substitution. Compose substitutes `$NAME` inside env files, so write a literal `$` in a secret as `$$`. A reference to an unset variable is refused.

The preflight refuses:
- a secrets directory or env file that is inside the checkout, is the checkout, contains it, or is inside any other Git working tree. Paths are resolved first, so a symlink that leads there is refused too;
- a relative or missing path, a missing or non-regular env file, or an env file readable by group or others;
- any value containing `CHANGE_ME`, as Compose resolves it (comments are ignored);
- an env file Compose cannot parse. Only the file name and line number are reported, because Compose's own message can quote the line;
- a `DJANGO_SECRET_KEY` that is empty, shorter than 50 characters, the template placeholder, or the development key from `backend/config/env.py`;
- a `POSTGRES_PASSWORD` that is empty, shorter than 16 characters, a template value, or one of the public CI and development passwords committed in this repository. It also refuses passwords that differ between `backend.env` and `postgres.env`, and the same for `POSTGRES_DB` and `POSTGRES_USER`.

It names the variable and the reason and never prints a value. Compose's output is kept in a private temporary directory and never shown, because its error messages and unset-variable warnings can quote parts of a secret. Run `infrastructure/staging/preflight.sh` on its own to check the secrets without starting anything. It needs the Docker Compose CLI and `python3`, but not a running Docker daemon.

Django refuses to start without a unique secret key of at least 50 characters, or with `AI_PROVIDER=test` (startup validation, `backend/config/env.py`).

## Build and verify

```sh
cd /srv/hotowo-staging/career-platform          # a checkout of the reviewed commit
export HOTOWO_STAGING_SECRETS=/srv/hotowo-staging/secrets
export HOTOWO_RELEASE="$(git rev-parse --short=12 HEAD)"
C=infrastructure/staging/compose.sh             # preflight, then docker compose; never call docker compose directly
$C config --quiet
$C build                                         # frontend: NEXT_PUBLIC_APP_ENV=staging
infrastructure/staging/verify-artifact.sh       # prints and verifies the frontend image ID
```

`frontend/Dockerfile` fails the build unless `NEXT_PUBLIC_APP_ENV` is exactly `staging` or `production`, and the value is fixed in `compose.yaml` (release gate 1). The route check (`pnpm verify:studio-excluded`) runs on the build output during the build. `verify-artifact.sh` then re-checks the image that will actually run (release gate 2):
- the environment baked into the image is `staging`;
- the same route check passes against the image's own `.next`, with no network access and a read-only root;
- no `*.studio.tsx` or `*.preview.tsx` source file exists anywhere in the image.

It prints the image ID. Record it with the release, and start only that tag.

## Start and migrate

```sh
$C up -d --no-build --wait postgres redis smtp-sink
$C run --rm --no-deps backend python manage.py check --deploy --fail-level WARNING
$C run --rm --no-deps backend python manage.py migrate --noinput
$C up -d --no-build --wait --wait-timeout 420    # ClamAV needs about 1–2 minutes
$C ps
```

Migrations are an explicit step and never run automatically at container start. Before migrating an environment that holds data, stop the writers and take a database dump (see *Rollback across a migration*). New Django settings are applied with `$C up -d --no-build backend worker beat`.

## Health checks

| Service | Check |
|---|---|
| `postgres` | `pg_isready` |
| `redis` | `redis-cli ping` |
| `clamav` | `clamdcheck.sh` (2-minute start period) |
| `smtp-sink` | Connects and expects the `220` greeting |
| `backend` | `GET /api/v1/health` inside the container (liveness, no database) |
| `worker` | `celery inspect ping` to its own node |
| `beat` | Process state (shown by `$C ps`) |
| `frontend` | `GET /` inside the container |

From the server: `curl -fsS http://127.0.0.1:3100/api/v1/health`. From a workstation, tunnel first: `ssh -L 3100:127.0.0.1:3100 hotowo-server-01`, then open `http://127.0.0.1:3100`.

## Synthetic accounts and test email

Use only `example.test` addresses and synthetic names. Registration is closed, so create accounts with the audited management commands. The invitation goes through the outbox, the worker and the SMTP sink:

```sh
$C exec backend python manage.py provision_organization --name "Synthetic Org" \
  --slug synthetic-org --owner-email owner@example.test --owner-name "Synthetic Owner"
$C exec smtp-sink ls -l /mail                     # one .eml per message
$C exec smtp-sink cat /mail/<file>.eml            # contains the invitation link
```

The links in the email point at `https://staging.hotowo.com` (`FRONTEND_BASE_URL`). Signing in through a browser does not work over the plain-HTTP loopback port, by design. Session and CSRF cookies are `Secure`, and `DJANGO_CSRF_TRUSTED_ORIGINS` accepts only the HTTPS origin. Measured result: `POST /api/v1/auth/login` from `http://127.0.0.1:3100` returns `403 csrf_failed`. Interactive sign-in testing therefore needs TLS in front of the stack (the Nginx and Cloudflare task, IMP-084). These settings are not relaxed for convenience.

## Logs

```sh
$C logs -f --tail 100 backend worker beat        # Django and Celery (redacting log filter)
$C logs --tail 100 frontend clamav smtp-sink
```

Logs are JSON-file, rotated at 10 MB × 5 per container. The sink logs file names and sizes, never addresses or content. Do not copy logs, screenshots or `.eml` files into tickets without checking them first. They should hold only synthetic data, but tokens in invitation links are still credentials for the staging accounts.

## Rollback

Images are tagged by release (the commit), so the previous release stays available locally. **Without a migration** between the two releases:

```sh
export HOTOWO_RELEASE=<previous release tag>      # docker image ls hotowo-staging/frontend
$C up -d --no-build --wait                        # recreates only the app containers
infrastructure/staging/smoke-test.sh
```

### Rollback across a migration

Migrations in this codebase are forward-only in practice. The previous release cannot run on a newer schema, and `pg_restore --clean` over a migrated database is not a rollback: it neither removes tables or columns that the dump does not know about, nor stops at the first error. The only supported path is **dump before migrating, then restore that dump into an empty database.** Every write made after the dump is lost.

The application writers are `frontend`, `backend`, `worker` and `beat`. The dump and restore scripts refuse to run while any of them is running. Backups go in a directory outside the checkout, checked the same way as the secrets directory.

**Before migrating** to the new release:

```sh
sudo install -d -m 700 -o deploy -g deploy /srv/hotowo-staging/backups
export HOTOWO_STAGING_BACKUPS=/srv/hotowo-staging/backups
$C stop frontend backend worker beat              # nothing writes from here on
infrastructure/staging/backup-db.sh "pre-$NEW_RELEASE"
# prints the dump path, size and sha256. Record them with the release.
# Then build, migrate and start the new release as in "Start and migrate".
```

`backup-db.sh` writes a custom-format `pg_dump` with mode 600 and accepts it only if `pg_restore --list` can read it.

**To roll back:**

```sh
export HOTOWO_RELEASE=<release the dump was taken from>
$C stop frontend backend worker beat              # 1. stop every writer
infrastructure/staging/restore-db.sh /srv/hotowo-staging/backups/pre-<new release>.dump   # 2. restore
$C run --rm --no-deps backend python manage.py migrate --check   # 3. exits 0: no unapplied migrations
$C up -d --no-build --wait                        # 4. start the previous release
infrastructure/staging/smoke-test.sh              # 5. smoke test
```

`restore-db.sh` fails closed. It:
1. refuses while any writer runs, or while any other session is connected to the database;
2. drops the database and recreates it empty from `template0`, then checks that it holds no relations;
3. restores with `pg_restore --exit-on-error --single-transaction`.

Any restore error is fatal. The transaction rolls back, the script exits non-zero and the database stays empty, so the previous release cannot start on a half-restored schema. If it fails, do not start the application. Fix the cause and run it again.

**Drill.** `infrastructure/staging/rollback-drill.sh` rehearses this path end to end on **disposable data only**, because it drops and restores the database. CI runs it on every pull request after the smoke test. It:
1. seeds synthetic data at release A and checks that `backup-db.sh` refuses while writers run;
2. stops the writers, fingerprints every table and takes the dump;
3. builds a throwaway revision B: image A plus migration `tenancy/9999_rollback_drill` (depending on the latest tenancy migration in image A, read from the image), which adds the table `drill_newer_schema` and the column `tenancy_organization.drill_newer_column`;
4. migrates to B, starts and smoke-tests B, and writes data with B (a new organisation, a row in the new table, and renamed A organisations);
5. checks that `restore-db.sh` refuses while writers run or another session is connected;
6. checks that a plain `pg_restore` into the non-empty database fails and changes nothing;
7. restores with `restore-db.sh`;
8. checks that the table, the column and the migration record are absent, that B's writes are gone, and that every table equals the pre-migration fingerprint;
9. runs `migrate --check` with release A, starts A and passes `smoke-test.sh`.

Evidence: `docs/audit-logs/staging-stack/rollback-drill.log`.

Backups, retention and restore drills for an environment whose data matters remain Package 7 work (`docs/architecture/INFRASTRUCTURE.md`).

- **Full reset (synthetic data only):** `$C down --volumes` removes the database, broker and mail volumes.

## Smoke test

`infrastructure/staging/smoke-test.sh` runs against the started stack and exits non-zero on any failure. It checks:

1. **Stack:**
   - every service is healthy, and beat is running;
   - exactly one port is published, and it is on loopback;
   - Django is not reachable from the host;
   - the backend has no outbound route.
2. **Landing page:** `/` returns `200`, `data-app-environment="staging"` and `noindex`.
3. **API health:** `/api/v1/health` through the frontend returns `200 {"status":"ok"}`, and an anonymous `/api/v1/me` returns `401`.
4. **Protected routes:**
   - `/career`, `/career/profile`, `/employer` and `/admin` redirect anonymous callers to sign-in (`307`);
   - with a forged `cp_session` cookie, the server boundary asks Django and also redirects.
5. **Development-only routes:**
   - `/design-system`, `/design-system/components`, `/design-system/error-fallback` and `/design-system/previews/career` return `404`;
   - unknown URLs return `404` with `noindex`.
6. **Closed registration and disabled AI:**
   - `/api/v1/auth/registration` returns `{"open":false}`;
   - the AI provider is `disabled` and the gateway setting is off.
7. **Mail:** a synthetic invitation reaches the SMTP sink through the worker.

CI runs the preflight tests, the preflight, the same build, artifact check, migrations and smoke test, and the rollback drill on every pull request (job *Staging stack*), with secrets generated per run from the templates.

## Limitations (not done in this task)

- **Not deployed:** nothing has been started on `hotowo-server-01` from this repository.
- **No TLS or reverse proxy in the stack:** browser sign-in, and any flow that writes, needs HTTPS in front (Nginx and Cloudflare, IMP-084). Nginx must also set `X-Forwarded-For` and `X-Forwarded-Proto` itself, overwriting any client values, before `TRUSTED_PROXY_COUNT` is raised (IMP-083).
- **No S3:** storage fails closed, so CV upload returns `503 storage_unavailable`, and CV generation, which writes to S3, is also unavailable. Live S3 needs separate approval (IMP-068).
- **ClamAV signatures are the ones bundled in the pinned image,** with no updates (IMP-082). The CV parser sandbox (IMP-081) and signature updates must be in place before any real candidate file. Real candidate files are out of scope.
- **Redis has no password:** it is reachable only on the internal network.
- **Shared rate limits:** all testers share one client IP (IMP-083).
- **No scheduled backups, retention, monitoring or alerting:** those are Package 7. The pre-migration dump and the restore path above are manual and are rehearsed only on disposable data.
- **gunicorn is a new dependency,** approved for this stack. Its worker count is not tuned to the server.
