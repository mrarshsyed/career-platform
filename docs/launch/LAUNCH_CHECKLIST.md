# Public launch checklist

Prepared 2026-12-05. Base: `main` at `8b79453` (Package 6D merge, verified as an ancestor of this branch). This replaces the invite-only plan; deployment stays manual.

**Legend:**
- ✅ **implemented** (merged, or on this branch where noted);
- 🟡 **required before public launch** (not done);
- 🔵 **awaiting owner decision** (proposal ready);
- ⛔ **outside this launch**.

Nothing here authorizes deployment, live providers, live email, real candidate data or opening registration.

## 1. Journeys

### Candidate

| Step | Status | Evidence / gap |
|---|---|---|
| Landing | ✅ | Package 1; *In development* badge while closed |
| Browse jobs anonymously | ✅ *this branch* | `/jobs`, `PUBLIC_JOBS_ENABLED` (off when deployed). [PUBLIC_JOURNEYS.md](PUBLIC_JOURNEYS.md) |
| Sign up, verify email, sign in, recover | ✅ | Package 2A; layout aligned on this branch. Live SES 🟡 (approval) |
| Keep the viewed job through sign-up, verification and sign-in | ✅ *this branch* | PJ6, PJ-E2E |
| Onboarding: manual or CV | ✅ code, 🟡 real files | Package 3. Real files blocked by parser isolation (IMP-081) and ClamAV updates (IMP-082) |
| Candidate review of extracted facts | ✅ | Package 3: draft, accept or reject per item |
| Career Home, analysis, agent | ✅ | Package 4. Career paths use the synthetic role fixture; production gate IMP-086 stays |
| Profile | ✅ | Figma structure aligned; missing Figma fields M-1 to M-9 await decisions ([ONBOARDING_PROFILE_PARITY.md](ONBOARDING_PROFILE_PARITY.md)) |
| Job detail with per-condition comparison | ✅ | 5B; layout aligned on this branch |
| Apply: review the snapshot, consent, submit | ✅ | 5B (revision-bound) |
| Verified candidate required to apply | ✅ | `IsCareerCandidate` on preview and submit; visitors `401` (PJ4) |
| My Applications: status, withdrawal | ✅ | 5B and 5C; tracker on this branch; status-label defect fixed |
| Notifications on application updates | 🔵 | LP-2 |
| Data export, deletion, consent revocation | 🔵 then 🟡 | LP-3 (retention periods need approval first) |

### Employer

| Step | Status | Evidence / gap |
|---|---|---|
| Employer self-signup | ✅ *in review* | LP-6: `/employer/register`, activation link, MFA; behind `PUBLIC_EMPLOYER_REGISTRATION_ENABLED` (off when deployed). [EMPLOYER_SIGNUP.md](EMPLOYER_SIGNUP.md) |
| Organization verification request | ✅ *in review* | LP-6: website, trade licence number, business contact; reviewed in `/admin/organizations` (verify or decline). Document upload: DEC-L-24 |
| Draft jobs while unverified | ✅ | 5A test J1 |
| Publish only when authorized, verified and active | ✅ | 5A (owners and admins; organization share lock) |
| Public visibility excludes draft, closed, expired, held, unverified and inactive | ✅ | `Job.objects.visible()`; PJ1 for visitors |
| Applicant review, status, notes | ✅ | 5C; recruiters wait for job assignments (IMP-095) |
| Internal notes never in candidate or public responses | ✅ | 5C tests; PJ2 for visitors |
| Free-tier limits | 🔵 | LP-1 |

### Admin

| Step | Status | Evidence / gap |
|---|---|---|
| Organization verification | ✅ | 6A (`verify_employers` + MFA) |
| Job moderation hold and lift | ✅ | 6D (`moderate_jobs` + MFA) |
| Catalogue | ✅ | 6B; production content 🔵 (DEC-L-10) |
| AI controls | ✅ | 6C |
| Abuse reports queue | 🔵 | LP-4 |
| Operations dashboard | 🔵 | LP-5 |
| Grants | ✅ operator commands only | No UI by design (DEC-6A-2) |

