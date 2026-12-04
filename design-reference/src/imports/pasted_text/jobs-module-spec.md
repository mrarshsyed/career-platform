Enhance/create the complete JOBS MODULE for our existing AI-powered Career & Job Success Platform.

IMPORTANT:
Continue using the EXISTING brand kit, design system, application shell, sidebar, typography, colors, spacing, components, buttons, tables, cards and visual language already created in this Figma project.

DO NOT redesign the overall application.
DO NOT create a generic ATS.
DO NOT create a basic job-board administration screen.

Think as a world-class product designer, enterprise HR-tech architect, recruiter, hiring manager and AI product strategist.

We are designing a platform intended to remain simple, modern, powerful, modular and scalable for the next 10+ years.

OUR PRODUCT VISION

This is not simply a job board and not simply an ATS.

It is an AI-powered Career & Job Success Platform connecting:

Candidate Intelligence
+
Job Intelligence
+
AI Matching
+
AI Apply
+
Career Intelligence
+
Assessments
+
Hiring Intelligence

A job therefore cannot simply be a title + description.

Every job should become a structured "Job Intelligence Profile" that AI can deeply understand and eventually use for:

- candidate matching
- explainable match scores
- AI Auto Apply
- recruiter candidate recommendations
- candidate ranking
- skill-gap analysis
- career recommendations
- assessments
- interview intelligence
- hiring analytics

At the same time, creating a job must remain extremely easy for normal recruiters.

DESIGN THREE CORE EXPERIENCES:

1. Job List
2. Create / Edit Job
3. Job Details / Job Intelligence Profile


==================================================
PART 1 — JOB LIST PAGE
==================================================

Design a premium enterprise Job List page.

PAGE HEADER

Title:
Jobs

Supporting text:
Manage jobs, hiring activity and candidate intelligence.

Primary CTA:
+ Create Job

Secondary actions:
- Import Job
- Create from Template
- More actions

Create Job must be visually prominent.


SUMMARY STRIP

Show compact summary metrics such as:

- Active Jobs
- Draft Jobs
- Pending Approval
- Closing Soon
- Total Openings
- Total Applicants
- AI Matching Enabled

Do not overcrowd the page.


SEARCH AND FILTERS

Global job search.

Advanced filters:

- Organization
- Business Unit
- Company/Tenant
- Department
- Job Title
- Country
- City
- Recruiter
- Hiring Manager
- Job Status
- Approval Status
- Published / Unpublished
- Job Type
- Staffing Type
- Remote / Hybrid / Onsite
- Workflow
- Created Date
- Closing Date
- AI Matching Enabled
- AI Apply Enabled

Support:

- Saved views
- Saved filters
- Reset filters
- Column customization


JOB TABLE

Design a sophisticated but clean enterprise data table.

Recommended columns:

Job ID
Job Title
Company
Department
Location
Openings
Applicants
Top Match / Matching Candidates
Hiring Team
Created Date
Target Closing Date
Status
Approval Status
Published
AI Matching Status

Use intelligent status chips.

Allow configurable columns so administrators do not have to see everything.


ROW ACTIONS

View Job
Edit
Clone / Duplicate
Assign Team
Manage Vendors
Publish / Unpublish
Pause
Close
Archive
Share
View Applicants

Use a clean overflow action menu rather than displaying every action.


BULK ACTIONS

Support:

Publish
Unpublish
Assign Team
Change Status
Archive
Export


EMPTY STATE

Create an exceptional empty state for organizations without jobs.

Primary CTA:
Create Your First Job


==================================================
PART 2 — CREATE JOB EXPERIENCE
==================================================

THIS IS THE MOST IMPORTANT PART OF THIS DESIGN.

Creating a job should feel intelligent and effortless despite capturing enterprise-grade information.

Do NOT create one huge form.

Create a modern multi-step Job Intelligence Builder.

Use:

- clear step navigation
- progress indicator
- logical grouping
- autosave
- draft status
- Back / Continue
- Save & Exit
- Review before submission

