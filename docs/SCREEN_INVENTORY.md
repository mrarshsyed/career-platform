# Screen Inventory — Figma Design Reference

Source: `design-reference/src/app/App.tsx` (47 route definitions), checked by rendering every route in Chromium at 1440×900 and 390×844 (see `PROJECT_STATUS.md` for method).

**Legend**
- **UI** = visual design complete and renders without runtime errors.
- **Interactive** = client-side interactions work (tabs, filters, wizard steps), in memory only.
- **Simulated** = pretends to perform a backend/AI operation (timer, canned data).
- **Placeholder** = "Coming Soon" heading only.
- *Dead buttons* = `<button>` elements with no `onClick` handler, found by static analysis.

All screens use hard-coded mock data. **No screen is backed by real data, auth or AI.**

---

## A. Candidate experience (Career OS)

### A1. Public / standalone (no shell)

| Route | File (lines) | Sub-screens & content | Status | Notes |
|---|---|---|---|---|
| `/candidate` *(initial route)* | `candidate/Landing.tsx` (504) | Hero, how-it-works, feature sections, CTA cards, footer | UI, Interactive | "Admin / Recruiter →" button links to admin console. One CTA links to `#`. |
| `/candidate/signup` | `candidate/Auth.tsx` (589) | Sign-up form (name, email, password, confirm), Google/LinkedIn buttons, social-proof side panel | UI, **Simulated** | No validation; "Create account" switches to verify mode. Social buttons do nothing. |
| `/candidate/signin` | `candidate/Auth.tsx` | Email/password, show-password, forgot-password link | UI, **Simulated** | Any input → `/candidate/home`. |
| `/candidate/verify` | `candidate/Auth.tsx` | Check-your-email → verified state → continue | UI, **Simulated** | Auto-verifies after 3 s; resend is a timer. Not reachable via a link (only via sign-up flow). |
| `/candidate/onboarding` | `candidate/Onboarding.tsx` (2,403) | Entry choice (Upload CV / Build manually) → upload progress → AI processing stages → 8-step profile builder (Personal Info, Experience, Education, Skills, Languages & Certs, Preferences, Career Direction, Review) → completion | UI, Interactive, **Simulated** | No real file input; parsing is timers plus hard-coded data. Ends at `/candidate/home`. |

### A2. Authenticated (CandidateLayout: top nav Career Home · Opportunities · Applications · Grow · Career Agent; inbox, notifications, avatar menu, mobile drawer)

