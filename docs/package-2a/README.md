# Package 2A: identity and tenant isolation (design record)

**Status:** approved for implementation by the product owner on 2026-12-04. This record was written **before** implementation and is updated only to reflect what was actually built.

**Base:** `main` at `8dc4a4f` (Package 1, PR #7). **Branch:** `milestone/package-2a-identity-tenancy`.

**Authority:** D-020 (security by design), D-021 (Django/DRF modular monolith, PostgreSQL), D-022 (identity), D-023 (multi-tenancy), D-001 (URL architecture), D-006 (development simulation excluded from production), D-008 (environments), and `docs/delivery/PRODUCTION_LAUNCH.md` (Package 2 gates).

**Out of scope:** Package 2B (S3 and malware scanning, Redis/Celery, AI gateway), later packages, IMP-030 baselines, merge and deployment.

| Document | Content |
|---|---|
| [`DEPENDENCIES.md`](DEPENDENCIES.md) | Chosen libraries, exact versions and why |
| [`IDENTITY_AND_SESSIONS.md`](IDENTITY_AND_SESSIONS.md) | Account model, tokens, session and cookie rules, MFA, rate limits, audit |
| [`API_V1.md`](API_V1.md) | `/api/v1` contracts: request and response shapes, errors, permissions, MFA flow |
| [`PERMISSIONS.md`](PERMISSIONS.md) | Route and API permission matrix by role and state |
| [`DECISIONS_AND_LIMITATIONS.md`](DECISIONS_AND_LIMITATIONS.md) | Implementation decisions, checks against approved architecture, review-checkpoint changes, owner decisions |
| [`EMAIL_DELIVERY.md`](EMAIL_DELIVERY.md) | Transactional emails, the SES decision (D-061) and the staging delivery checks |
