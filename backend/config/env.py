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
    public_jobs_enabled: bool
    public_employer_registration_enabled: bool
    redis_url: str
    s3_bucket: str
    s3_region: str
    s3_endpoint_url: str
    s3_sse: str
    s3_kms_key_id: str
    clamav_host: str
    clamav_port: int
    ai_provider: str
    ai_gateway_enabled: bool
    ai_kimi_base_url: str
    ai_kimi_model: str
    ai_kimi_api_key: str
    ai_candidate_monthly_tokens: int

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

    # Anonymous job browsing (launch preparation, docs/launch/PUBLIC_JOURNEYS.md): off by
    # default in staging and production, like registration, until the owner opens it.
    public_jobs_raw = env.get("PUBLIC_JOBS_ENABLED", "").strip().lower()
    if public_jobs_raw == "":
        public_jobs_enabled = not deployed
    elif public_jobs_raw in ("1", "true", "yes", "on"):
        public_jobs_enabled = True
    elif public_jobs_raw in ("0", "false", "no", "off"):
        public_jobs_enabled = False
    else:
        problems.append("PUBLIC_JOBS_ENABLED must be true or false.")
        public_jobs_enabled = False

    # Employer self-signup (LP-6, docs/launch/EMPLOYER_SIGNUP.md): off by default in
    # staging and production, like candidate registration, until the owner opens it.
    employer_raw = env.get("PUBLIC_EMPLOYER_REGISTRATION_ENABLED", "").strip().lower()
    if employer_raw == "":
        public_employer_registration_enabled = not deployed
    elif employer_raw in ("1", "true", "yes", "on"):
        public_employer_registration_enabled = True
    elif employer_raw in ("0", "false", "no", "off"):
        public_employer_registration_enabled = False
    else:
        problems.append("PUBLIC_EMPLOYER_REGISTRATION_ENABLED must be true or false.")
        public_employer_registration_enabled = False

    # Celery broker (Package 2B). Required when deployed: emails are delivered by workers.
    redis_url = env.get("REDIS_URL", "").strip()
    if redis_url and urlsplit(redis_url).scheme not in ("redis", "rediss"):
        problems.append("REDIS_URL must be a redis:// or rediss:// URL.")
    if deployed and not redis_url:
        problems.append("REDIS_URL is required in staging and production.")

    # Private S3 storage (Package 2B). Optional: storage fails closed when unset, because
    # live S3 configuration needs separate approval. AWS credentials are never read
    # here; boto3 uses its standard credential chain.
    s3_bucket = env.get("S3_BUCKET", "").strip()
    s3_region = env.get("S3_REGION", "").strip()
    s3_endpoint_url = env.get("S3_ENDPOINT_URL", "").strip()
    if s3_bucket and not s3_region:
        problems.append("S3_REGION is required when S3_BUCKET is set.")
    if s3_endpoint_url:
        scheme = urlsplit(s3_endpoint_url).scheme
        if scheme not in ("http", "https") or (deployed and scheme != "https"):
            problems.append("S3_ENDPOINT_URL must be an https:// URL in staging and production.")
    s3_sse = env.get("S3_SSE", "AES256").strip() or "AES256"
    s3_kms_key_id = env.get("S3_KMS_KEY_ID", "").strip()
    if s3_sse not in ("AES256", "aws:kms"):
        problems.append("S3_SSE must be AES256 or aws:kms.")
    elif s3_sse == "aws:kms" and not s3_kms_key_id:
        problems.append("S3_KMS_KEY_ID is required when S3_SSE is aws:kms.")

    # Malware scanner (clamd). Optional: scans retry and then fail closed when unset.
    clamav_host = env.get("CLAMAV_HOST", "").strip()
    try:
        clamav_port = int(env.get("CLAMAV_PORT", "3310"))
        if not 0 < clamav_port < 65536:
            raise ValueError
    except ValueError:
        problems.append("CLAMAV_PORT must be a TCP port number.")
        clamav_port = 3310

    # AI gateway (Package 2B). Off by default everywhere; the test provider exists only
    # in development and test; Kimi needs a key and a model, and https when deployed.
    ai_provider = env.get("AI_PROVIDER", "disabled").strip().lower() or "disabled"
    if ai_provider not in ("disabled", "test", "kimi"):
        problems.append("AI_PROVIDER must be disabled, test or kimi.")
    elif ai_provider == "test" and deployed:
        problems.append("AI_PROVIDER=test is not allowed in staging and production.")
    ai_gateway_enabled = _bool(env.get("AI_GATEWAY_ENABLED"))
    ai_kimi_base_url = env.get("AI_KIMI_BASE_URL", "https://api.moonshot.ai/v1").strip().rstrip("/")
    ai_kimi_model = env.get("AI_KIMI_MODEL", "").strip()
    ai_kimi_api_key = env.get("AI_KIMI_API_KEY", "")
    if ai_provider == "kimi":
        if not (ai_kimi_model and ai_kimi_api_key):
            problems.append("AI_KIMI_MODEL and AI_KIMI_API_KEY are required for AI_PROVIDER=kimi.")
        scheme = urlsplit(ai_kimi_base_url).scheme
        if scheme not in ("http", "https") or (deployed and scheme != "https"):
            problems.append("AI_KIMI_BASE_URL must be an https:// URL in staging and production.")

    # Package 3 (DEC-3-3): each candidate's monthly AI budget, created on first use.
    # Off (0) when deployed until the owner sets it; a working default locally.
    default_candidate_tokens = "0" if deployed else "200000"
    try:
        ai_candidate_monthly_tokens = int(
            env.get("AI_CANDIDATE_MONTHLY_TOKENS", default_candidate_tokens).strip()
            or default_candidate_tokens
        )
        if ai_candidate_monthly_tokens < 0:
            raise ValueError
    except ValueError:
        problems.append("AI_CANDIDATE_MONTHLY_TOKENS must be a whole number of tokens (0 or more).")
        ai_candidate_monthly_tokens = 0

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
        public_jobs_enabled=public_jobs_enabled,
        public_employer_registration_enabled=public_employer_registration_enabled,
        redis_url=redis_url or "redis://127.0.0.1:6379/0",
        s3_bucket=s3_bucket,
        s3_region=s3_region,
        s3_endpoint_url=s3_endpoint_url,
        s3_sse=s3_sse,
        s3_kms_key_id=s3_kms_key_id,
        clamav_host=clamav_host,
        clamav_port=clamav_port,
        ai_provider=ai_provider,
        ai_gateway_enabled=ai_gateway_enabled,
        ai_kimi_base_url=ai_kimi_base_url,
        ai_kimi_model=ai_kimi_model,
        ai_kimi_api_key=ai_kimi_api_key,
        ai_candidate_monthly_tokens=ai_candidate_monthly_tokens,
    )
