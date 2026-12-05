# Backend image for the private staging stack (docs/infrastructure/STAGING.md).
# One image runs the API (gunicorn), the Celery worker and Celery beat. The base is the
# Python image pinned by digest in CI (.github/workflows/ci.yml).
FROM python:3.13.13-slim-bookworm@sha256:355bfa66770995d7e9a0da4b3473b44d0cb451f6b56f5615ad9c39e3c4eca03f

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app
COPY requirements.txt ./
# Optional build secret "build_ca": an extra CA bundle for builds behind a
# TLS-inspecting proxy. Never stored in a layer; normal builds do not pass it.
RUN --mount=type=secret,id=build_ca,required=false \
    if [ -f /run/secrets/build_ca ]; then export PIP_CERT=/run/secrets/build_ca; fi \
    && pip install --no-cache-dir -r requirements.txt

# Non-root runtime user with a fixed UID; the code is owned by root and read-only to it.
RUN groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app --no-create-home --shell /usr/sbin/nologin app
COPY --chown=root:root . .
RUN python -m compileall -q apps config

USER app
EXPOSE 8000
# Access log: method, path without the query string, status, size, duration. No
# query strings, bodies or headers, so tokens and personal data are never logged.
CMD ["gunicorn", "config.wsgi:application", \
     "--bind", "0.0.0.0:8000", \
     "--workers", "3", \
     "--timeout", "60", \
     "--worker-tmp-dir", "/tmp", \
     "--access-logfile", "-", \
     "--access-logformat", "%(m)s %(U)s %(s)s %(B)s %(M)sms"]
