# Backend (Package 2A)

Django 5.2 LTS + Django REST Framework modular monolith on PostgreSQL 16. Design record: [`docs/package-2a/`](../docs/package-2a/README.md) (API contracts, permissions, sessions, MFA, audit).

| App | Owns |
|---|---|
| `apps.core` | Environment validation, request IDs, error envelope, throttles, log redaction, health |
| `apps.audit` | Append-only `AuditEvent` (model guard + PostgreSQL trigger) |
| `apps.identity` | Users, tokens, session registry, authentication and MFA endpoints, `/me` |
| `apps.tenancy` | Organizations, memberships, active-organization context, member endpoints, provisioning |
| `apps.administration` | Platform administration API, manual employer verification (Package 5A) restricted to the `verify_employers` grant (Package 6A) |
| `apps.jobs` | Employer jobs: lifecycle, publication rules and candidate visibility (Package 5A, `docs/package-5a/`); per-condition comparison with the candidate's profile (Package 5B) |
| `apps.applications` | Candidate applications: review preview, immutable snapshots, one per job, withdrawal (Package 5B, `docs/package-5b/`) |

## Local development

Requires Python 3.13 and a local PostgreSQL 16 role with `CREATEDB` (the test runner creates `test_<db>`). Values below are local examples only.

```sh
cd backend
python3.13 -m venv .venv && . .venv/bin/activate
pip install -r requirements-dev.txt

export DJANGO_ENV=development POSTGRES_DB=cp_dev POSTGRES_USER=cp_dev \
       POSTGRES_PASSWORD=<local password> POSTGRES_HOST=127.0.0.1
python manage.py migrate            # also creates the rate-limit cache table
python manage.py runserver 127.0.0.1:8000
```

The frontend forwards `/api/v1` to `BACKEND_INTERNAL_URL` (default `http://127.0.0.1:8000` in `next dev`). Emails print to the console, or go to files when `EMAIL_FILE_PATH` is set.

## Checks

```sh
ruff check . && ruff format --check .
DJANGO_ENV=development python manage.py makemigrations --check --dry-run
DJANGO_ENV=test POSTGRES_PASSWORD=<local password> python manage.py test
```

## Provisioning (operators)

Employer and administrator accounts are never created by public registration:

```sh
python manage.py provision_organization --name "Acme" --slug acme --owner-email owner@example.test --owner-name "Owner"
python manage.py provision_member --organization acme --email recruiter@example.test --name "Recruiter" --role recruiter
python manage.py provision_platform_admin --email admin@example.test --name "Admin"
python manage.py grant_platform_permission --email admin@example.test --permission verify_employers
python manage.py revoke_platform_permission --email admin@example.test --permission verify_employers
python manage.py resend_invitation --email recruiter@example.test
python manage.py reset_mfa --email someone@example.test
```

A platform admin can verify or revoke employers only with the `verify_employers` grant, which `provision_platform_admin` does not give (Package 6A, [`docs/package-6a/PROVISIONING.md`](../docs/package-6a/PROVISIONING.md)). Each provisioning command sends a 72-hour invitation link unless the account is already verified with its own password. An existing unverified account loses any earlier password and links and can only activate through the invitation. Every command is audited with its own request ID.

## Environments

`DJANGO_ENV` is required: `development`, `test`, `staging` or `production`. Staging and production refuse to start without a strong `DJANGO_SECRET_KEY`, `DJANGO_ALLOWED_HOSTS`, https `DJANGO_CSRF_TRUSTED_ORIGINS` and `FRONTEND_BASE_URL`, PostgreSQL settings and `EMAIL_HOST`/`DEFAULT_FROM_EMAIL`. No `.env` files are committed; secrets come from the deployment environment.

`PUBLIC_REGISTRATION_ENABLED` (`true` or `false`) gates candidate registration (API and page). It defaults to closed in staging and production and open in development and test (D-062).