| Route | File (lines) | Sub-screens & content | Status | Dead buttons | Notes |
|---|---|---|---|---|---|
| `/candidate/home` | `Home.tsx` (891) | Greeting hero, Opportunities for You (with "why this matches"), Profile Strength ring, Career Strength breakdown, quick links, career timeline, links to advanced tools | UI, Interactive | 0 | Hub linking to Growth Mode, Promotion, Offer Analyzer, AI Trust, Career Evidence, Resume |
| `/candidate/opportunities` | `Opportunities.tsx` (732) | 8 categories: Best Matches, Career Growth, Stretch, Higher Salary, Leadership, Remote, Dream Roles, Saved; search; job cards | UI, Interactive | 2 | Client-side filtering only |
| `/candidate/opportunities/:id` | `OpportunityDetail.tsx` (811) | Role header, match analysis, why/benefit/risk, readiness checklist, benefits, company info, similar roles | UI | 6 | **Ignores `:id`**: always the same opportunity |
| `/candidate/apply` | `JobApply.tsx` (662) | 5-step wizard: Apply Method (AI-assisted / manual / quick) → Resume → Questions → Details → Review → success | UI, Interactive, **Simulated** | 1 | Submit is a 1.8 s timer |
| `/candidate/ai-apply` | `AIApply.tsx` (657) | AI auto-apply dashboard: weekly stats, rules (job types, work modes, salary, include/exclude tags), activity lists (applied / recommended / skipped) | UI, Interactive, **Simulated** | 3 | 20 TS errors in this file |
| `/candidate/applications` | `Applications.tsx` (1,075) | 6 tabs: Active, Applied by Me, Applied by AI, Interviews, Offers, Archived; stage tracker per application; prep checklist; funnel stats | UI, Interactive | 1 | 20 TS errors in this file |
| `/candidate/interview` | `Interview.tsx` (711) | 4 tabs: Upcoming, Preparation (6 guides), AI Practice, Past Interviews | UI, Interactive, **Simulated** (AI practice) | 8 | Overflows at 390 px |
| `/candidate/inbox` | `Inbox.tsx` (946) | Category sidebar (11: All, Recruiter, Application Updates, Interview Invitations, Opportunity Alerts, AI Recommendations, Assessment Reminders, Career Warnings, Learning, Offers, System); message list; message detail; mark-all-read / archive | UI, Interactive | 2 | **Broken at 390 px** (557 px wide). 16 unnamed icon buttons |
| `/candidate/notifications` | `Notifications.tsx` (582) | Filters (All, Applications, Opportunities, Profile, Career Insights); grouped Today / Yesterday / This week | UI, Interactive | 0 | 1 TS error |
| `/candidate/profile` | `Profile.tsx` (769) | Profile header and stats; sections: Basic Info, Work Experience, Education, Skills, Resume, Career Preferences, Certifications, Languages; activity | UI | 11 | Most section actions inert |
| `/candidate/profile/edit` | `ProfileEdit.tsx` (1,529) | 7 sections: Personal Info, Experience, Education, Skills, Languages & Certs, Career Preferences, Career Direction; save toast | UI, Interactive, **Simulated** save | 3 | 11/11 inputs unlabelled |
| `/candidate/settings` | `Settings.tsx` (1,331) | 11 sections: Account, Security (password change), Profile Visibility, Career Preferences, Job Search Status, AI Apply, Notifications, Email Preferences, Privacy, Data & Consent, Danger Zone | UI, Interactive, **Simulated** save | 7 | Password change, delete account, data export all UI only |
| `/candidate/intelligence` | `Intelligence.tsx` (428) | Career Strength radar/breakdown, career path (current → next → future), specialist vs leadership path, recommended actions | UI, **Simulated** (scores) | 1 | **No inbound link** (orphan route); superseded by Grow → Career Intelligence |
| `/candidate/skills` | `Skills.tsx` (476) | Skill categories (Engineering, DevOps, Leadership), verification states, assessments | UI, **Simulated** | 3 | **No inbound link** (orphan route); overflows at 390 px |
| `/candidate/grow` | `Grow.tsx` (1,223) | 8 tabs: Career Intelligence, Skill Intelligence (filters: all/verified/missing/growing/declining), Assessments, Capability Passport (verification levels), Learning Plan, Salary Intelligence, Career Simulator, Career Risk Radar | UI, Interactive, **Simulated** | 7 | Largest growth hub |
| `/candidate/assistant` ("Career Agent") | `Assistant.tsx` (507) | Chat thread, suggested prompts (Job Match Analysis, Resume Tips, Interview Prep, Skill Gap), typing indicator, context sidebar | UI, Interactive, **Simulated AI** | 0 | Canned responses; no `<h1>` |
| `/candidate/resume` | `ResumeIntelligence.tsx` (322) | Resume score, section feedback, ATS keywords, versions | UI, **Simulated** | 7 | Overflows at 390 px |
| `/candidate/career-evidence` | `CareerEvidence.tsx` (457) | Evidence portfolio (projects, achievements, artefacts), add-evidence form | UI, Interactive | 5 | 7 uncontrolled inputs |
| `/candidate/offer-analyzer` | `OfferAnalyzer.tsx` (504) | Offer input form, comparison, AI verdict and negotiation tips | UI, **Simulated** | 3 | 7 uncontrolled inputs |
| `/candidate/ai-trust` ("AI Control Center") | `AITrustCenter.tsx` (596) | AI permissions/toggles, explanation of AI decisions, data usage, audit trail | UI, Interactive | 8 | 13 unnamed icon buttons |
| `/candidate/growth-mode` | `GrowthMode.tsx` (257) | "Congratulations!" post-hire mode: switch from job search to growth | UI | 3 | |
| `/candidate/promotion` | `PromotionReadiness.tsx` (379) | Promotion readiness score, gaps, evidence, plan | UI, **Simulated** | 4 | All 4 buttons inert |