If the user closes the browser, refreshes, or logs out, progress must be retained and the job can be resumed later.

Show:
"Saved just now"

where appropriate.


CREATE JOB ENTRY

When clicking "+ Create Job", first show a lightweight creation choice:

1. Start from Scratch
2. Create with AI
3. Upload Job Description
4. Use Existing Template
5. Clone Existing Job

Make "Create with AI" useful but never mandatory.

AI should assist the recruiter, not take control away from them.


==================================================
STEP 1 — ORGANIZATION & JOB BASICS
==================================================

Capture:

Organization
Business Unit
Company / Tenant
Department
Job Title
Number of Openings
Industry
Staffing Type
Employment / Job Type
Workplace Type:
- Onsite
- Hybrid
- Remote

Job Status:
- Draft
- Open
- On Hold
- Closed
- Cancelled

Job Start Date
Target Closing Date

Job Title should support searchable master data but allow authorized users to request/add a new value if permitted.

Organization → Business Unit → Company → Department should support dependent dropdown logic where applicable.


==================================================
STEP 2 — LOCATION & WORK ARRANGEMENT
==================================================

Capture:

Country
State / Province
City
Specific Work Location
Remote Eligible
Hybrid Working Details

Optional future-ready fields:

Travel Requirement
Travel Percentage
Relocation Support
Visa Sponsorship / Work Permit Support

The platform is intended for international hiring, including GCC markets, so location and employment eligibility should be designed globally.


==================================================
STEP 3 — COMPENSATION & EMPLOYMENT DETAILS
==================================================

Capture:

Minimum Salary
Maximum Salary
Currency

Salary Period:
- Hourly
- Monthly
- Annual

Salary Visibility:
- Public
- Candidates Only
- Internal Only

Optional:

Bonus / Incentive
Commission
Benefits
Equity / Stock
Housing Allowance
Transport Allowance
Other Compensation

Do not force every organization to use every field.

Use progressive disclosure / optional sections.


==================================================
STEP 4 — IDEAL CANDIDATE REQUIREMENTS
==================================================

This section is critical for future AI Matching.

Capture:

Minimum Experience
Maximum Experience

Experience Level:
- Entry
- Junior
- Mid-Level
- Senior
- Lead
- Manager
- Director
- Executive

Minimum Education Level

Degree

Specialization / Field of Study

Certifications

Languages

For each language optionally capture:
- proficiency level
- required / preferred


SKILLS MUST BE STRUCTURED

Do NOT create one generic "Skills" field.

Separate:

MUST-HAVE SKILLS

and

PREFERRED / GOOD-TO-HAVE SKILLS

For every skill allow:

Skill Name
Required / Preferred
Minimum Proficiency
Importance / Weight
Minimum Years of Experience where applicable

Make skill importance easy to configure visually.

Example:

Python
Must Have
Advanced
Importance: Critical

AWS
Preferred
Intermediate
Importance: Medium


ADDITIONAL REQUIREMENTS

Nationality — optional and only where legally/business appropriate
Gender — optional and only where legally/business appropriate
Driving License
Work Authorization
Security Clearance
Availability / Joining Requirement

Design these as optional configurable requirements rather than universal mandatory fields.


==================================================
STEP 5 — JOB DESCRIPTION & JOB INTELLIGENCE
==================================================

Give recruiter three primary ways to create the JD:

A. Write Manually
B. Generate / Improve with AI
C. Upload Existing Job Description


MANUAL MODE

Use an excellent rich-text editor.

Support structured sections:

Job Summary
Role Purpose
Responsibilities
Requirements
Qualifications
Skills
Benefits
About the Company


AI ASSIST MODE

AI can use information already entered:

Job Title
Department
Industry
Experience
Skills
Location
Employment Type

and generate:

Job Summary
Responsibilities
Requirements
Qualifications
Skills
Candidate Profile

Provide actions:

