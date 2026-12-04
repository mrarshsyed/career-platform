# System architecture baseline
Approved direction D-020–D-027, D-052–D-059. Detailed schemas/API contracts and exact dependency versions remain pending.
Next.js App Router frontend; public apex, /career, employer/admin subdomains; server authorization independent of host. Django/DRF modular monolith. PostgreSQL + pgvector, Redis/Celery, private S3, Kimi-first provider-independent gateway. OVH self-hosted Docker, Nginx, Cloudflare, isolated dev/staging/prod. No Kubernetes or separate graph/analytics database initially.
## Boundaries
Identity/access; tenants; candidates/Digital Twin; documents; jobs; matching; applications; agents; skills/assessments; interviews/offers; growth; communications; billing/entitlements; admin/trust/audit; analytics; integrations. Candidate-owned global records and tenant-owned employer records. Explicit consent grants and application snapshots. Enforce isolation in APIs, tasks, caches, vectors, storage and AI context; applicable RLS defense in depth.
## Contracts to design before implementation
Identity/session/MFA/recovery; tenant role matrix; candidate/profile/provenance; CV processing state machine; jobs and application transitions; consent and retention; AI task schemas, prompt versions and usage ledger; event taxonomy; notification outbox; entitlement rules; API error/pagination/idempotency conventions. No schema or endpoint is finalized by this document.
## AI
Backend-only credentials; task routing, validated structured output, approved fallback, privacy review, quotas, budgets, evidence, correction, prompt injection and leakage protection. Deterministic scoring where appropriate. One orchestrator with scoped tools per agent context; no unrestricted DB/shell. Provider-independent embeddings selection pending.
## Operations
Private DB/Redis, restricted origin and SSH, nonroot containers, encrypted offsite backups and tested restore, isolated credentials, CI and owner-controlled deployment. SES proposed for transactional email; private S3; no new managed subscriptions without approval. Server sizing and region pending. Integration adapters, authenticated webhooks, idempotency and record ownership.
