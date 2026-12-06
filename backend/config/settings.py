"""Django settings for the career platform backend (Package 2A).

Every value that varies by environment comes from ``config.env.load_settings``,
which validates the environment at import time. See
docs/package-2a/IDENTITY_AND_SESSIONS.md.
"""

from __future__ import annotations

import os
from datetime import timedelta
from pathlib import Path

from config.env import load_settings

BASE_DIR = Path(__file__).resolve().parent.parent
ENV = load_settings(os.environ)

DJANGO_ENV = ENV.environment
SECRET_KEY = ENV.secret_key
DEBUG = ENV.debug
ALLOWED_HOSTS = list(ENV.allowed_hosts)
FRONTEND_BASE_URL = ENV.frontend_base_url
# Gates POST /auth/register and the /register page (via GET /auth/registration).
PUBLIC_REGISTRATION_ENABLED = ENV.public_registration_enabled
PUBLIC_JOBS_ENABLED = ENV.public_jobs_enabled
# Gates employer self-signup: POST /auth/employer/register and /auth/employer/activate,
# and the /employer/register page (via GET /auth/employer/registration).
PUBLIC_EMPLOYER_REGISTRATION_ENABLED = ENV.public_employer_registration_enabled

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "rest_framework",
    "django_otp",
    "django_otp.plugins.otp_totp",
    "django_otp.plugins.otp_static",
    "apps.core",
    "apps.audit",
    "apps.identity",
    "apps.tenancy",
    "apps.administration",
    "apps.notifications",
    "apps.files",
    "apps.ai",
    "apps.candidates",
    "apps.documents",
    "apps.careers",
    "apps.jobs",
    "apps.applications",
    "apps.catalogue",
]

MIDDLEWARE = [
    "apps.core.middleware.RequestIdMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "apps.identity.middleware.SessionDeadlineMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# No server-rendered pages in 2A; the template engine exists only because
# Django's error handlers and email rendering rely on it.
TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {"context_processors": []},
    }
]

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": ENV.db_name,
        "USER": ENV.db_user,
        "PASSWORD": ENV.db_password,
        "HOST": ENV.db_host,
        "PORT": ENV.db_port,
        "CONN_MAX_AGE": 0 if DJANGO_ENV == "test" else 60,
        # Explicit transaction.atomic() in services, so failure audit events are never
        # rolled back together with the failed request.
        "ATOMIC_REQUESTS": False,
    }
}
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

AUTH_USER_MODEL = "identity.User"
AUTHENTICATION_BACKENDS = ["django.contrib.auth.backends.ModelBackend"]
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 12},
    },
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]
if DJANGO_ENV == "test":
    # Fast hashing for the test suite only; every other environment keeps PBKDF2.
    PASSWORD_HASHERS = ["django.contrib.auth.hashers.MD5PasswordHasher"]

# Token lifetimes (seconds). See apps/identity/tokens.py.
EMAIL_VERIFICATION_TIMEOUT = int(timedelta(hours=24).total_seconds())
PASSWORD_RESET_TIMEOUT = int(timedelta(hours=1).total_seconds())
INVITATION_TIMEOUT = int(timedelta(hours=72).total_seconds())

# Sessions and cookies.
SESSION_ENGINE = "django.contrib.sessions.backends.db"
SESSION_COOKIE_NAME = "cp_session"
# Absolute lifetimes, counted from sign-in and never extended by later session writes
# (apps/identity/sessions.py, SessionDeadlineMiddleware).
CANDIDATE_SESSION_AGE = int(timedelta(days=14).total_seconds())
PRIVILEGED_SESSION_AGE = int(timedelta(hours=12).total_seconds())
SESSION_COOKIE_AGE = CANDIDATE_SESSION_AGE
SESSION_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = "Lax"
SESSION_COOKIE_SECURE = ENV.is_deployed
SESSION_EXPIRE_AT_BROWSER_CLOSE = False

CSRF_COOKIE_NAME = "cp_csrftoken"
CSRF_COOKIE_HTTPONLY = False  # The frontend reads it and echoes it in X-CSRFToken.
CSRF_COOKIE_SAMESITE = "Lax"
CSRF_COOKIE_SECURE = ENV.is_deployed
CSRF_HEADER_NAME = "HTTP_X_CSRFTOKEN"
CSRF_TRUSTED_ORIGINS = list(ENV.csrf_trusted_origins)
CSRF_FAILURE_VIEW = "apps.core.errors.csrf_failure"

SECURE_CONTENT_TYPE_NOSNIFF = True
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
if ENV.is_deployed:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_HSTS_SECONDS = int(timedelta(days=365).total_seconds())
    SECURE_HSTS_INCLUDE_SUBDOMAINS = False  # Subdomain topology is pending (D-001).
    SECURE_SSL_REDIRECT = False  # TLS terminates at the proxy, which redirects.

