# Proposed measurable package gates
Each package needs owner-approved scope and detailed test cases before implementation. All implemented tests must pass; skips justified, no unresolved critical/high risks. No claim of execution here.
| Package | Minimum evidence |
|---|---|
| 1 | approved visual comparison, responsive navigation, keyboard/a11y tests, actual 404/error states, build/type/lint; no public dev studio |
| 2 | verified registration/recovery, token replay denial, privileged MFA, two-tenant negative authorization, private storage denial, AI quota/timeout tests, migration and CI evidence |
| 3 | autosave/resume across sessions, unsafe file rejected, extraction draft reviewed, manual fallback, profile provenance, basic CV path if approved, unauthorized document access denied |
| 4 | actual profile-derived analysis, insufficient-data state, evidence and correction, agent context isolation, malformed AI response and injection tests, budget enforcement |
| 5 | unverified employer publish denied, genuine active job visible, expired job denied, concurrent duplicate application prevented, immutable snapshots, authorized status update and withdrawal, internal notes hidden |
| 6 | privileged MFA and scoped admin actions, audited moderation, master data validation, entitlement enforcement, notification retry/dedupe, privacy request and consent revocation, scoped analytics |
| 7 | end-to-end candidate/employer/admin journeys, security scans and threat tests, production config, backup restoration, monitoring/rollback drill, legal/provider review and owner release approval |
Performance targets, load model, accessibility coverage, scoring weights, retention, RPO/RTO and exact launch scope require explicit acceptance. No mock authentication, fabricated jobs or fake AI results in production. Advanced features disabled until tested. Report commands, commit SHA, results, skips and limitations; independent review before merge.
