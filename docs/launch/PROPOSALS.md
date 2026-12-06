# Launch proposals awaiting owner decision

Nothing in this file is implemented. Each proposal states what would change, the smallest launch scope and the decision needed. IDs (LP-n) are referenced from [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) and the improvement register (IMP-109 to IMP-114).

## LP-1 Free-tier entitlements

**Today:**
- There is no entitlement model.
- Limits that exist:
  - per-account and per-IP rate limits (`REST_FRAMEWORK` throttle scopes);
  - AI token budgets: platform budget, and a per-candidate monthly budget (`AI_CANDIDATE_MONTHLY_TOKENS`, admin override in 6C);
  - CV uploads 10 per day and CV versions 30 per day.

**Proposal for launch: a free tier only, enforced by existing mechanisms plus one table of limits. No billing, no plan purchase.**

| Role | Can use (free) | Limit proposed | Enforced by |
|---|---|---|---|
| Candidate | Profile, CV upload and review, generated CVs, career analysis, Career Agent, job browsing, comparison, **applying (always free)**, withdrawal | Career Agent: current `career_agent` 20 per hour plus the candidate monthly AI budget. CV uploads: 10 per day. Generated versions: 30 per day. Applications: 30 per hour (`application_write`), no monthly cap. | Existing throttles and AI budget |
| Employer (verified organization) | Draft, publish and close jobs; applicant review; notes | Active published jobs per organization: **proposed 10**. Members: **proposed 10**. | New: count checks at publish and at member provisioning, on a per-organization override row (admin-settable) |
| Employer (unverified) | Draft jobs only (already enforced, 5A) | None | Existing |
| Platform admin | Granted tools only (6A–6D) | None | Existing grants |

**Decisions needed:**
- **DEC-L-1:** approve the free-tier table, or other numbers.
- **DEC-L-2:** per-organization overrides settable by a platform admin with a new grant, or operator command only.

**Implementation after approval:** about one day. Migration (limits table, empty by default meaning "no limit"), checks in `jobs.services.publish` and `tenancy` provisioning, `409 limit_reached`, admin read view, tests.

## LP-2 Transactional communications

**Implemented and verified in code and tests (Packages 2A, 2B):**
- an outbox with a per-message lease, retry with backoff (`EMAIL_OUTBOX_MAX_ATTEMPTS`), expiry, and a superseded state when account state changes;
- token digests instead of tokens;
- kinds: verification, account exists, password reset, invitation.

There is no deduplication key across kinds. A second registration attempt sends a new verification email by design (newest link wins), rate-limited per IP and email.

**Not verified:**
- live delivery through SES;
- bounce and complaint handling.

Both need staging SES approval (D-061).

**Proposal for day one application notifications (email only, outbox kinds added):**

| Event | Recipient | Day one? | Rationale |
|---|---|---|---|
| Application submitted | Candidate (confirmation) | **Yes** | Receipt of what was shared |
| Application submitted | Organization owners and admins | **Yes**, one email per application, no candidate data in the body (link only) | Employers otherwise miss applicants |
| Status → shortlisted | Candidate | **Yes** | Positive progress |
| Status → not selected | Candidate | **Yes**, neutral wording, no reason (DEC-5C-6) | Closure |
| Status → in review | Candidate | No (noise) | — |
| Withdrawal | Employer | No; visible in the applicant list | — |
| Organization verified or revoked | Owners | **Yes** | Needed for employer signup |
| Job placed on hold or hold lifted | Owners | Yes, without the reason (DEC-6D-8) | Needed with appeals |

- **Dedupe:** at most one message per (application, kind, status), using a unique constraint on the outbox rows.
- **Preferences:** a candidate opt-out for status emails. Account emails cannot be turned off.
- **DEC-L-3:** approve the table.
- **DEC-L-4:** sender identity and domain (with the brand decision).

## LP-3 Privacy and consent operations, retention periods

**Today:**
- profile entries can be deleted;
- consent to share the application snapshot is explicit at submission (5B);
- no export, no account deletion, no retention purge;
- no consent revocation beyond withdrawal: withdrawal does not delete the snapshot (IMP-093).

**Proposed retention periods for approval** (legal review required; UAE PDPL and GCC readiness, D-058):

