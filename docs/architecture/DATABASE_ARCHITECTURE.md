# Database architecture — proposed engineering baseline
D-021,023,028–059. PostgreSQL/pgvector. Logical entities below are proposals, not migrations or finalized physical schemas.
| Domain | Entities | Ownership |
|---|---|---|
| Identity | User, EmailVerification, RecoveryToken, Session, MFAFactor | user/security |
| Tenancy | Organization, Membership, Role, Permission, VerificationCase | tenant |
| Candidate | Profile, Experience, Education, SkillClaim, Language, Credential, Preference, OnboardingProgress | candidate |
| Documents | Document, DocumentVersion, ExtractionJob, ExtractionDraft | candidate or authorized tenant |
| Jobs | Job, JobVersion, Requirement, Publication | tenant |
| Applications | Application, SubmissionSnapshot, StageEvent, InternalNote | tenant with candidate-scoped access |
| AI | Task, PromptVersion, ProviderConfig, UsageEvent, AnalysisResult, Conversation | scoped user/tenant or platform |
| Governance | ConsentGrant, AuditEvent, AbuseReport, PrivacyRequest, RetentionPolicy | scoped subject/platform |
| Operations | Entitlement, OutboxEvent, Notification, MasterDataTerm, AnalyticsEvent | scoped tenant/user/platform |
Use stable opaque IDs, foreign keys, UTC timestamps, decimal money and ISO currency. Unique normalized email and tenant membership; application uniqueness policy proposed one active submission per candidate/job, exact reapplication rule pending. Atomic transitions and outbox writes; idempotency for retried jobs. Immutable submitted snapshots and append-only security events with restricted access. No plaintext tokens or provider keys. Private object keys not public URLs. Vector rows carry owner, source, version and deletion metadata. RLS where appropriate, application authorization mandatory regardless. Migration tests and restore tests; no destructive migration without reviewed plan. Retention and deletion propagate to objects, vectors, caches and backups according to approved policy.
Exact columns, indexes, RLS policies, deletion semantics, identity model and migration order require Package 2/3/5 contracts. Do not implement from this logical inventory alone.