# Deliberate deviations from `check --deploy`, so CI can fail on any other warning:
# W005/W021: subdomain topology is pending (D-001), so HSTS stays host-only and is
# not preloaded. W008: HTTPS redirection is done by the reverse proxy (Package 7).
SILENCED_SYSTEM_CHECKS = ["security.W005", "security.W008", "security.W021"]

# Rate-limit counters: a database cache shared by every process (Redis is Package 2B).
CACHES = {
    "default": (
        {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}
        if DJANGO_ENV == "test"
        else {
            "BACKEND": "django.core.cache.backends.db.DatabaseCache",
            "LOCATION": "cp_cache",
        }
    )
}

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "apps.core.authentication.CsrfEnforcedSessionAuthentication"
    ],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": ["rest_framework.parsers.JSONParser"],
    "EXCEPTION_HANDLER": "apps.core.errors.exception_handler",
    "NUM_PROXIES": ENV.trusted_proxy_count,
    "UNAUTHENTICATED_USER": "django.contrib.auth.models.AnonymousUser",
    "DEFAULT_THROTTLE_RATES": {
        "register_ip": "10/hour",
        "register_email": "3/hour",
        "employer_register_ip": "10/hour",
        "employer_register_email": "3/hour",
        "verify_ip": "30/hour",
        "verify_resend_email": "3/hour",
        "login_ip": "30/hour",
        "login_email": "10/hour",
        "reset_request_ip": "10/hour",
        "reset_request_email": "3/hour",
        "reset_confirm_ip": "30/hour",
        "mfa_ip": "30/hour",
        "mfa_user": "10/15m",
        # Package 3: candidate profile writes (autosave included).
        "candidate_write": "600/hour",
        "cv_upload": "10/day",
        "cv_version": "30/day",
        # Package 4: Career Agent questions (DEC-4-4).
        "career_agent": "20/hour",
        # Package 5A: candidate job reads (anti-harvesting).
        "jobs_read": "600/hour",
        # Launch preparation: anonymous job reads, per client IP (anti-harvesting).
        "jobs_read_anon": "300/hour",
        # Package 5B: application submit and withdraw.
        "application_write": "30/hour",
        # Package 5C: employer status changes and internal notes.
        "application_review": "300/hour",
    },
}

# Email.
DEFAULT_FROM_EMAIL = ENV.default_from_email
if DJANGO_ENV == "test":
    EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
elif DJANGO_ENV == "development":
    if ENV.email_file_path:
        EMAIL_BACKEND = "django.core.mail.backends.filebased.EmailBackend"
        EMAIL_FILE_PATH = ENV.email_file_path
    else:
        EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
else:
    EMAIL_BACKEND = "django.core.mail.backends.smtp.EmailBackend"
    EMAIL_HOST = ENV.email_host
    EMAIL_PORT = ENV.email_port
    EMAIL_HOST_USER = ENV.email_host_user
    EMAIL_HOST_PASSWORD = ENV.email_host_password
    EMAIL_USE_TLS = ENV.email_use_tls
    EMAIL_TIMEOUT = 10

# Background jobs (Package 2B, docs/package-2b/EMAIL_OUTBOX.md). Job state lives in
# PostgreSQL; the broker only carries row IDs, so there is no result backend.
CELERY_BROKER_URL = ENV.redis_url
CELERY_TASK_IGNORE_RESULT = True
# Tests run published tasks inline, after the request's transaction commits (see
# apps/core/testing.py). Tests that need a real broker and worker switch this off.
CELERY_TASK_ALWAYS_EAGER = DJANGO_ENV == "test"
CELERY_RESULT_BACKEND = None
CELERY_TASK_ACKS_LATE = True
CELERY_TASK_REJECT_ON_WORKER_LOST = True
CELERY_WORKER_PREFETCH_MULTIPLIER = 1
CELERY_TASK_SERIALIZER = "json"
CELERY_ACCEPT_CONTENT = ["json"]
CELERY_TIMEZONE = "UTC"
CELERY_BROKER_CONNECTION_TIMEOUT = 2
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True
# Publishing must never hang its caller when Redis is down. Web requests publish
# nothing: email, scans and CV extraction are picked up by the beat sweeps below.
# Only the operator's files_rescan command publishes, with this policy.
CELERY_TASK_PUBLISH_RETRY_POLICY = {
    "max_retries": 2,
    "interval_start": 0,
    "interval_step": 0.2,
    "interval_max": 0.5,
}
EMAIL_DISPATCH_INTERVAL_SECONDS = 5.0
FILES_SCAN_INTERVAL_SECONDS = 5.0
CV_EXTRACTION_INTERVAL_SECONDS = 5.0
FILES_ORPHAN_SWEEP_SECONDS = 3600.0
CELERY_BEAT_SCHEDULE = {
    # The email outbox dispatcher: picks up committed outbox rows from PostgreSQL.
    # A sweep not started within its interval is dropped; the next one replaces it.
    "dispatch-due-emails": {
        "task": "notifications.dispatch_due_emails",
        "schedule": EMAIL_DISPATCH_INTERVAL_SECONDS,
        "options": {"expires": EMAIL_DISPATCH_INTERVAL_SECONDS},
    },
    # The scan sweep is the only scan trigger for uploads (Package 3, IMP-069).
    "dispatch-due-scans": {
        "task": "files.dispatch_due_scans",
        "schedule": FILES_SCAN_INTERVAL_SECONDS,
        "options": {"expires": FILES_SCAN_INTERVAL_SECONDS},
    },
    # CV extraction (apps/documents, docs/package-3/CV_PIPELINE.md).
    "dispatch-due-extractions": {
        "task": "documents.dispatch_due_extractions",
        "schedule": CV_EXTRACTION_INTERVAL_SECONDS,
        "options": {"expires": CV_EXTRACTION_INTERVAL_SECONDS},
    },
    # Deletes S3 objects whose row never committed (apps/files/reconcile.py).
    "reconcile-file-orphans": {
        "task": "files.reconcile_orphans",
        "schedule": FILES_ORPHAN_SWEEP_SECONDS,
        "options": {"expires": FILES_ORPHAN_SWEEP_SECONDS},
    },
}

