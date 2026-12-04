# Current roadmap (D-060)
The integrated packages in [PRODUCTION_LAUNCH.md](delivery/PRODUCTION_LAUNCH.md) supersede future D-011 sequencing. Milestones 1.1–1.3 remain completed and merged. The following original roadmap is retained for historical traceability; its frontend-only restriction no longer applies to future approved packages. No implementation authorized by this documentation update.

# Roadmap
Status: frontend migration sequence approved under D-011; execution requires separate authorization. Later product phases remain proposed.
0.1 Figma import/audit submitted (PR #1); 0.2 independent review pending completion; 0.3 product knowledge and 0.4 governance documented in draft PR #2. These are prerequisites. The previously proposed 0.5–0.9 migration sequence is superseded by the following approved sequence:

| Milestone | Deliverable |
|---|---|
| 1.1 | Next.js project foundation (merged, PR #3) |
| 1.2 | Testing and CI infrastructure (merged, PR #4) |
| 1.3 | Design tokens and brand foundations (D-012–D-019; implemented, in review) |
| 1.4 | Shared UI component library (extends the Design System Studio, D-018) |
| 1.5 | Application layouts and navigation |
| 1.6 | Mock providers and development controls |
| 1.7 | Public website |
| 1.8 | Candidate registration and onboarding |
| 1.9 | Candidate Career Command Center |
| 1.10 | Candidate profile and Digital Twin |
| 1.11 | Opportunities and applications |
| 1.12 | Career growth and AI interfaces |
| 1.13 | Super Admin application |
| 1.14 | Employer application screens available in Figma |
| 1.15 | Complete frontend regression testing |
| 1.16 | Staging deployment and acceptance |

Each milestone may be subdivided. No backend introduced during migration. Preserve approved screens; reconcile complete screen inventory against milestone specifications before porting. No new functionality implied by milestone titles.
Subsequent phases, subject to owner discovery and architecture approval: identity/tenancy/security, admin, candidate registration/onboarding, CV parsing and Digital Twin, Career Home/profile, employer and jobs/public SEO, matching, applications, AI Apply, assessments, interviews, Grow, Career Agent, monetization and controlled launch. Private beta scope to be defined before implementation.
Current authorization: documentation and review only. Next engineering task must have approved requirements, file scope, acceptance tests and explicit exclusions.