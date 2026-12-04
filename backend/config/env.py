"""Startup environment validation (docs/package-2a/IDENTITY_AND_SESSIONS.md).

Pure functions over a mapping so they can be unit-tested without touching
``os.environ``. ``load_settings`` raises ``ImproperlyConfigured`` with every
problem found, and the process refuses to start.
"""

from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from urllib.parse import urlsplit

from django.core.exceptions import ImproperlyConfigured

ENVIRONMENTS = ("development", "test", "staging", "production")
DEPLOYED = ("staging", "production")
# Placeholder for development and test only; load_settings rejects it when deployed.
DEV_SECRET_KEY = "development-only-insecure-secret-key-not-for-any-deployed-environment"  # noqa: S105
MIN_SECRET_KEY_LENGTH = 50


@dataclass(frozen=True)
class EnvSettings:
    environment: str
    debug: bool
    secret_key: str
    allowed_hosts: tuple[str, ...]
    csrf_trusted_origins: tuple[str, ...]
    frontend_base_url: str
    db_name: str
    db_user: str
    db_password: str
    db_host: str
    db_port: str
    email_host: str
    email_port: int
    email_host_user: str
    email_host_password: str
    email_use_tls: bool
    default_from_email: str
    email_file_path: str
    trusted_proxy_count: int
    public_registration_enabled: bool
    redis_url: str

    @property
    def is_deployed(self) -> bool:
        return self.environment in DEPLOYED


def _list(value: str) -> tuple[str, ...]:
    return tuple(item.strip() for item in value.split(",") if item.strip())


def _bool(value: str | None) -> bool:
    return (value or "").strip().lower() in {"1", "true", "yes", "on"}


def _is_https_origin(value: str) -> bool:
    parts = urlsplit(value)
    return parts.scheme == "https" and bool(parts.netloc) and parts.path in ("", "/")


