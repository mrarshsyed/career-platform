# Initial threat model
Proposed engineering baseline; validate against actual deployment and data flows before release.
Trust boundaries: browser→edge→frontend/API→DB/cache/worker→private storage→AI/email providers; privileged admin and CI/deployment separate.
| Threat | Control | Verification |
|---|---|---|
| Credential stuffing/recovery abuse | rate limits, generic recovery responses, single-use expiring tokens, MFA for privileged roles | abuse and replay tests |
| Session theft/CSRF/XSS | secure cookies, CSRF, output escaping, CSP, rotation/revocation | browser security tests |
| IDOR/cross-tenant leakage | scoped authorization, RLS where applicable, cache/task/vector isolation | two-tenant negative tests |
| Malicious uploads | type/size validation, quarantine, malware scan, isolated parser, no public access | benign test signatures, malformed files, unauthorized access |
| Prompt injection/data exfiltration | untrusted input separation, schema validation, scoped tools, provider policy | adversarial synthetic fixtures |
| AI cost abuse | atomic budgets, quotas, rate limits, bounded retries | concurrency and exhaustion tests |
| Duplicate applications/events | transactions, unique constraints, idempotency | concurrent replay tests |
| Fake jobs/harvesting | verification, moderation, consent, rate limits, reporting | unverified publish and bulk-access denial |
| Privilege escalation/insider abuse | least privilege, MFA, audited support, protected logs | role escalation and audit tests |
| Supply chain/secrets | pinned dependencies, scans, restricted CI credentials | CI evidence and secret scan |
| SSRF/webhook abuse | destination allowlists, authenticated webhooks, replay protection | controlled negative tests |
| Data loss/deletion failure | encrypted backups, restore drills, retention propagation | restore and deletion verification |
Track risk owner, severity, evidence, residual risk and remediation in release register. No unresolved critical/high-risk findings. Actual data flow diagram, provider assessment and professional penetration testing before wider commercial launch remain pending.