## 2. Figma parity

See [FIGMA_PARITY.md](FIGMA_PARITY.md).

- **This pass:** authentication pages, Career Home top, Opportunities list, job detail, My Applications and the new public job pages.
- **Next:** onboarding, profile, employer screens, admin screens.
- **Recorded:** deliberate deviations, mainly the absence of invented metrics or scores, and stages that do not exist.

## 3. Remaining Package 6 work, classified

| Roadmap item | Classification | Notes |
|---|---|---|
| Super Admin permissions | ✅ | 6A grant model, reused by 6B–6D |
| Employer verification | ✅ | 6A |
| Master data | ✅ | 6B |
| AI controls and usage | ✅ | 6C |
| Job moderation | ✅ | 6D. Employer notification and appeal 🔵 (IMP-106) |
| Free-tier entitlements | 🔵 | LP-1. Applying stays free; billing ⛔ |
| Transactional email: account emails | ✅ code, 🟡 live SES verification | Retry, lease, expiry, superseded states tested. No cross-kind dedupe (by design). Bounce handling 🟡 |
| Transactional email: application updates | 🔵 | LP-2 day-one table |
| Privacy: access, export, deletion, revocation | 🔵 periods, then 🟡 | LP-3 |
| Retention purge jobs | 🔵 | Only after approved periods (IMP-063, IMP-093) |
| Abuse reporting | 🔵 | LP-4 |
| Operational reporting | 🔵 | LP-5 |
| E1 employer signup (needed for public employer launch) | ✅ *in review* | LP-6, [EMPLOYER_SIGNUP.md](EMPLOYER_SIGNUP.md); opening it is DEC-L-28 |
| Paid plans, billing | ⛔ | Separate work |

## 4. Real CV processing and career intelligence

| Item | Status | Notes |
|---|---|---|
| Staging verification of SES, private S3 and Kimi | 🟡 needs owner approval to configure credentials | Code paths exist: SMTP to SES, S3 with SSE, AI gateway with Kimi adapter. Not exercised live. Checks are listed in `docs/package-2a/EMAIL_DELIVERY.md` and `docs/infrastructure/STAGING.md` |
| Parser isolation | 🟡 **launch blocker** | IMP-081: network namespace, read-only filesystem, separate user. Mechanism depends on the worker host (OVH allocation pending) |
| Controlled ClamAV signature updates | 🟡 **launch blocker** | IMP-082: freshclam through an egress-restricted mirror or a scheduled image rebuild |
| Manual onboarding stays available | ✅ | Package 3 |
| Candidate reviews extracted facts | ✅ | Package 3 |
| Arabic PDF | 🔵 | LP-8 (recommend English PDFs with DOCX fallback for launch) |
| Approved occupations and skills feed career guidance | 🔵 | Read interface exists (6B), not connected. Needs approved content (DEC-L-10); synthetic fixture stays out of production (IMP-086) |
| Structured job requirements for explainable matching | 🔵 | LP-7 contract; the employer form is unchanged until approved |
| Matching stays advisory and shows supporting facts | ✅ | 5B comparison shows saved facts per aspect, no score |

## 5. Package 7 release readiness (staging), not started

| Check | Status |
|---|---|
| E2E on staging: visitor → verified candidate → profile or CV review → apply → employer review → candidate sees status | 🟡. Covered locally and in CI by `public-journey`, `onboarding`, `applications` and `pipeline` full-stack specs; staging run needs deployment approval |
| E2E on staging: employer signup → admin verification → publish → public visibility → hold and lift | 🟡. Covered locally and in CI by the `employer-signup`, `jobs` and `job-moderation` full-stack specs; staging run needs deployment approval |
| Security and tenant isolation review | 🟡. Per-package tests exist; consolidated review and an external penetration test are recommended (SECURITY_RELEASE_GATES) |
| Abuse limits | ✅ throttles. 🟡 proxy client-IP header (IMP-083) before opening anonymous endpoints |
| Responsive behaviour | ✅ desktop and mobile Playwright projects in CI; launch screenshots in `docs/screenshots/launch/` |
| Performance | 🟡 no load test yet |
| Monitoring and alerting | 🟡 IMP-085 |
| Backup restoration drill | 🟡 IMP-085 |
| Rollback procedure | 🟡 per-package migration notes exist; drill needed |
| Deployment artifact verification | 🟡 required pipeline steps in SECURITY_RELEASE_GATES (IMP-038) |

