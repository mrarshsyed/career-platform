# Package 2B dependencies

Added to the exact pins in `backend/requirements.txt` and `backend/requirements-dev.txt`. Versions were checked against PyPI on 2026-12-04 and installed together without conflicts (`pip check` is clean). The frontend gains **no** new dependencies.

## Runtime (backend)

| Package | Version | Purpose | Why this choice |
|---|---|---|---|
| celery | 5.7.0 | Background jobs: worker and periodic scheduler (beat) | Approved direction (D-021, D-025). The 5.7 line is the current maintained release. The previous 5.6 line requires a redis client below 6.5, which no longer receives fixes. |
| kombu[redis] | 5.7.0 | Celery's messaging layer (Redis transport) | Pinned to match Celery 5.7.0. The `redis` extra is required: the Redis transport imports `packaging`, which only the extra installs |
| redis | 8.2.0 | Redis client for the Celery broker | Current redis-py line, inside kombu 5.7's supported range (`>=6.4,<9`) |
| boto3 | 1.44.18 | Private S3 adapter: put, get, copy, delete and presigned GET | The AWS SDK for Python. D-026 selects AWS S3. botocore 1.44.18 comes with it. |
| urllib3 | 2.8.0 | HTTPS client for the Kimi adapter, with explicit connect and read timeouts | Already present as a boto3 dependency, so it is pinned explicitly rather than adding another HTTP client or a vendor SDK |

Installed with these (not pinned directly, like the 2A transitive dependencies; hash pinning remains IMP-049):
- amqp 5.4.2, billiard 4.3.2, vine 5.1.0, packaging 26.3 (from the `kombu[redis]` extra);
- botocore 1.44.18, s3transfer 0.19.3, jmespath 1.1.0.

## Development and CI only

| Package | Version | Purpose |
|---|---|---|
| moto[s3,server] | 5.2.6 | Local S3 test infrastructure. The tests run moto's threaded HTTP server, so boto3 makes real HTTP calls: signing, presigned URLs and fetching a presigned URL all work as against S3. Flask and Werkzeug are installed with it for the server, in development only. |

## Infrastructure

| Item | Version | Use |
|---|---|---|
| Redis | `redis:7.4` image (7.4.12), pinned by digest `sha256:6b645a37f49b0546582468706b32e71a8b7fbb5ba4583d0f9e27a8004716b738` | CI service for the Celery integration tests. Local runs used the installed Redis 7.0.15. |
| ClamAV | `clamav/clamav:1.4` image (ClamAV 1.4.7), pinned by digest `sha256:55e069d518bf0306ed598f1b8a3c686ec48dfa58361af2515ecc95df1ae0e9a8` | Malware scanner (`clamd`). CI service, and run locally with Docker. The image ships a signature database, so it scans without network access to the ClamAV mirrors. |

ClamAV is the scanner choice. It is open-source and self-hosted, which fits D-025/D-026's avoidance of extra managed subscriptions. It runs as a separate `clamd` service that the worker reaches over TCP, so a malicious file is never parsed in the web or worker process. Package 7 decides where the service runs and how signatures are updated.

## Written in-house instead of adding a library

| Need | Approach | Reason |
|---|---|---|
| ClamAV client | `apps/files/scanner.py` implements clamd's documented `INSTREAM` protocol (about 60 lines) | The `clamd` PyPI package has been unmaintained since 2020; the protocol is small and fully tested against a real clamd |
| Kimi client | `apps/ai/providers/kimi.py` calls the OpenAI-compatible chat completions endpoint with urllib3 | Avoids a vendor SDK; the adapter needs one endpoint, explicit timeouts and full control of what is logged |
| Structured output validation | DRF serializers (already a dependency) per task | No new schema library; the same validation style as the API |

## Deliberately not added

| Not added | Reason |
|---|---|
| django-celery-beat, django-celery-results | The schedule is static code (`config/celery.py`), and the outbox and scan tables hold all job state, so no result backend is needed |
| django-storages | The adapter needs explicit quarantine and clean prefixes, server-side encryption and presigned GET only. A generic storage backend would encourage `FileField` URLs and public access patterns. |
| Kimi or OpenAI SDKs | See above |
| LocalStack, MinIO | moto covers the S3 operations used, runs in-process and needs no container |
