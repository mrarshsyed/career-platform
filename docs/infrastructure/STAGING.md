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
- `AI_PROVIDER=disabled` and `AI_GATEWAY_ENABLED=false`;
- `EMAIL_HOST=smtp-sink`;
- `S3_BUCKET` empty.

Compose refuses to start without `HOTOWO_STAGING_SECRETS` and `HOTOWO_RELEASE`. Django refuses to start without a unique secret key of at least 50 characters, or with `AI_PROVIDER=test` (startup validation, `backend/config/env.py`).

## Build and verify

```sh
cd /srv/hotowo-staging/career-platform          # a checkout of the reviewed commit
export HOTOWO_STAGING_SECRETS=/srv/hotowo-staging/secrets
export HOTOWO_RELEASE="$(git rev-parse --short=12 HEAD)"
C="docker compose -f infrastructure/staging/compose.yaml"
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

Migrations are an explicit step and never run automatically at container start. Before migrating an environment that holds data, take a database dump (see *Rollback*). New Django settings are applied with `$C up -d --no-build backend worker beat`.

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

Images are tagged by release (the commit), so the previous release stays available locally:

```sh
export HOTOWO_RELEASE=<previous release tag>      # docker image ls hotowo-staging/frontend
$C up -d --no-build --wait                        # recreates only the app containers
infrastructure/staging/smoke-test.sh
```

- **Database:** migrations in this codebase are forward-only in practice. Before applying migrations, take a dump:
  ```sh
  $C exec postgres sh -c 'pg_dump -U "$POSTGRES_USER" -Fc "$POSTGRES_DB"' > /srv/hotowo-staging/backups/pre-<release>.dump
  ```
  To roll back across a migration, stop `backend`, `worker` and `beat`, restore the dump with `pg_restore --clean`, then start the previous release. Backups and restore drills for a real environment are Package 7 work (`docs/architecture/INFRASTRUCTURE.md`).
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

CI runs the same build, artifact check, migrations and smoke test on every pull request (job *Staging stack*), with secrets generated per run from the templates.

## Limitations (not done in this task)

- **Not deployed:** nothing has been started on `hotowo-server-01` from this repository.
- **No TLS or reverse proxy in the stack:** browser sign-in, and any flow that writes, needs HTTPS in front (Nginx and Cloudflare, IMP-084). Nginx must also set `X-Forwarded-For` and `X-Forwarded-Proto` itself, overwriting any client values, before `TRUSTED_PROXY_COUNT` is raised (IMP-083).
- **No S3:** storage fails closed, so CV upload returns `503 storage_unavailable`, and CV generation, which writes to S3, is also unavailable. Live S3 needs separate approval (IMP-068).
- **ClamAV signatures are the ones bundled in the pinned image,** with no updates (IMP-082). The CV parser sandbox (IMP-081) and signature updates must be in place before any real candidate file. Real candidate files are out of scope.
- **Redis has no password:** it is reachable only on the internal network.
- **Shared rate limits:** all testers share one client IP (IMP-083).
- **No backups, monitoring or alerting:** those are Package 7.
- **gunicorn is a new dependency,** approved for this stack. Its worker count is not tuned to the server.