## 6. Production launch checklist (owner sign-off)

- [ ] Official brand name, logo and domain (D-012); sender domain for SES (DEC-L-4).
- [ ] Legal: privacy policy, terms, cookie notice, retention periods (DEC-L-5), regional review (D-058).
- [ ] Provider review: SES, S3 and Kimi terms, data processing and retention, credentials in the deployment secret store.
- [ ] Genuine job supply: verified employers with real openings; no fabricated jobs (D-055).
- [ ] IMP-081 parser isolation and IMP-082 signature updates evidenced on the deployed worker.
- [ ] Production catalogue content approved and licensed, or career paths left gated (IMP-086).
- [ ] Monitoring, backups, restore drill, rollback drill (IMP-085).
- [ ] `PUBLIC_REGISTRATION_ENABLED` and `PUBLIC_JOBS_ENABLED` opened by the owner, in that order or together.
- [ ] Owner release approval referencing the evidence above.

## 7. Open decisions (owner)

| ID | Decision |
|---|---|
| DEC-L-1, DEC-L-2 | Free-tier limits and who can override them (LP-1) |
| DEC-L-3, DEC-L-4 | Day-one notifications; sender identity (LP-2) |
| DEC-L-5 | Retention periods for legal review (LP-3) |
| DEC-L-6 | Abuse reporting scope (LP-4) |
| DEC-L-7 | Operations dashboard grant and metrics (LP-5) |
| DEC-L-8 | Employer signup fields and verification evidence (LP-6). **Settled by the owner's checkpoint instruction:** website, trade licence number, business contact; upload deferred (DEC-L-24) |
| DEC-L-9, DEC-L-10 | Job requirements contract; production catalogue content and licence (LP-7) |
| DEC-L-11 | Arabic PDF at launch (LP-8) |
| DEC-L-12 | `PUBLIC_JOBS_ENABLED` as a separate switch from registration, off when deployed (implemented this way; confirm) |
| DEC-L-13 | Visitors register from a job: the verification link returns to that job (implemented; confirm) |
| DEC-L-14 | 14 px app body type (token change plus baseline re-render) (IMP-108) |
| DEC-L-15 | Profile photo at launch (recommend no) (M-1) |
| DEC-L-16 | Personal fields: keep the single full name and plain phone; do not collect nationality or date of birth; derive years of experience (M-2 to M-4) |
| DEC-L-17 | Extra experience and preference fields: employment type, achievements, skills per role, preferred salary, availability (M-5, M-6) |
| DEC-L-18 | Keep one editable profile page for launch, or build a read-only overview with tabs (M-9) |
| DEC-L-19 | Keep the single job form for launch instead of Figma's 12-step wizard (M-E1, `EMPLOYER_ADMIN_PARITY.md`) |
| DEC-L-20 | Employer list tools: job tabs, search and filters, per-job applicant counts, applicant search and filters (M-E2) |
| DEC-L-21 | Super Admin organization detail, search and filters (M-E3); provisioning stays an operator command until employer signup (E1, DEC-L-8) |
| DEC-L-22 | Registering an organization from an existing verified account (refused with a notice today) |
| DEC-L-23 | A reason shown to the employer when a verification request is declined |
| DEC-L-24 | Trade licence document upload (new private file type) |
| DEC-L-25 | Employer signup abuse controls beyond throttles (CAPTCHA, disposable domains, organizations per person) |
| DEC-L-26 | Retention of signups and accounts never activated |
| DEC-L-27 | Editing or withdrawing a pending verification request |
| DEC-L-28 | Opening `PUBLIC_EMPLOYER_REGISTRATION_ENABLED` in staging or production |
