# Employer self-signup and organization verification requests (LP-6, DEC-L-8)

Prepared 2026-12-06 on `claude/employer-self-signup`, from `main` at `2148690` (the PR #23 merge). Implements LP-6 as instructed by the owner for this checkpoint.

**The owner's instruction settles these parts of DEC-L-8:**
- **Fields:** company website, trade licence number and business contact.
- **Document upload:** deferred to a separate owner decision.

**Status:** implemented and in review. Not merged, not deployed.

**Switch:** the new `PUBLIC_EMPLOYER_REGISTRATION_ENABLED`.
- Off by default in staging and production.
- On by default in development and test, like the candidate switch (D-062).

## Flow

1. **Register.** A visitor opens `/employer/register` and enters their name, work email and organization name.
   - The backend creates only an account with no password, plus a pending signup record.
   - It queues an activation email through the existing outbox.
   - **No organization or membership exists yet.**
2. **Activate.** The mailbox owner opens `/employer/activate?uid=…&token=…&signup=…` and chooses a password. In one transaction, under the account row lock, the backend:
   - sets the password and marks the email verified;
   - creates a **new, unverified** organization;
   - makes the person its **owner**;
   - closes the signup;
   - revokes any sessions;
   - audits each step.
3. **Sign in and MFA.** The person signs in. The existing rules (D-063) require MFA enrollment before the employer area opens, because an active membership makes the account privileged. After MFA they land on `/employer/verification`.
4. **Draft while waiting.** Unverified organizations may draft jobs (5A, D-044). Publishing is still refused with `organization_unverified`. **The publish gate is unchanged.**
5. **Request verification.** An owner or admin sends the business details from `/employer/verification`.
6. **Review.** The request appears first in `/admin/organizations`, under *Verification requests awaiting review*.
   - Only administrators with `verify_employers`, MFA and the existing audit controls can review it.
   - **Verify** uses the existing verification action: the organization becomes verified and the request is approved.
   - **Decline** closes the request. The organization stays unverified and may send a new request.
7. **Publish.** Once verified, the owner can publish.

## Rules

| Rule | How |
|---|---|
| Mailbox verification before employer access | The organization and membership are created only by the activation link. Before that, the account has no password, cannot sign in and has no privilege. |
| MFA before the employer area | The existing D-063 rules; nothing new. `IsEmployer` refuses with `mfa_required` until MFA is verified. |
| A domain or matching name never grants membership | Signup never reads existing organizations by name, slug or email domain. Activation always creates a new organization with a random slug suffix. A test registers with an existing organization's exact name and a colleague's domain: the result is a second organization and no membership in the first. |
| Existing accounts and roles are preserved | A **verified** account is never changed. It gets an *employer registration with your email* notice and the response is identical (`202`). A **provisioned account whose invitation is not complete** gets the same notice; it activates only by invitation. An **unverified, unprivileged** account, for example a candidate who never verified, may activate. It keeps `is_candidate` and gains the owner membership. |
| Duplicate requests | A new request supersedes the pending one; only the latest link activates. A partial unique constraint allows one pending signup per account. The worker skips a superseded message, so only the latest link is ever emailed when both are still queued. |
| Concurrent requests | Simultaneous signups for one new address: the second insert fails on the email unique constraint and gets the same `202`. One account and one pending signup result. A double-submitted link: the account row lock serializes the two requests. The first completes; the token is then invalid for the second (it is bound to the password hash), giving exactly one organization. Both cases are tested with real transactions. |
| Single-use, expiring links | `EmployerActivationTokens` uses Django's `PasswordResetTokenGenerator` with its own salt and the 24-hour verification lifetime. The outbox stores only the token's SHA-256 digest; the link is rebuilt and checked at send time, as for every existing link. |
| Each link activates only its own signup | The token signs the signup ID along with the account state, at issuance (`send_employer_activation`), at outbox rendering and at activation (`for_signup(id)`). A superseded link's token never activates the replacement signup, even when both were requested in the same second and the account state is identical. The unbound generator refuses to make or check a token. Expiry, single use and the account rules are unchanged. |
| No enumeration | Register always answers `202 {"status": "activation_sent"}`. Activate answers `invalid_token` for every invalid or used link, account, or signup. A password-policy failure is reported only after a valid token, and does not use the link. |
| Throttles | `employer_register_ip` 10/hour and `employer_register_email` 3/hour (new). Activation uses the existing `verify_ip` 30/hour. |
| Names | Organization and person names reject control characters and web addresses (`://`, `www.`), because they appear in emails and admin screens. |
| Switch | `PUBLIC_EMPLOYER_REGISTRATION_ENABLED` is checked before CSRF, throttling and validation. When closed: register and activate answer `403 registration_closed`; `/employer/register` and `/employer/activate` are 404 (fail closed); `/auth/employer/registration` reports `{"open": false}`. It is independent of `PUBLIC_REGISTRATION_ENABLED`. |

## API contract (`/api/v1`)

| Method and path | Who | Body | Response |
|---|---|---|---|
| `GET /auth/employer/registration` | Anyone | None | `{"open": bool}` |
| `POST /auth/employer/register` | Anyone, while open | `{full_name, email, organization_name}`. Unknown fields are refused. | `202 {"status": "activation_sent"}` |
| `POST /auth/employer/activate` | Holder of the link, while open | `{uid, token, signup, password}` | `200 {"status": "activated", "organization": {"name"}}`, or `400 invalid_token`, or `400 invalid_request` (password policy) |
| `GET /organization/verification` | Any active member, MFA verified | None | `{verification_status, verified_at, request, permissions: {submit}}` |
| `POST /organization/verification` | Owner or admin, MFA verified | `{website, trade_licence_number, contact_name, contact_email, contact_phone}` | `201` with the same shape as `GET`. `403 permission_denied` for other roles. `409 conflict` while a request is pending. `409 invalid_transition` when already verified. |
| `GET /admin/organizations` | Platform admin, MFA verified (unchanged) | None | Now includes `pending_requests` (a count) and, per row, `verification_request` (the latest). Full details go only to holders of `verify_employers`; others see `{id, state, submitted_at}`. Rows with a pending request come first, so the 200-row cap never hides one. |
| `POST /admin/organizations/<id>/verification` | `verify_employers`, MFA (unchanged) | `{"action": "verify" \| "revoke" \| "decline", "request_id": uuid \| null}` | See *Admin decisions* below. The response row includes `verification_request`. |

**Admin decisions.** Verify and decline answer exactly the request shown in the administrator's confirmation dialog.

- `request_id` is checked under the existing organization lock, which request submission also takes.
- `decline` requires `request_id`, the pending request it closes.
- `verify` with `request_id` approves that pending request and verifies the organization.
- `verify` with `request_id` omitted or `null` is a manual verification. It is allowed only while the organization has **no** pending request, so it can never approve a request the administrator has not seen.
- `revoke` takes no `request_id`; sending one is `400 invalid_request`.
- Errors:
  - `409 stale_request`: the named request is missing, closed or replaced, or a request is now pending for a manual verification. Nothing changes and nothing is audited. The admin screen shows the message and reloads the list, so the next decision names the current request.
  - `409 invalid_transition`: already verified (verify) or not verified (revoke), as before.
  - `400 invalid_request`: `decline` without `request_id`, a malformed ID, or `revoke` with one.

**Request fields:**
- `website`: http or https, up to 200 characters.
- `trade_licence_number`: letters, digits, spaces, `./-`, up to 64 characters.
- `contact_name`: plain text, up to 150 characters.
- `contact_email`: a valid email address.
- `contact_phone`: `+`, digits, spaces, `()-`, 6 to 31 characters.

**Emails** (new outbox kinds):
- `employer_activation`: a link to `/employer/activate` that names the organization. Skipped if the signup is no longer pending, the account changed, or the link expired.
- `employer_account_exists`: a notice with no link; nothing was created.

**Audit events:**
- New events:
  - `employer.signup_requested`;
  - `organization.verification_requested`;
  - `organization.verification_request_declined`.
- Existing events gain `"source": "employer_signup"`: `email.verified`, `organization.created` and `membership.created` (with role `owner`).
- `organization.verified` gains a `request_id` when it approves a request.
- New allow-listed metadata key: `request_id`. Website, licence number and contact details are never audited.

## Migrations

| Migration | Change |
|---|---|
| `tenancy.0003_employer_signup` | New `EmployerSignup` table. One pending signup per account (partial unique). An organization is set only when activated (check constraint). New `VerificationRequest` table. One pending request per organization (partial unique). Reviewer and time are set only when closed (check constraint). Index on `(state, submitted_at)`. |
| `notifications.0002_employer_signup` | Adds the two email kinds to `EmailMessage.kind` choices. This changes choices only; no data migration. |

Both are additive. Existing organizations, memberships, accounts and emails are untouched. Rolling back the code leaves the two new tables unused.

**Configuration:** `PUBLIC_EMPLOYER_REGISTRATION_ENABLED=false` was added to `infrastructure/staging/backend.env.example`.

## Frontend

- **Route group:** the employer workspace moved into the `app/employer/(workspace)/` route group. URLs are unchanged. This lets `app/employer/(signup)/register` and `app/employer/(signup)/activate` use the public frame without a session.
- **Route guard:** `proxy.ts` lets only those two exact paths through without a session cookie. A unit test covers `/employer/registered` and the workspace routes, which still redirect to sign-in.
- **New page:** `/employer/verification`, with a navigation item (*Organization → Verification*). It shows, depending on the state:
  - verified;
  - a request waiting for review;
  - the form, pre-filled after a decline;
  - *ask an owner or admin* for other roles.

  The job list's *not verified* notice links to it.
- **Admin:** `/admin/organizations` has a *Verification requests awaiting review* section, with request cards, *Approve and verify* and *Decline*, both confirmed in a dialog. Each row with a pending request shows a *Request waiting* badge. Administrators without the permission see only a count. The applicant's website is shown as text, never as a link.

## Test evidence (local, this branch)

| Check | Result |
|---|---|
| Backend `ruff check`, `ruff format --check`, `manage.py check`, `makemigrations --check` | pass |
| New backend tests: `apps/tenancy/tests/test_employer_signup.py`, 40 tests | pass. Review fixes: a superseded token cannot activate the replacement signup, also within the same second; the unbound generator refuses; an outbox message renders only for its own signup; a stale decision on request A leaves replacement B and the organization unchanged (verify and decline); a manual verify cannot approve a request submitted after the dialog opened; manual verify without a request still works; a missing request is refused; `decline` must name a request and `revoke` must not. Coverage: closed gate; signup creates nothing before activation; activation, MFA and the employer area; single use; password policy does not use the link; tampering; repeat signup supersedes; a superseded request is never emailed; verified account unchanged; existing owner unchanged; pending invitation not replaced; unverified candidate keeps its role; account that became privileged; domain or name never joins; validation; per-address throttle; case-insensitive email; concurrent signups; double-submitted link; verification request permissions, validation and conflicts; admin queue ordering and details; verify approves; decline; unauthorized review (no grant, employer, no MFA); signup → draft → request → verify → publish |
| `apps/core/tests/test_env.py` | 3 new switch tests |
| Full backend suite (`manage.py test --parallel 1`) | 652 tests; 648 pass. The 4 failures are the real-ClamAV tests (`RealClamdTests`, `ScanTests.test_rescan_after_recovery_reaches_clean`, `RealPipelineTests`): the local stand-in scanner does not detect EICAR. CI runs real ClamAV. They do not touch this change. |
| Frontend format, lint, typecheck | pass |
| Frontend unit tests | 42 files, 457 tests. New: employer signup forms, the verification page, the admin request queue (decline, approve, view only), `proxy` |
| Mocked e2e, desktop and mobile Chromium, without `@visual` | 244 passed, 6 skipped |
| Full-stack (staging build, Django, PostgreSQL 16, Celery with beat) | The whole suite in one run: 26 passed. `employer-signup` is new: retry supersedes, activation, MFA, draft refused, request, unauthorized review, approval, publish, and axe on 4 pages. |
| Staging build and `verify:studio-excluded` | OK |

Not run locally: Firefox, WebKit and visual baselines (CI). No screenshots were taken for this checkpoint.

## Unresolved decisions (owner)

| ID | Question | What this branch does |
|---|---|---|
| DEC-L-22 | How should a person with an existing **verified** account, for example a candidate, register an organization? | Refused with an email notice; nothing is created. An "add an organization to my account" flow, through sign-in and MFA, is proposed for later. |
| DEC-L-23 | Should a declined request carry a reason shown to the employer? | No reason is stored or shown. The employer sees *not approved* and may send a new request. |
| DEC-L-24 | Trade licence document upload: a new private file type, with scanning and retention | Not built (owner instruction). Reviewers check the number by hand. |
| DEC-L-25 | Abuse controls beyond throttles: CAPTCHA, disposable-domain checks, a limit on organizations per person | Throttles only: 10 an hour per IP and 3 an hour per address. |
| DEC-L-26 | Retention of signups and accounts never activated | Kept; no purge job (LP-3, IMP-063). |
| DEC-L-27 | Should the verification request be editable or withdrawable while pending? | No: one pending request. It is replaced only through a decline. |
| DEC-L-28 | Opening the switch in staging or production | Off. Needs separate owner approval with the public employer launch, together with live email (D-061) and the proxy client-IP setting (IMP-083). |

**Shared sign-in limit in the full-stack suite.** The whole suite signs in from one address, so all specs share the per-IP sign-in limit (`login_ip`, 30 an hour). The first CI run of this branch went over it: `privileged` and `public-journey` got `429` on `/auth/login`. `employer-signup` needs two sign-ins (owner and administrator), so it now clears only the sign-in counters first, with `resetSignInLimit()` in `e2e-fullstack/support.ts`. Throttling is unchanged in the product, and backend tests still cover it.

## Limitations

- Employers still cannot invite team members themselves; `provision_member` remains the way to add members.
- The 24-hour activation link reuses the verification lifetime.
- The email copy is plain text in English only, like the existing emails.
- Organization names need not be unique: two companies may share a name. The slug carries a random suffix.
- Closing the switch makes outstanding activation links unusable until it reopens. They can still expire.