---

## B. Admin / recruiter experience (DashboardLayout: Sidebar + TopNav, workspace "Platform Admin")

| Route | File (lines) | Sub-screens & content | Audience | Status | Dead buttons | Notes |
|---|---|---|---|---|---|---|
| `/` | — | Redirect → `/dashboard` | — | Implemented | — | |
| `/dashboard` | `SuperAdminDashboard.tsx` (508) | Platform overview KPIs (6), AI Intelligence Center (4), AI insight panels, charts, live activity feed, quick actions, data table | Super Admin | UI, **Simulated** | 3 | Quick actions `console.log` |
| `/organizations` | `Organizations.tsx` (210) | Tenant grid, filters, Create Tenant modal, tenant detail side panel | Super Admin | UI, Interactive, **Simulated** create | 1 | |
| `/organizations/:id` | `OrganizationDetail.tsx` (1,059) | 6 tabs: Overview (KPIs, health, AI quota), Team, Jobs, Billing, Branding, AI Config | Super Admin | UI, Interactive | 19 | "Not found" state works for unknown id |
| `/user-management`, `/users` | `UserManagement.tsx` (263) | User cards, filters, Create User modal, User detail panel | Super Admin | UI, Interactive, **Simulated** create | 1 | Two routes render the same page |
| `/roles` | `RolesPermissions.tsx` (280) | Role list, permission matrix | Super Admin | UI | 5 | Read-only visual |
| `/activity` | `ActivityLogs.tsx` (24) → `ActivityLogsPanel` | Log list, search | Super Admin | UI, Interactive | 1 | |
| `/candidates` | `Candidates.tsx` (585) | Candidate Intelligence: grid/list, filters, saved filters, bulk actions bar, comparison, AI productivity panel, detail panel (multi-tab), Add Candidate modal | Recruiter/Admin | UI, Interactive, **Simulated** (parse, actions) | 2 | 10/10 filter inputs unlabelled; `Math.random` in detail panel |
| `/jobs` | `Jobs.tsx` (451) | Job stats, filters (department, status, location, AI matching), table/cards, row menu (view, edit, clone, assign, pause, share, applicants, archive, close) | Recruiter/Employer | UI, Interactive | 8 | Most row-menu actions inert |
| `/jobs/:id` | `JobDetail.tsx` (776) | 10 tabs: Overview, Requirements, Candidate Matches, Applicants, Workflow, Hiring Team, Vendors, Screening, AI Intelligence, Activity | Recruiter/Employer | UI, Interactive | 9 | **Unknown id falls back to job #1** |
| `/jobs/create` (full-screen) | `JobCreate.tsx` (1,411) | Start modal (Scratch, AI, Upload JD, Template, Clone) → 12 steps: Basics, Location, Compensation, Requirements, Job Description (write / AI / upload), AI Blueprint, Screening, Workflow, AI Matching, Documents, Publishing, Review → submit for approval (confetti) | Recruiter/Employer | UI, Interactive, **Simulated** AI and submit | 18 | |
| `/brand-kit` | `BrandKit.tsx` (475) | Colours, typography, spacing, components showcase | Internal | UI | 5 | Design-system reference |
| `/components` | `Components.tsx` (499) | Component library showcase (cards, inputs, buttons) | Internal | UI | 15 | 1 TS error |
| `/recruiters` | inline in `App.tsx` | — | Admin | **Placeholder** | — | "Coming Soon" |
| `/ai-insights` | inline | — | Admin | **Placeholder** | — | |
| `/analytics` | inline | — | Admin | **Placeholder** | — | |
| `/assessments` | inline | — | Admin | **Placeholder** | — | |
| `/reports` | inline | — | Admin | **Placeholder** | — | |
| `/settings` | inline | — | Admin | **Placeholder** | — | |
| *(any other path)* | — | blank page | — | **Missing 404** | — | |