Generate
Improve Writing
Make More Inclusive
Shorten
Expand
Improve Clarity
Remove Bias
Regenerate Section

NEVER silently overwrite recruiter content.

Show AI suggestions that the recruiter explicitly accepts or rejects.


UPLOAD JD MODE

Support PDF/DOC/DOCX upload.

AI extracts structured information.

Show extraction/review state.

Allow recruiter to review every extracted field before saving.

Never treat AI extraction as automatically correct.


JOB DESCRIPTION QUALITY

Show an optional Job Quality indicator.

Example:

Job Quality: 82/100

Explain improvements:

- Salary range missing
- Responsibilities are clear
- Requirements may be too restrictive
- Three skills need classification
- Job description could be more inclusive

Do not block creation based on this score.


==================================================
STEP 6 — AI HIRING BLUEPRINT
==================================================

This is what makes the job a Job Intelligence Profile.

Create an "AI Hiring Blueprint" section.

Explain:

"Help AI understand what success in this role actually looks like."

Recruiters should NOT be forced to configure complicated mathematical AI settings.

Make the UI understandable to HR users.


SUCCESS ATTRIBUTES

Allow selection of attributes such as:

Communication
Problem Solving
Analytical Thinking
Leadership
Collaboration
Creativity
Adaptability
Decision Making
Customer Orientation
Attention to Detail
Ownership
Strategic Thinking

Allow importance:

Low
Medium
High
Critical


MATCHING PRIORITIES

Allow recruiter to define relative importance of:

Skills
Relevant Experience
Industry Experience
Education
Certifications
Languages
Location
Work Authorization
Assessment Results
Cognitive Ability

Provide recommended defaults.

Do not require weights to total 100 manually unless necessary.

Offer:
"Use Recommended AI Weighting"


HARD REQUIREMENTS / KNOCKOUT CRITERIA

Allow recruiter to identify true non-negotiables.

Examples:

Required certification
Minimum experience
Work authorization
Mandatory language
Mandatory skill
Required location

This distinction is extremely important.

AI should understand:

Hard Requirement
vs
Preferred Requirement


==================================================
STEP 7 — SCREENING & ASSESSMENTS
==================================================

Capture:

Pre-Screening Questionnaire Template

Allow:
- Select existing template
- Preview
- Create new template if permission allows

Future-ready assessment assignment:

Skill Assessment
Cognitive / IQ Assessment
Role-Specific Assessment

Allow configuration:

Required before application
Required after application
Optional
Not Required

If assessments are not developed yet, design architecture/placeholder support without making them part of the immediate implementation.


==================================================
STEP 8 — HIRING WORKFLOW & TEAM
==================================================

WORKFLOW

Select Workflow from configured master data.

A workflow contains:

Multiple Stages

Each Stage can contain multiple Statuses.

Each status can be classified as:

Pending
Positive
Negative

Statuses may have automated email templates associated with them.

Allow recruiter to preview selected workflow visually before continuing.


HIRING TEAM

Assign:

Recruiter
Hiring Manager
Other Team Members

For each assignment support:

Role
Responsibility
Start Date
Due Date / SLA

Allow multiple users.


VENDOR / AGENCY ASSIGNMENT

Assign recruitment vendors/agencies.

Support:

Vendor
Start Date
Deadline / Time Limit
Submission Limit if configured
Access Scope

Allow multiple vendors.


INTERVIEW PANEL

Do NOT require interview panel configuration during job creation.

Interview panels can later be selected when interviews are created for applicants.

However, optionally allow a default interview team to be defined if useful.


==================================================
STEP 9 — AI MATCHING & AUTOMATION
==================================================

Prepare this screen for the future AI Matching Engine.

Configuration:

Enable AI Matching
Yes / No

Recommended default:
Yes


Minimum Recommended Match Score

Example:
70%


AI Auto Apply Eligibility

Allow this job to receive applications from candidates who have enabled AI Apply:
Yes / No


IMPORTANT:

Do NOT make recruiters configure candidate AI Apply itself.

