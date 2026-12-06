# Public launch preparation

This branch replaces the invite-only plan. It is the first increment of the public-launch work.

| Document | Contents |
|---|---|
| [LAUNCH_CHECKLIST.md](LAUNCH_CHECKLIST.md) | Every launch item by journey; remaining Package 6 work classified; CV and AI readiness; Package 7 and production checklists; open decisions |
| [FIGMA_PARITY.md](FIGMA_PARITY.md) | Each launch-critical Figma screen mapped to its route and state; differences and deliberate deviations |
| [PUBLIC_JOURNEYS.md](PUBLIC_JOURNEYS.md) | Anonymous job browsing and keeping the job through registration (implemented); acceptance tests |
| [ONBOARDING_PROFILE_PARITY.md](ONBOARDING_PROFILE_PARITY.md) | Onboarding and Career Profile parity checkpoint |
| [EMPLOYER_ADMIN_PARITY.md](EMPLOYER_ADMIN_PARITY.md) | Employer jobs and applicants, Super Admin verification and moderation parity checkpoint; missing behaviour E1, M-E1 to M-E5 |
| [EMPLOYER_SIGNUP.md](EMPLOYER_SIGNUP.md) | Employer self-signup and organization verification requests (LP-6): flow, rules, API contract, migrations, tests, open decisions DEC-L-22 to DEC-L-28 |
| [PROPOSALS.md](PROPOSALS.md) | LP-1 to LP-8: entitlements, notifications, retention, abuse reports, operations reporting, employer signup, job requirements, Arabic PDF. Each awaits a decision |

Screenshots: `../screenshots/launch/` (`figma-`, `before-` and `after-` prefixes; desktop 1440×900 and mobile 390×844).

## Changed behaviour on this branch

**Backend:**
- `GET /api/v1/jobs` and `GET /api/v1/jobs/<id>` accept visitors while `PUBLIC_JOBS_ENABLED` is on. It is off by default in staging and production.
- New `GET /api/v1/jobs/public-status`.
- `POST /api/v1/auth/register` accepts an optional `job` UUID.
- Verification emails may carry `next=/career/opportunities/<uuid>`.
- New throttle scope `jobs_read_anon`.
- No migrations.

**Frontend:**
- Public `/jobs` pages.
- Authentication split layout.
- Career Home hero and strength ring.
- Opportunities grid and two-column job detail.
- Applications tracker.
- Shared status badge: fixes the mislabelled statuses.

**Configuration:** `PUBLIC_JOBS_ENABLED=false` added to `infrastructure/staging/backend.env.example`.