def load_settings(env: Mapping[str, str]) -> EnvSettings:
    """Validate ``env`` and return typed settings, or raise ImproperlyConfigured."""
    problems: list[str] = []
    environment = env.get("DJANGO_ENV", "").strip()
    if environment not in ENVIRONMENTS:
        raise ImproperlyConfigured(
            f"DJANGO_ENV must be one of {', '.join(ENVIRONMENTS)} (got {environment!r})."
        )
    deployed = environment in DEPLOYED

    debug = _bool(env.get("DJANGO_DEBUG"))
    if debug and environment != "development":
        problems.append("DJANGO_DEBUG may only be enabled in development.")

    secret_key = env.get("DJANGO_SECRET_KEY", "")
    if deployed:
        if not secret_key:
            problems.append("DJANGO_SECRET_KEY is required in staging and production.")
        elif secret_key == DEV_SECRET_KEY or len(secret_key) < MIN_SECRET_KEY_LENGTH:
            problems.append(
                f"DJANGO_SECRET_KEY must be a unique value of at least "
                f"{MIN_SECRET_KEY_LENGTH} characters."
            )
    elif not secret_key:
        secret_key = DEV_SECRET_KEY

    allowed_hosts = _list(env.get("DJANGO_ALLOWED_HOSTS", ""))
    csrf_trusted_origins = _list(env.get("DJANGO_CSRF_TRUSTED_ORIGINS", ""))
    frontend_base_url = env.get("FRONTEND_BASE_URL", "").strip().rstrip("/")
    if deployed:
        if not allowed_hosts:
            problems.append("DJANGO_ALLOWED_HOSTS is required in staging and production.")
        if not csrf_trusted_origins:
            problems.append("DJANGO_CSRF_TRUSTED_ORIGINS is required in staging and production.")
        bad = [origin for origin in csrf_trusted_origins if not _is_https_origin(origin)]
        if bad:
            problems.append(f"DJANGO_CSRF_TRUSTED_ORIGINS must be https origins (got {bad}).")
        if not _is_https_origin(frontend_base_url):
            problems.append("FRONTEND_BASE_URL must be an https origin in staging and production.")
    else:
        allowed_hosts = allowed_hosts or ("localhost", "127.0.0.1", "testserver")
        frontend_base_url = frontend_base_url or "http://localhost:3000"
        csrf_trusted_origins = csrf_trusted_origins or (frontend_base_url,)

    db_name = env.get("POSTGRES_DB", "")
    db_user = env.get("POSTGRES_USER", "")
    db_host = env.get("POSTGRES_HOST", "")
    if environment != "test":
        missing = [
            name
            for name, value in (
                ("POSTGRES_DB", db_name),
                ("POSTGRES_USER", db_user),
                ("POSTGRES_HOST", db_host),
            )
            if not value
        ]
        if missing:
            problems.append(f"PostgreSQL settings missing: {', '.join(missing)}.")

    email_host = env.get("EMAIL_HOST", "")
    default_from_email = env.get("DEFAULT_FROM_EMAIL", "")
    if deployed and not (email_host and default_from_email):
        problems.append("EMAIL_HOST and DEFAULT_FROM_EMAIL are required in staging and production.")

    try:
        email_port = int(env.get("EMAIL_PORT", "587"))
        trusted_proxy_count = int(env.get("TRUSTED_PROXY_COUNT", "0"))
        if trusted_proxy_count < 0:
            raise ValueError
    except ValueError:
        problems.append("EMAIL_PORT and TRUSTED_PROXY_COUNT must be non-negative integers.")
        email_port, trusted_proxy_count = 587, 0

    # Public candidate registration (owner decision, Package 2A review): closed by default
    # in staging and production, open by default in development and test. An explicit
    # value always wins; anything other than true/false is a configuration error.
    registration_raw = env.get("PUBLIC_REGISTRATION_ENABLED", "").strip().lower()
    if registration_raw in ("", None):
        public_registration_enabled = not deployed
    elif registration_raw in ("1", "true", "yes", "on"):
        public_registration_enabled = True
    elif registration_raw in ("0", "false", "no", "off"):
        public_registration_enabled = False
    else:
        problems.append("PUBLIC_REGISTRATION_ENABLED must be true or false.")
        public_registration_enabled = False

    # Celery broker (Package 2B). Required when deployed: emails are delivered by workers.
    redis_url = env.get("REDIS_URL", "").strip()
    if redis_url and urlsplit(redis_url).scheme not in ("redis", "rediss"):
        problems.append("REDIS_URL must be a redis:// or rediss:// URL.")
    if deployed and not redis_url:
        problems.append("REDIS_URL is required in staging and production.")

    if problems:
        raise ImproperlyConfigured("Invalid environment configuration:\n- " + "\n- ".join(problems))

    return EnvSettings(
        environment=environment,
        debug=debug,
        secret_key=secret_key,
        allowed_hosts=allowed_hosts,
        csrf_trusted_origins=csrf_trusted_origins,
        frontend_base_url=frontend_base_url,
        db_name=db_name or "cp_test",
        db_user=db_user or "cp_dev",
        db_password=env.get("POSTGRES_PASSWORD", ""),
        db_host=db_host or "127.0.0.1",
        db_port=env.get("POSTGRES_PORT", "5432"),
        email_host=email_host,
        email_port=email_port,
        email_host_user=env.get("EMAIL_HOST_USER", ""),
        email_host_password=env.get("EMAIL_HOST_PASSWORD", ""),
        email_use_tls=env.get("EMAIL_USE_TLS", "true").strip().lower() != "false",
        default_from_email=default_from_email or "no-reply@localhost",
        email_file_path=env.get("EMAIL_FILE_PATH", ""),
        trusted_proxy_count=trusted_proxy_count,
        public_registration_enabled=public_registration_enabled,
        redis_url=redis_url or "redis://127.0.0.1:6379/0",
    )
