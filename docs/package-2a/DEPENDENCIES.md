# Package 2A dependencies

All versions are pinned exactly in `backend/requirements.txt` and `backend/requirements-dev.txt`. Nothing else is added to the backend. The frontend gains **no** new dependencies.

## Runtime (backend)

| Package | Version | Purpose | Why this choice |
|---|---|---|---|
| Python | 3.13 | Runtime | Current stable line supported by every package below; matches the CI image |
| Django | 5.2.20 | Web framework, ORM, migrations, `django.contrib.auth` (users, password hashing, validators, token generator), `django.contrib.sessions` (database sessions), CSRF | Approved framework (D-021). 5.2 is the **LTS** line (security support to April 2028); 6.x lines are non-LTS. |
| djangorestframework | 3.18.3 | `/api/v1` views, serializers, session authentication, throttling | Approved (D-021). Declares support for Django 5.2 and Python 3.13. |
| psycopg[binary] | 3.3.9 | PostgreSQL driver | Django's recommended PostgreSQL adapter |
| django-otp | 1.7.5 | TOTP devices and single-use recovery codes (`otp_totp`, `otp_static`), session-bound verification (`django_otp.login`, `OTPMiddleware`) | Established Django MFA library (D-022: no custom authentication protocols) |
| qrcode | 8.2 | Server-side SVG QR code of the `otpauth://` URI during TOTP enrolment | Pure Python, SVG output, no image libraries; avoids a frontend QR dependency |

## Development and CI only

| Package | Version | Purpose |
|---|---|---|
| ruff | 0.17.6 | Python lint and format check in CI |

Tests use Django's built-in test runner (`manage.py test`) against PostgreSQL, so pytest and plugins are not needed.

## Infrastructure in CI

| Item | Version | Purpose |
|---|---|---|
| PostgreSQL service | `postgres:16.11`, pinned by digest `sha256:468e1f126ca5af849799cda06ac9b03d8090aae9fa5163408b3e8da44fad0702` | Migrations and integration tests |
| `actions/setup-python` | pinned by commit SHA (in the workflow) | Python toolchain |

## Deliberately not added

| Not added | Reason |
|---|---|
| django-allauth headless | Its endpoint layout does not match the approved `/api/v1/auth/*` contract; wrapping it would be fragile. The same primitives come from `django.contrib.auth` and django-otp. |
| Redis, Celery | Package 2B. Rate-limit counters use Django's database cache; emails are sent synchronously. |
| gunicorn or another production server | No deployment in 2A. CI and local runs use Django's development server. |
| drf-spectacular (OpenAPI) | The contract is documented by hand in `API_V1.md` and enforced by integration tests. A generated OpenAPI schema is a recommended follow-up (see `DECISIONS_AND_LIMITATIONS.md`). |
| pytest, factory libraries, freezegun | Django's test runner, plain fixtures and mocking the token generator's clock are sufficient. |
| Hash-pinned requirements (`--require-hashes`) | Not added in 2A; recorded as a supply-chain follow-up. |