AI Apply belongs to the candidate.

The job only controls whether automated applications are accepted.


AUTO-SHORTLIST

Enable AI-Assisted Shortlisting:
Yes / No

If enabled:

Minimum Match Score
Hard Requirements Must Pass
Minimum Profile Strength if required


Explainability setting:

Require AI Match Explanation
Default: ON

AI should eventually explain:

Why Candidate Matches
Strengths
Gaps
Hard Requirement Results


==================================================
STEP 10 — DOCUMENTS & JOINING CONFIGURATION
==================================================

Capture:

Document Category
Joining Form Template

Allow selection from master data.

Future-ready:

Required candidate documents
Offer-related document requirements
Pre-joining requirements

Do not expose unnecessary onboarding complexity during basic job creation unless enabled.


==================================================
STEP 11 — PUBLISHING & VISIBILITY
==================================================

Separate JOB STATUS from JOB VISIBILITY.

Visibility options:

Internal Only
Candidate Portal
External Job Boards
Selected Channels

Published:
Yes / No

If Published = Yes:
Allow selection of destinations.

Candidate Portal

External Job Portals

Future integrations


Show preview:

"How candidates will see this job"


Allow:

Preview Job
Schedule Publishing
Publish Immediately

Optional:

Featured Job
Urgent Hiring


==================================================
STEP 12 — REVIEW & SUBMIT
==================================================

Create an exceptional Review screen.

Show a clean summary grouped by:

Job Basics
Location
Compensation
Candidate Requirements
Skills
Job Description
AI Hiring Blueprint
Screening
Workflow
Hiring Team
Vendors
AI Configuration
Documents
Publishing

Highlight missing recommended information.

Differentiate:

ERROR
Must fix before submission

WARNING
Recommended improvement

INFORMATION
Optional enhancement


Actions:

Back & Edit
Save Draft
Submit


APPROVAL LOGIC

If approval matrix is enabled:

Submit →
Pending Approval

Support multi-level approval.

Show:

Current Approval Level
Approvers
Approval History
Pending With
Comments

Only after required approval is completed should the job become Approved/Open according to configured business rules.


If approval is NOT required:

Job can proceed directly according to publishing configuration.


==================================================
SMART AI ASSISTANT THROUGHOUT JOB CREATION
==================================================

AI should appear contextually rather than as a distracting chatbot.

Examples:

"3 required skills were detected in your JD."

"This requirement may significantly reduce your candidate pool."

"Similar roles commonly require SQL. Add it?"

"Your experience requirement conflicts with the selected seniority."

"You selected Remote but specified a mandatory office location."

"Your closing date is before the expected start date."

"Your salary range appears incomplete."

"Would you like AI to convert this responsibility into a measurable outcome?"

AI suggestions must be:

Explainable
Dismissible
Editable
Never automatically accepted


==================================================
PART 3 — JOB DETAILS / JOB INTELLIGENCE PROFILE
==================================================

When user clicks a job from Job List, open a comprehensive Job Details page.

This should NOT simply display the creation form.

Create a Job Intelligence Profile.


HEADER

Show:

Job Title
Job ID
Company
Department
Location
Status
Approval Status
Published Status
Openings
Created Date
Target Closing Date

Primary actions:

Edit Job
View Applicants

Secondary actions:

Publish / Unpublish
Share
Clone
Pause
Close
More


TOP SUMMARY METRICS

Openings
Applicants
Shortlisted
Interviews
Offers
Hired

Future AI metrics:

Matching Candidates
Average Match Score
Top Match


TABS

1. Overview

Show:
Job summary
Organization information
Location
Employment details
Compensation
Job description


2. Requirements

Show:
Experience
Education
Certifications
Languages
Must-have skills
Preferred skills
Hard requirements


3. Candidate Matches

Future AI area.

Show:
Top Matching Candidates
Match %
Strengths
Gaps

If AI Matching is not implemented yet, create an elegant future-ready empty state.


