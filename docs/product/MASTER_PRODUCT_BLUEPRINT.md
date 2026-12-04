# Master Product Blueprint
Status: architecture approved D-001–D-060; detailed implementation scope subject to owner acceptance. This is a consolidated baseline, not an exhaustive screen-level specification.
## Vision
Lifelong AI career intelligence, not a social network or generic job board. Understand → guide → improve → discover → apply → succeed → grow. Candidate-owned Digital Twin, evidence-based capabilities, contextual agents and genuine employer opportunities. UAE-first, international-ready. Independent platform with future Recruix distribution.
## Authority
Read ../DECISIONS.md first. D-060 supersedes future D-011 sequencing. Existing Figma is immutable visual reference; simulated interactions are not production requirements or completed functionality. Preserve approved visual intent. No unapproved implementation, merge or deployment. Priorities below are proposed launch boundaries, not commitments to dates.
## Module register
P0 candidate: public site/jobs, identity, verification/recovery, progressive onboarding, secure CV upload/parse/manual profile and proposed basic CV generation for manual onboarding, Digital Twin, profile strength, dashboard, career analysis, gaps, recommendations, contextual agent, job matching, manual applications/tracking, basic capability passport, privacy/settings.
P0 employer: registration, organization verification, tenant/team roles, dashboard, jobs and AI JD drafting, matching, applicants, standard pipeline, status and communication.
P0 admin/platform: privileged MFA, account/tenant/job moderation, master data, AI gateway/config/usage, free entitlements, email templates/queues, audit, basic analytics, consent, retention/deletion, security and operations.
P1: advanced CV optimization/version generation, advanced scores, auto-apply, evidence vault, assessments, interview preparation and scheduling, offers/preboarding, growth roadmap, salary/offer intelligence, consent-based discovery, hiring agent, workflows, billing/credits, acquisition studio, advanced reports, WhatsApp, Recruix integration.
P2: advanced voice/video simulation, validated adaptive assessments, career simulator/risk radar, promotion intelligence, market intelligence, learning marketplace, agent collaboration, predictive analytics, international expansion and external ecosystem.
## Related specifications
- [Feature register](FEATURE_REGISTER.md)
- [Screen traceability](SCREEN_TRACEABILITY.md)
- [Business rules](BUSINESS_RULES.md)
- ../modules/CORE_FUNCTIONAL_REQUIREMENTS.md
- ../architecture/SYSTEM_ARCHITECTURE.md
- ../security/SECURITY_RELEASE_GATES.md
- ../delivery/PRODUCTION_LAUNCH.md
## Commercial model
Free application access; candidate and employer freemium, later premium/enterprise/credits/assessments/marketplace. No paid ranking boosts or consent bypass. Exact pricing and provider costs pending.
## Open decisions
Brand/domain, server allocation, Kimi privacy and credentials, S3/SES configuration, real jobs source, legal policies, scoring weights, permission matrix, exact DB/API schemas, dependencies and final launch acceptance. No real personal data before applicable controls and provider review.

## Engineering baseline (Package 0.3)
- [Database architecture](../architecture/DATABASE_ARCHITECTURE.md)
- [API conventions](../architecture/API_CONTRACTS.md)
- [AI Gateway](../architecture/AI_GATEWAY.md)
- [Infrastructure](../architecture/INFRASTRUCTURE.md)
- [Permission matrix](../security/PERMISSION_MATRIX.md)
- [Threat model](../security/THREAT_MODEL.md)
- [Acceptance criteria](../delivery/ACCEPTANCE_CRITERIA.md)
- [Candidate lifecycle](../modules/CANDIDATE_LIFECYCLE.md)
- [Employer recruitment](../modules/EMPLOYER_RECRUITMENT.md)
- [Platform operations](../modules/PLATFORM_OPERATIONS.md)
These are proposed engineering baselines, not authorization to implement. Exact contracts and scope require package approval.
