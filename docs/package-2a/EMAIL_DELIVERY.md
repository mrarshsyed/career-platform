# Transactional email delivery (Package 2A)

**Decision:** AWS SES is the selected transactional email provider (D-061).

**Not authorized yet:** provider configuration and live sending. Both need a separate deployment approval. Until then, no deployed environment sends email.

## What the backend sends

| Email | Trigger | Link | Lifetime | Single-use |
|---|---|---|---|---|
| Verification (candidates) | Registration; resend; a recovery request for an unverified candidate | `{FRONTEND_BASE_URL}/verify-email?uid=…&token=…`; the recipient chooses their password there | 24 h | Yes |
| Password recovery | Recovery request for a verified, active account | `{FRONTEND_BASE_URL}/password-reset/confirm?uid=…&token=…` | 1 h | Yes |
| Invitation (provisioned employer and admin accounts) | Provisioning commands; `resend_invitation` | `{FRONTEND_BASE_URL}/password-reset/confirm?uid=…&token=…` | 72 h | Yes |
| Account already exists | Registration with an address that already has an activated or privileged account | None (points to recovery) | n/a | n/a |

- Django sends through its SMTP backend in staging and production. The settings are `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_HOST_USER`, `EMAIL_HOST_PASSWORD`, `EMAIL_USE_TLS` and `DEFAULT_FROM_EMAIL`, all from the environment.
- The SES SMTP interface fits these settings without code changes. Using the SES API instead, for example to read delivery events, would be a later change.
- Sending is synchronous until the Package 2B outbox exists.

## Staging delivery checks (to run after configuration is approved)

Run each with a synthetic test mailbox the team controls. Record the date, the commit SHA, the request ID and the result. Never record a token, link or password.

**Prerequisites**
1. Sending identity verified for the staging `DEFAULT_FROM_EMAIL` domain, with SPF and DKIM aligned and a DMARC policy published. SES account out of the sandbox, or every test recipient verified.
2. SMTP credentials supplied through the deployment secret store only (never committed, never logged). The backend starts in staging with `EMAIL_HOST` and `DEFAULT_FROM_EMAIL` set; startup validation enforces this.
3. `FRONTEND_BASE_URL` is the staging `https://` origin, so links point at staging.

**Verification email** (registration is closed by default, D-062: either open it temporarily with owner approval, or use the resend path for an account registered while it was open)
1. The email arrives within 2 minutes, passes SPF, DKIM and DMARC (check the received headers), and lands outside spam for the main test mailbox providers.
2. The link opens the staging `/verify-email` page. Setting a password verifies the account, and signing in works.
3. Reusing the link shows the invalid-link message. A link older than 24 hours is refused.

**Recovery email**
1. A request for a verified account delivers one email. A request for an unknown address delivers nothing and gets the identical response.
2. The link sets a new password. Every existing session is signed out. Reuse and links older than 1 hour fail.

**Invitation email**
1. `provision_member` (or `provision_organization` or `provision_platform_admin`) for a new test address delivers one invitation.
2. Completing it allows sign-in and leads straight to MFA enrollment. Reuse fails, and `resend_invitation` invalidates the previous link.

**Operational**
1. Bounces and complaints from the SES configuration set reach the operations mailbox or are logged. Suppression-list behaviour is confirmed.
2. Backend logs show the request ID for each send and contain no link, token or address beyond what the redaction rules allow.
3. Sending limits (SES quota and the application rate limits in `IDENTITY_AND_SESSIONS.md`) are recorded.

These checks are not run in this package: no staging environment or provider configuration exists yet (Package 7).