# Email outbox (apps/notifications/outbox.py).
EMAIL_OUTBOX_MAX_ATTEMPTS = 8
EMAIL_OUTBOX_LEASE_SECONDS = 300
EMAIL_OUTBOX_BATCH_SIZE = 50

# Private storage and scanning (apps/files, docs/package-2b/PRIVATE_STORAGE.md).
S3_BUCKET = ENV.s3_bucket
S3_REGION = ENV.s3_region
S3_ENDPOINT_URL = ENV.s3_endpoint_url or None
S3_SSE = ENV.s3_sse
S3_KMS_KEY_ID = ENV.s3_kms_key_id
S3_DOWNLOAD_URL_SECONDS = 60
FILES_MAX_BYTES = 10 * 1024 * 1024
FILES_SCAN_MAX_ATTEMPTS = 6
FILES_SCAN_LEASE_SECONDS = 600
FILES_SCAN_BATCH_SIZE = 20
# An object with no row is deleted only once older than this: far longer than any
# upload or generation transaction (apps/files/reconcile.py).
FILES_ORPHAN_GRACE_SECONDS = 3600
CLAMAV_HOST = ENV.clamav_host
CLAMAV_PORT = ENV.clamav_port
CLAMAV_CONNECT_TIMEOUT = 5
CLAMAV_READ_TIMEOUT = 60
CLAMAV_CHUNK_BYTES = 64 * 1024

# AI gateway (apps/ai, docs/package-2b/AI_GATEWAY.md). The API key is used only in the
# Kimi adapter's Authorization header; it is never logged, stored or returned.
AI_PROVIDER = ENV.ai_provider
AI_GATEWAY_ENABLED = ENV.ai_gateway_enabled
AI_KIMI_BASE_URL = ENV.ai_kimi_base_url
AI_KIMI_MODEL = ENV.ai_kimi_model
AI_KIMI_API_KEY = ENV.ai_kimi_api_key
AI_MAX_TASK_TIMEOUT_SECONDS = 120
AI_MAX_INPUT_CHARS = 50_000
AI_MAX_RESPONSE_BYTES = 1024 * 1024
AI_CANDIDATE_MONTHLY_TOKENS = ENV.ai_candidate_monthly_tokens

# Package 4 (DEC-4-2, IMP-086): the synthetic role catalogue `fixture-roles-v1` is for
# development, CI and staging only. Production never loads it: fixture-dependent
# recommendations are reported as unavailable until approved role data exists. Not
# configurable by environment variable, so a deployment cannot switch it on.
CAREER_FIXTURE_CATALOGUE_ALLOWED = DJANGO_ENV != "production"

# CV upload and extraction (apps/documents, docs/package-3/CV_PIPELINE.md).
CV_EXTRACTION_MAX_ATTEMPTS = 3
CV_EXTRACTION_LEASE_SECONDS = 300
CV_EXTRACTION_BATCH_SIZE = 10
CV_MAX_DOCUMENTS = 20
CV_MAX_VERSIONS = 100
CV_EXTRACT_TEXT_CHARS = 40_000

# Temporary working name (D-012: the permanent brand is undecided). Used in email
# subjects and as the issuer shown in authenticator apps.
PLATFORM_NAME = "Career platform"
OTP_TOTP_ISSUER = PLATFORM_NAME

LANGUAGE_CODE = "en"
TIME_ZONE = "UTC"
USE_I18N = False
USE_TZ = True
STATIC_URL = "static/"

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "filters": {"redact": {"()": "apps.core.logging.RedactingFilter"}},
    "formatters": {
        "plain": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"},
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "filters": ["redact"],
            "formatter": "plain",
        }
    },
    "root": {"handlers": ["console"], "level": "WARNING" if DJANGO_ENV == "test" else "INFO"},
    "loggers": {
        # Request logging never includes bodies; 4xx noise is dropped in tests.
        "django.request": {"level": "ERROR" if DJANGO_ENV == "test" else "WARNING"},
    },
}