4. Applicants

Show applicants connected to this job.

Support:

Search
Filters
Current workflow stage
Status
Source
Application date
Recruiter
Future match score


5. Workflow

Visual hiring workflow.

Show stages and statuses.

Show candidate counts per stage.


6. Hiring Team

Recruiters
Hiring Manager
Team Members
Assignment deadlines


7. Vendors / Agencies

Assigned vendors
Submission window
Candidate submissions
Status


8. Screening & Assessments

Pre-screening questionnaire
Future skill assessments
Future cognitive assessments


9. AI Intelligence

Future-ready area containing:

Job Quality
AI Hiring Blueprint
Matching Configuration
Skill intelligence
Candidate market insights


10. Activity

Timeline showing:

Job created
Job edited
Submitted for approval
Approved/rejected
Published
Team assigned
Vendor assigned
Candidate applied
Status changes

Include actor and timestamp.


==================================================
IMPORTANT PRODUCT LOGIC
==================================================

Maintain these concepts separately:

JOB STATUS
Example:
Draft / Open / On Hold / Closed / Cancelled

APPROVAL STATUS
Example:
Not Required / Pending / Approved / Rejected

PUBLISHING STATUS
Example:
Unpublished / Published / Scheduled

AI MATCHING STATUS
Example:
Enabled / Disabled

These must NOT be mixed into one status field.


==================================================
PERMISSION & MULTI-TENANT REQUIREMENTS
==================================================

Design for multi-tenant architecture.

Super Admin can manage jobs across companies according to permissions.

Company/Tenant users only access authorized company jobs.

Permissions should support:

View Job
Create Job
Edit Job
Delete/Archive Job
Publish Job
Close Job
Assign Team
Assign Vendor
View Applicants
Manage Workflow
Configure AI Matching
View Salary
View Analytics

Do not hardcode functionality around only one recruiter role.


==================================================
MASTER DATA
==================================================

Use configurable master data wherever appropriate.

Examples:

Organization
Business Unit
Company
Department
Job Title
Industry
Countries
States
Cities
Staffing Types
Job Types
Education Levels
Degrees
Specializations
Skills
Languages
Currencies
Workflows
Questionnaire Templates
Document Categories
Joining Form Templates
Vendors

Do not hardcode these values into UI architecture.


==================================================
UX REQUIREMENTS
==================================================

This is critical.

The system may contain many fields, but it must NEVER feel complicated.

Use:

Progressive disclosure
Smart defaults
Conditional fields
Searchable dropdowns
Autosave
Inline validation
AI assistance
Tooltips
Contextual explanations
Collapsible optional sections
Excellent spacing
Keyboard-friendly interactions
Responsive behavior

If a field is irrelevant based on previous selections, hide it.

Example:

Remote = Yes
Do not force unnecessary office-location fields.

AI Matching = No
Hide advanced AI matching configuration.

Vendor hiring disabled
Hide vendor assignment.


==================================================
ERROR / LOADING / SYSTEM STATES
==================================================

Design:

Loading state
Saving state
Saved state
Validation errors
AI generation state
AI parsing state
AI failure state
Approval pending state
Permission denied state
Empty states

Never leave users uncertain whether their information was saved.


==================================================
FINAL DESIGN PRINCIPLE
==================================================

Think deeply and logically beyond the requirements provided.

If an important feature, field, state, interaction, validation, enterprise control, recruiter productivity improvement, accessibility consideration or AI opportunity has been missed, intelligently add it.

However:

DO NOT add features merely to make the interface look complex.

Every element must improve:

Recruiter productivity
Job quality
AI understanding
Candidate matching
Governance
Hiring outcomes
or user experience.

The finished module should feel substantially more intelligent than today's job boards and ATS platforms while remaining easier to use.

The user should feel:

"I can create an exceptionally detailed, AI-understandable job without dealing with an exceptionally complicated form."

Design this as if it were the job creation experience people will expect from recruitment software in 2035–2050, but make it usable today.