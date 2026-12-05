# Permission baseline — proposed
Default deny; role plus resource ownership, membership, job assignment, consent and entitlement. Platform support is not unrestricted access.
| Action | Candidate | Employer owner/admin | Assigned recruiter | Hiring manager/interviewer | Platform admin |
|---|---|---|---|---|---|
| Edit candidate profile | own | no | no | no | no by default |
| Read submitted CV | own | authorized tenant/job | assigned job | assigned evaluation, minimum necessary | exceptional audited grant |
| Browse private profile | own | consent-scoped discovery later | consent-scoped later | no by default | no by default |
| Draft job | no | tenant | assigned scope | proposed delegated scope | no by default |
| Publish job | no | verified tenant, authorized | delegated verified scope | no by default | moderation only |
| Submit/withdraw application | own | no | no | no | no |
| Change recruitment stage | no | authorized tenant/job | assigned job | delegated evaluation only | no by default |
| Read internal notes | no | authorized job | assigned job | assigned evaluation scope | exceptional audited grant |
| Manage tenant members | no | authorized tenant | no by default | no | restricted platform operation |
| Verify employer/moderate job | no | no | no | no | designated trust role + MFA (verify/revoke implemented in 6A: `verify_employers` grant + MFA; job moderation holds implemented in 6D: `moderate_jobs` grant + MFA) |
| Manage occupation/skill master data | no | no | no | no | designated catalogue curator + MFA (implemented in 6B: `manage_catalogue` grant + MFA) |
| Configure AI/provider | no | tenant limits later | no | no | designated AI admin + MFA (emergency switch, platform and candidate token budgets and usage implemented in 6C: `manage_ai` grant + MFA; provider configuration stays in the deployment) |
| Read private agent history | own | no | no | no | no by default |
**Implemented so far (Package 6A):** verifying or revoking an employer needs an active platform admin, MFA in the session and an explicit `verify_employers` grant given and removed only by operator commands (`docs/package-6a/PROVISIONING.md`); being a platform admin alone is not enough. While an organization is not verified, its owners' and admins' applicant access (list, read, status, notes) is paused (`403 organization_unverified`); candidates keep reading and withdrawing their own applications. Job moderation is not implemented (see Package 6D below).
**Implemented (Package 6B):** creating, editing, approving and retiring occupations, skills and their links, and reading draft and retired catalogue records, need an active platform admin, MFA in the session and an explicit `manage_catalogue` grant (operator commands only, `docs/package-6b/PROVISIONING.md`); `verify_employers` does not imply it. The catalogue holds no candidate data.
**Implemented (Package 6C):** reading AI usage and gateway state, turning the AI emergency switch on or off, and changing the platform and candidate monthly token budgets need an active platform admin, MFA in the session and an explicit `manage_ai` grant (operator commands only, `docs/package-6c/PROVISIONING.md`); neither other grant implies it. The screen cannot enable a gateway the deployment configuration disables, and shows no prompts, CV text, answers or credentials.
**Implemented (Package 6D):** listing published and held jobs, reading a job's moderation detail and history, and placing or lifting a moderation hold need an active platform admin, MFA in the session and an explicit `moderate_jobs` grant (operator commands only, `docs/package-6d/PROVISIONING.md`); no other grant implies it. Writes recheck the grant under the admin's row lock. A held job is invisible to candidates through the shared visibility rule; employers see that their job is held but not the reason or the moderator; candidates see nothing about moderation.
Separate finance, viewer, approver and support roles; exact grants pending. No self-escalation, cross-tenant access or privilege inheritance from payment. Support grants time-limited, purpose-bound, audited and approved. Test positive and negative cases for every implemented action, including background tasks and object storage. Human approval for consequential agent actions. This matrix is not a final RBAC contract.