### Shared admin chrome
- **Sidebar** (`components/Sidebar.tsx`): sections Main / Users / Intelligence / Settings, badges, collapse, "Candidate Experience ↗" link. Recruiter and candidate variants exist in code but are never rendered (they link to non-existent `/pipeline`, `/ai-matching`, `/applications`, `/skills`).
- **TopNav** (`components/TopNav.tsx`): breadcrumbs, ⌘K search (visual only), workspace switcher, AI button, notifications dropdown, user menu. 14 of 19 buttons are inert.

---

## C. Modals, panels and overlays

| Component | Used on | Status |
|---|---|---|
| CreateTenantModal | Organizations | `<form>` with required-field gating; submit → `console.log` |
| TenantDetailPanel | Organizations | Read-only, charts |
| CreateUserModal | User Management | `<form>`, role/name/email/password required; submit → `console.log` |
| UserDetailPanel | User Management | Read-only; 3 inert buttons |
| AddCandidateModal | Candidates | Manual / resume-upload modes; **simulated** parsing (2.5 s) |
| CandidateDetailPanel | Candidates | Multi-tab profile, charts; random scores in render |
| CandidateComparison | Candidates | Side-by-side compare |
| SavedFilters, BulkActionsBar | Candidates | In-memory only |
| Job Create start modal | `/jobs/create` | Interactive |
| Candidate avatar menu / mobile drawer | CandidateLayout | Interactive |

---

## D. Totals

| | Count |
|---|---|
| Route definitions | 47 (19 admin incl. redirect and alias, 1 wizard, 5 public candidate, 22 authenticated candidate) |
| Page source files | 38 (12 admin/recruiter + 26 candidate, including `CandidateLayout`; `Auth.tsx` serves 3 routes) |
| Distinct designed (non-placeholder) screens | 39 (excluding the 6 placeholders and the `/` redirect / `/users` alias) |
| Placeholder screens | 6 |
| Orphan routes (no inbound link) | 3 (`/candidate/intelligence`, `/candidate/skills`, `/candidate/verify` except via sign-up) |
| Screens with simulated AI/back-end behaviour | ≈20 |
| Major tabbed sub-screens | Grow 8, JobDetail 10, OrganizationDetail 6, Applications 6, Interview 4, Settings 11 sections, ProfileEdit 7 sections, Opportunities 8 categories, Inbox 11 categories |
| Multi-step wizards | Onboarding (8), JobApply (5), JobCreate (12) |

## E. Screens implied by the design but absent

- Forgot-password / reset-password, account recovery, MFA enrolment (Settings → Security implies them).
- Real CV upload, preview and version management (Resume Intelligence implies versions).
- Employer/recruiter sign-up, onboarding and company profile; employer-side shell.
- Recruiter pipeline / Kanban, interview scheduling and calendar, offer creation (JobDetail tabs imply them).
- Assessment-taking experience (Skills, Grow → Assessments, admin Assessments all reference it).
- Learning content / course detail (Grow → Learning Plan).
- Message compose / reply in Inbox.
- Billing checkout, invoices, plan management (OrganizationDetail → Billing).
- Admin: Recruiters, AI Insights, Analytics, Assessments, Reports, Settings (placeholders).
- 404, 500/error, offline, empty and loading states wired to data (EmptyState/LoadingState components exist but are unused).
- Legal pages: privacy policy, terms, cookie consent (relevant to AI and personal data).