| Data | Proposed retention | After expiry |
|---|---|---|
| Account and profile | While the account exists; deleted 30 days after a deletion request (grace period, cancellable) | Rows and S3 objects deleted; audit keeps IDs |
| Uploaded CV files | Until the candidate deletes them or the account is deleted | S3 object then rows (Package 3 order) |
| Extraction drafts (`data`) | 90 days after decision | `data` purged, summary kept |
| Application snapshot | Employer's retention: **proposed 24 months after the application ends** (withdrawn, not selected, or job closed); then deleted | Snapshot replaced by a tombstone |
| Internal notes | With the application | Deleted with the snapshot |
| Email outbox rows | 30 days | Deleted |
| AI ledger | 13 months (budget and audit year) | Deleted |
| Audit events | 24 months | Deleted |
| Unverified accounts | 30 days without verification | Deleted |
| Backups | 35-day rotation | Deletions re-applied on restore |

**Launch-critical operations, proposed:**
- candidate self-service export (JSON of profile, documents list, applications as shared);
- a deletion request with a 30-day grace period;
- revoking consent on an application: withdraw, then optionally ask for snapshot deletion before the retention end (reviewed by the employer or admin);
- an admin privacy request queue.

**DEC-L-5:** approve the periods for legal review. Deletion jobs are implemented only after approval.

## LP-4 Abuse reporting and handling

**Today:** job moderation holds (6D), employer verification (6A) and rate limits. No reporting by users.

**Proposed minimum:**
- a *Report this job* action for candidates and visitors, with a reason list and an optional note;
- an admin queue on `/admin/jobs` that links a report to the existing hold action;
- per-IP and per-account report rate limits;
- the reporter's identity never shown to the employer;
- audit events.

**DEC-L-6:** approve, and whether visitors may report or only signed-in candidates.

## LP-5 Basic operational reporting

**Proposed:**
- `/admin` dashboard with counts only, from PostgreSQL aggregates (D-056):
  - candidates registered and verified (7 and 30 days);
  - organizations pending verification;
  - published jobs;
  - jobs on hold;
  - applications by status;
  - email outbox failures;
  - AI usage (link to `/admin/ai`);
- no personal data on the dashboard;
- read needs a new `view_operations` grant.

**DEC-L-7:** approve the grant name and the metrics.

## LP-6 Employer self-signup and organization verification request

**Implemented, in review:** [EMPLOYER_SIGNUP.md](EMPLOYER_SIGNUP.md). The proposal below is kept as written.

**Today:** organizations exist only through `provision_organization`.

**Proposed:**
- `/employer/register`: organization name, work email, the person's name;
- email verification as for candidates, then mandatory MFA (D-063);
- the organization is created *unverified*; the employer can draft jobs (already allowed);
- a verification request form (company website, trade licence number, contact), queued for `verify_employers` admins in `/admin/organizations`;
- gated by a new `PUBLIC_EMPLOYER_REGISTRATION_ENABLED` (off when deployed).

**DEC-L-8:** approve the fields, especially whether a trade licence upload is required (that would be a new file type in private storage).

## LP-7 Structured job requirements (smallest contract for explainable matching)

**Proposal, `requirements-v1`:** an optional list on a job.

```json
{
  "requirements": [
    {
      "skill_id": "<catalogue skill UUID, approved only>",
      "level": "required" | "preferred",
      "min_years": 0-30 | null
    }
  ],
  "min_total_years": 0-40 | null,
  "education_level": "none" | "secondary" | "bachelor" | "master" | "doctorate" | null
}
```

- **Maximum** 20 skills.
- **Skills** come from the approved catalogue only (6B, `apps.catalogue.published`), with a server-side skill picker.
- **Comparison** adds a `requirements` aspect per skill: met, if the candidate's saved skill maps to the same catalogue skill (by name or alias) and the years are met when stated; not met; or not comparable.
  - It shows the saved fact used.
  - Still **no overall score**.
- **Dependencies:**
  - candidate skills are free text today, so matching uses catalogue alias lookup;
  - an unmatched skill reads *not comparable*, never *not met*.
- **DEC-L-9:** approve the contract before the employer form is expanded.
- **DEC-L-10:** approve production catalogue content and its licence (D-052). Synthetic catalogue data stays out of production (IMP-086 gate stays).

## LP-8 Arabic PDF support (launch decision)

**Today:** generated PDF CVs refuse Arabic characters with `409 unsupported_characters`, and the DOCX version is offered instead (IMP-075). CV *upload* of Arabic PDFs is not tested for extraction quality.

**Options:**
- **(a) Launch English-only PDFs with the DOCX fallback.** Document it, and test Arabic uploads with synthetic files.
- **(b) Add Noto Sans Arabic with shaping** (new dependency: a shaping library), about two to three days.

**Recommendation:** (a) for launch, (b) as the first post-launch item. This requires **DEC-L-11**.
