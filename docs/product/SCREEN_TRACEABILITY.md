# Figma screen traceability
Source: ../SCREEN_INVENTORY.md (original route inventory). Proposed mapping, not permission to remove screens. Preserve visual reference; production routes follow D-001. Advanced screens remain inaccessible or explicitly unavailable until implemented. No fake functionality.
| Reference route or group | Package/domain | Proposed priority |
|---|---|---|
| /candidate landing | 1 | P0 |
| /candidate/signup, signin, verify; missing recovery | 2–3 | P0 |
| /candidate/onboarding, profile, profile/edit | 3 | P0 |
| /candidate/home, intelligence, assistant | 4 | P0 core; advanced scores P1 |
| /candidate/opportunities, opportunities/:id, apply, applications | 5 | P0 |
| /candidate/ai-apply | 5 | P1 |
| /candidate/interview | 4–5 | P1 text/scheduling; P2 voice/video |
| /candidate/inbox, notifications, settings | 3–6 | P0 core; advanced inbox P1 |
| /candidate/skills, grow | 4 | P0 gaps/passport; P1 assessments/learning/salary; P2 simulator/risk |
| /candidate/resume | 3–4 | P0 basic generation proposed; P1 optimization |
| /candidate/career-evidence, offer-analyzer | 4 | P1 |
| /candidate/ai-trust | 4–6 | P0 permissions/audit; advanced P1 |
| /candidate/growth-mode, promotion | 4 | P1 growth; P2 promotion |
| /, /dashboard, /organizations, /organizations/:id | 6 | P0 core; advanced billing/branding P1 |
| /user-management, /users, /roles, /activity | 2–6 | P0 core; alias reconciliation pending |
| /candidates | 5–6 | P0 applicants/admin; P1 discovery/comparison |
| /jobs, /jobs/:id, /jobs/create | 5 | P0 core; advanced wizard tabs P1 |
| /brand-kit, /components | 1 | Internal only; design studio excluded staging/production |
| /recruiters, /ai-insights, /analytics, /assessments, /reports, /settings | 6 | P0 necessary admin functions; advanced P1; original placeholders not implemented |
| Unknown routes | 1–7 | P0 real 404/denied states |
Missing screens: recovery/MFA, employer signup/shell, real CV upload/versioning, pipeline, interview/calendar, offer, assessment taking, learning detail, compose/reply, billing. Map to respective feature register entries. Detailed route/subscreen acceptance and intentional deviations require package review.
