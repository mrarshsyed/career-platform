# Security and release gates
D-020 and D-058 are mandatory. ASVS L2 baseline; OWASP web/API/LLM risks, privacy and regional legal readiness. Not a certification.
## Threats and controls
Account takeover: established auth, secure password hashing, verified email, recovery, revocation, privileged MFA, secure HttpOnly sessions, CSRF, rate limits.
Cross-tenant/IDOR: server authorization on every operation, scoped queries, applicable RLS, tests across tenants and roles, scoped workers/caches/search/storage.
Malicious documents: size/type/content checks, malware scanning, isolated extraction, private storage, short-lived authorized links.
AI injection/leakage: untrusted CV/JD/output, structured validation, scoped tools and context, no arbitrary execution, approved provider retention, quotas and audit.
Fraud/spam: employer verification, genuine jobs, reporting, human investigation, proportionate restrictions, appeals, suppression and rate limits.
Privacy: private default, consent scope/revocation, access/export/deletion, retention across DB/storage/vectors/cache/memory and backup expiry; legal exceptions documented.
Infrastructure: secrets outside code/logs, restricted deployment, TLS, private DB/Redis, encrypted backups, monitoring and incident response.
## Release evidence
Authentication/recovery/MFA; authorization and tenant isolation; upload safety; AI injection/leakage; abuse limits; privacy workflows; dependency/secret/security scans; infrastructure hardening; backup restoration; end-to-end and responsive tests; monitoring/rollback; legal/provider review; owner approval. No unresolved critical/high-risk findings. Independent professional penetration test recommended before wider commercial launch; AI review is not a substitute.
## Existing follow-ups
Milestone 1.3: CSP compatibility of theme script; explicit HTTPS production site URL; staging studio exclusion CI; restrict external access to development studio. Branch protection unavailable on current private Free plan; owner accepted temporary manual PR-only process, no direct/force pushes. Do not treat as technical enforcement.
