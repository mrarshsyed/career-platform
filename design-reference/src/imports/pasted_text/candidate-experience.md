CREATE A COMPLETE SEPARATE CANDIDATE EXPERIENCE for our existing AI-powered Career & Job Success Platform.

IMPORTANT CONTEXT

We already have an Admin / Employer / Recruiter application designed in this Figma project.

That application contains:
- Super Admin Dashboard
- Users
- Companies / Tenants
- Candidates
- Jobs
- Recruiter functionality
- Enterprise administration

DO NOT extend that Admin/Recruiter interface for candidates.

Candidates are a completely different audience and require a separate frontend experience.

Create a NEW Candidate Experience within the same Figma project.

For prototype/design navigation only, add a clearly separated temporary link at the bottom of the existing Admin/Recruiter sidebar:

"Candidate Experience ↗"

Clicking it should navigate to the new Candidate Experience.

THIS LINK IS ONLY FOR FIGMA PROTOTYPE NAVIGATION.
It is NOT intended to exist in the final production Admin/Recruiter application.

==================================================
PRODUCT ARCHITECTURE
==================================================

Think of the platform as:

ONE PLATFORM
ONE BRAND
ONE DESIGN SYSTEM

but

TWO PURPOSE-BUILT EXPERIENCES:

1. Employer / Recruiter Experience
   Enterprise, operational, data-dense.

2. Candidate Experience
   Personal, spacious, motivating, intelligent, career-focused.

Candidate screens MUST NOT inherit the Admin/Recruiter sidebar.

Create a dedicated candidate-facing application shell.

Use the existing:
- brand identity
- logo
- primary colors
- typography
- visual principles
- icon language

But adapt the visual experience for a premium consumer-facing career product.

The candidate experience should feel closer to a modern AI-powered personal career product than a traditional ATS or job portal.

==================================================
CORE PRODUCT VISION
==================================================

THIS IS NOT ANOTHER JOB BOARD.

THIS IS NOT A LINKEDIN CLONE.

THIS IS NOT JUST AN ATS CANDIDATE PORTAL.

We are building an:

AI-POWERED CAREER & JOB SUCCESS PLATFORM.

The long-term product should help an individual understand:

- Who am I professionally?
- Where am I in my career?
- How strong is my profile?
- How competitive am I?
- What opportunities fit me?
- Why do they fit me?
- What skills am I missing?
- What should I improve?
- What could my next career move be?
- What salary range could I achieve?
- How should I prepare for interviews?
- What should I learn next?

Eventually AI becomes the candidate's ongoing:

"AI Career Assistant"

Design the experience so it could still feel modern and useful in 2035–2050.

However, do NOT make it futuristic in a gimmicky sci-fi way.

It must feel premium, credible, human, simple and usable today.

==================================================
CANDIDATE EXPERIENCE PRINCIPLE
==================================================

The emotional journey should be:

"TELL US WHO YOU ARE"

↓

"LOOK WHAT WE UNDERSTOOD ABOUT YOU"

↓

"UNDERSTAND WHERE YOU STAND"

↓

"DISCOVER WHAT'S POSSIBLE"

↓

"KNOW WHAT TO DO NEXT"

The candidate should feel:

"This platform understands my career and is actively helping me improve it."

==================================================
CANDIDATE APPLICATION ARCHITECTURE
==================================================

Create the following major areas:

PUBLIC EXPERIENCE
- Landing Page
- Sign Up
- Sign In
- Email Verification
- Password Recovery

ONBOARDING
- Welcome
- Resume Upload / Manual Entry
- Resume AI Processing
- Personal Details
- Experience
- Education
- Skills
- Languages & Certifications
- Career Preferences
- Career Direction
- Profile Review
- Completion Celebration

AUTHENTICATED CANDIDATE EXPERIENCE
- Career Home
- My Career Profile
- Opportunities
- Applications
- Career Intelligence
- Skills & Assessments
- Interview
- AI Career Assistant
- Notifications
- Account / Settings

Some advanced functionality does not exist yet.

Design appropriate future-ready states without pretending functionality is currently available.

==================================================
PART 1 — PUBLIC CANDIDATE LANDING PAGE
==================================================

Create a premium public candidate landing page.

DO NOT make it look like a generic recruitment website with a giant "Search Jobs" box.

The hero should communicate career intelligence.

Suggested direction:

Headline:

"Your career deserves its own intelligence."

Supporting message:

"Understand your strengths, discover opportunities that fit you, identify what is holding you back, and let AI help you move your career forward."

Primary CTA:

Build My Career Profile

Secondary CTA:

Explore Opportunities

Header navigation:

Logo

How It Works
Opportunities
Career Intelligence
Assessments

Sign In

Get Started

Use tasteful visual storytelling around:

Upload CV
→
AI understands your career
→
Discover strengths
→
Find opportunities
→
Improve
→
Grow

Include sections communicating:

Career Intelligence

Smart Job Matching

Skill Gap Analysis

Career Strength

AI Career Assistant

Assessments

Interview Preparation

Do not overload the landing page.

Create trust, curiosity and a strong reason to register.

Potential acquisition tools should have future-ready cards such as:

Check My Career Strength

Analyse My CV

Find Jobs That Match Me

Discover My Skill Gaps

These may be marked appropriately if not yet implemented.

==================================================
PART 2 — SIGN UP
==================================================

Keep registration extremely simple.

Title:

Create your Career Profile

Fields:

Email Address
Password
Confirm Password

Checkbox:

I agree to Terms of Service and Privacy Policy

Primary CTA:

Create My Career Profile

Optional future:

Continue with Google
Continue with Apple

Do NOT ask for:

Name
Phone
Location
Job Title
Company

during initial registration.

Minimize friction.

Provide:

Already have an account?
Sign In

==================================================
PART 3 — EMAIL VERIFICATION
==================================================

After registration show:

"Check your inbox"

"We sent a verification link to [email address]."

Actions:

Resend Email
Change Email

Provide clear states:

Email Sent
Resending
Email Resent
Verification Expired
Invalid Link
Already Verified

After successful verification:

Success state:

"Email verified"

"Let's build your Career Profile."

CTA:

Start My Career Profile

==================================================
PART 4 — SIGN IN
==================================================

Simple candidate login:

Email
Password

Remember Me
Forgot Password

CTA:

Sign In

Link:

New here?
Create your Career Profile

IMPORTANT ROUTING LOGIC:

After successful login:

IF onboarding_completed = false

redirect candidate to the LAST SAVED ONBOARDING STEP.

IF onboarding_completed = true

redirect to Career Home.

Candidate must NOT access the main Career Dashboard until mandatory onboarding is completed.

==================================================
PART 5 — ONBOARDING WELCOME
==================================================

Do not immediately throw the candidate into a form.

Create a short welcoming transition.

Headline:

"Let's understand your career."

Explain:

"We'll use your experience, education and skills to build your Career Profile and help you discover opportunities and areas for growth."

Provide two primary options.

OPTION 1 — RECOMMENDED

Upload My CV

"Fastest way • Around 2 minutes"

OPTION 2

Build My Profile Manually

Explain that all information can be reviewed and edited before completion.

Show privacy/trust reassurance near CV upload.

==================================================
PART 6 — RESUME UPLOAD
==================================================

Create an exceptional upload experience.

Support:

PDF
DOC
DOCX

Drag & Drop

Browse File

Show:

File Name
File Size
Upload Progress
Remove
Replace

After upload:

CTA:

Build My Career Profile

==================================================
PART 7 — AI RESUME PROCESSING
==================================================

Do NOT show a boring generic spinner.

Create an intelligent progress experience.

Headline:

"Understanding your career..."

Animated processing stages:

Reading your resume

Identifying your experience

Understanding your education

Detecting your skills

Finding certifications

Understanding your professional background

Building your Career Profile

Use completed / active / pending visual states.

Final state:

"Your Career Profile is ready to review."

CTA:

Review My Profile

IMPORTANT:

AI extraction must NEVER silently become final candidate data.

Flow:

Resume
→
AI Parse
→
Candidate Review
→
Candidate Confirmation
→
Save

Clearly identify AI-extracted information where useful.

==================================================
ONBOARDING EXPERIENCE ARCHITECTURE
==================================================

Use an elegant multi-step onboarding experience.

Desktop:

Show progress stepper / progress indicator.

Mobile:

Use simplified step progress.

Persistent actions:

Back
Save & Continue
Save & Exit

Show:

"Saved just now"

Autosave changes server-side.

Do NOT rely only on browser local storage.

Candidate progress must survive:

Browser close
Logout
Device change
Session expiry

System must preserve:

onboarding_status
onboarding_current_step
completed sections
saved profile data
onboarding_completed_at

When candidate returns:

"Welcome back, [First Name]"

"Let's continue building your Career Profile."

Show percentage completed.

CTA:

Continue

Return directly to last incomplete step.

==================================================
STEP 1 — PERSONAL INFORMATION
==================================================

Capture:

Profile Photo

First Name
Middle Name — optional
Last Name

Professional Headline

Email — verified/read-only where appropriate

Phone Number
Country Code

Current Country
Current City

Current Job Title
Current Company

Total Years of Experience

Optional:

Nationality
Date of Birth

Only request optional personal information when genuinely needed.

Provide clear indication of required vs optional fields.

==================================================
STEP 2 — PROFESSIONAL EXPERIENCE
==================================================

If parsed from CV, prepopulate employment history.

Each experience record:

Company Name
Job Title / Designation
Employment Type
Location

Start Month
Start Year

End Month
End Year

Currently Working Here

Role Description / Responsibilities

Key Achievements

Skills Used

Allow:

Edit
Delete
Reorder
Add Experience

AI assistance can suggest:

"Turn this responsibility into a stronger achievement."

"Add measurable impact."

"Skills detected from this role."

AI suggestions must be optional and explicitly accepted.

==================================================
STEP 3 — EDUCATION
==================================================

Prepopulate where available.

Fields:

Institution / University
Education Level
Degree
Field / Specialization
Country
City — optional
Start Year
Graduation Year
Grade / GPA — optional

Allow:

Add Education
Edit
Delete
Reorder

==================================================
STEP 4 — SKILLS
==================================================

THIS IS A CRITICAL SECTION.

Skills will eventually power:

AI Matching
Career Strength
Skill Gaps
Career Recommendations
Assessments
Learning Recommendations

Display parsed skills as beautiful interactive chips/cards.

Allow:

Add Skill
Remove Skill
Confirm Suggested Skill

Optional advanced details:

Proficiency
Years of Experience
Last Used

Do NOT force candidates to manually complete every advanced skill attribute during onboarding.

Create an AI Suggested Skills area.

Example:

"Based on your experience, you may also have:"

REST APIs
Agile
System Architecture

Actions:

Add
Dismiss

Clearly distinguish:

Candidate Confirmed Skills

AI Suggested Skills

Verified Skills — future

==================================================
STEP 5 — LANGUAGES & CERTIFICATIONS
==================================================

LANGUAGES

Language
Proficiency

Suggested proficiency levels:

Basic
Conversational
Professional
Fluent
Native


CERTIFICATIONS

Certification Name
Issuing Organization
Issue Date
Expiry Date — optional
Credential ID — optional
Credential URL — optional

Allow:

Add
Edit
Delete

==================================================
STEP 6 — CAREER PREFERENCES
==================================================

This section is extremely important for future AI Matching and AI Apply.

Headline:

"What are you looking for next?"

JOB SEARCH STATUS

Options:

Actively Looking

Open to Opportunities

Exploring Options

Not Currently Looking


DESIRED ROLES

Allow multiple desired job titles.


PREFERRED INDUSTRIES

Multi-select.


PREFERRED LOCATIONS

Countries
Cities


WORK PREFERENCE

Remote
Hybrid
Onsite

Allow multiple where appropriate.


EMPLOYMENT TYPE

Full-Time
Part-Time
Contract
Temporary
Internship
Freelance

EXPECTED COMPENSATION

Minimum Expected Salary
Preferred Salary
Currency
Salary Period

AVAILABILITY

Notice Period
Available From

OTHER PREFERENCES

Willing to Relocate

Open to International Opportunities

Visa / Work Authorization where appropriate

Keep the interface simple using progressive disclosure.

==================================================
STEP 7 — CAREER DIRECTION
==================================================

Keep this intentionally lightweight.

Question:

"Where would you like your career to go?"

Options:

Continue growing in my current profession

Move into a more senior role

Change career direction

Explore leadership opportunities

I'm not sure — help me figure it out

Optional:

Desired Future Role

Do NOT build full career planning during onboarding.

Simply capture career intent for future Career Intelligence.

==================================================
STEP 8 — PROFILE REVIEW
==================================================

Create a beautiful Career Profile preview.

Show:

Profile Photo

Name
Professional Headline
Current Role
Current Company
Experience

Resume

Professional Experience

Education

Skills

Languages

Certifications

Career Preferences

Career Direction

Each section should have:

Edit

Clearly highlight:

Complete

Recommended Improvement

Missing Required Information

Do not force optional information.

Primary CTA:

Complete My Career Profile

Secondary:

Save & Exit

==================================================
PART 8 — COMPLETION CELEBRATION
==================================================

THIS SCREEN IS IMPORTANT.

Do NOT show:

"Profile saved successfully."

Create a joyful but premium completion moment.

Use tasteful animation / subtle confetti / motion.

Headline:

"Your Career Profile is ready."

Supporting message:

"We've transformed your professional experience into a Career Profile that can now start working for you."

Show:

Profile Strength: XX%

Then explain:

"Your profile is ready, but there are still ways to make it stronger."

Example improvement cards:

Add Profile Photo +2%

Add Certification +3%

Add More Skills +4%

Complete Career Preferences +5%

Future:

Verify a Skill

Take Assessment

Record Video Introduction

Primary CTA:

Take Me to My Career Home

==================================================
PART 9 — CANDIDATE APPLICATION SHELL
==================================================

Once onboarding is complete, enter the dedicated Candidate Experience.

DO NOT use the Admin/Recruiter sidebar.

Create a premium candidate navigation system.

DESKTOP RECOMMENDATION:

Top navigation:

Logo

Career Home

Opportunities

Applications

Career Intelligence

Skills & Assessments

AI Career Assistant

Right side:

Search
Notifications
Profile Avatar


Use dropdown/sub-navigation where appropriate.


MOBILE:

Create a native-feeling bottom navigation.

Recommended:

Home
Opportunities
Applications
Career
Profile

AI Career Assistant may use a prominent floating or dedicated interaction.

Do not make the candidate experience feel like enterprise admin software.

==================================================
PART 10 — CAREER HOME
==================================================

THIS IS THE HEART OF THE CANDIDATE EXPERIENCE.

Do not design a traditional dashboard full of unrelated statistics.

Career Home should answer four questions:

1. WHERE AM I TODAY?

2. WHAT OPPORTUNITIES FIT ME?

3. WHAT IS HOLDING ME BACK?

4. WHAT SHOULD I DO NEXT?

==================================================
CAREER HOME HERO
==================================================

Create a highly personalized hero.

Example:

"Good morning, Sarah."

"Here's how your career is looking today."

Show:

Profile Strength

Career Strength

Current Career Level

Job Search Status

Career Strength may be marked as Beta / Future if not implemented.

Provide contextual CTA.

Example:

"Complete 2 actions to strengthen your profile."

==================================================
PROFILE STRENGTH
==================================================

Clearly distinguish PROFILE STRENGTH from CAREER STRENGTH.

PROFILE STRENGTH means:

"How complete and trustworthy is your Career Profile?"

Possible inputs:

Personal Information
Resume
Experience
Education
Skills
Languages
Certifications
Career Preferences
Profile Photo
Future Verification
Future Assessments

Show:

Overall %

Breakdown

Missing actions

Potential gain

Example:

Add Certification
+3%

Add 3 Skills
+4%

Complete Career Preferences
+5%

==================================================
CAREER STRENGTH
==================================================

CAREER STRENGTH means:

"How competitive is your professional position?"

Future inputs can include:

Skills
Experience
Career progression
Market demand
Certifications
Assessments
Profile quality
Salary competitiveness
Verified capabilities

Design this as a future-ready intelligence widget.

Example:

Career Strength
72 / 100

Show trend:

+4 this month

Potential categories:

Experience
Skills
Market Demand
Qualifications
Career Progression

If functionality does not exist yet, use appropriate "Coming Soon" / preview states rather than fake calculated data.

==================================================
CAREER SNAPSHOT
==================================================

Show:

Current Role
Current Company
Total Experience
Top Skills
Preferred Role
Preferred Location
Job Search Status

Quick actions:

Edit Career Profile
Update Preferences
View Resume

==================================================
MATCHING OPPORTUNITIES
==================================================

Show a prominent section:

"Opportunities for You"

Initially this may use basic matching.

Future AI version should show:

Job Title
Company
Location
Employment Type
Salary if visible
Posted Date

Match %

Example:

92% Match

Show:

Why this matches you

Top matching skills

Missing skills

Apply

Save

View Opportunity

Add CTA:

View All Opportunities

==================================================
YOUR NEXT BEST ACTION
==================================================

Create a highly important recommendation area.

Headline:

"Your Next Best Step"

Examples:

Complete Career Preferences

Add missing skill information

Take a Skill Assessment

Improve Resume

Apply to a strong matching opportunity

Prepare for Interview

Add Certification

This should eventually become AI-driven.

==================================================
SKILL GAP SNAPSHOT
==================================================

Future-ready widget:

"Skills That Could Unlock More Opportunities"

Example:

AWS

Appears in 37% of roles relevant to your target career.

SQL

Could improve your eligibility for 18 additional opportunities.

Communication

Assessment recommended.

Do not fake data if backend functionality is unavailable.

Design the experience now for future implementation.

==================================================
APPLICATION SUMMARY
==================================================

Show:

Applied

In Review

Interview

Offers

Rejected

Display latest applications.

Each item:

Job
Company
Applied Date
Current Stage
Status

Source:

Applied by Me

Applied by AI — future

CTA:

View Applications

==================================================
CAREER JOURNEY
==================================================

Create a motivational progress timeline.

Examples:

Account Created

Resume Uploaded

Career Profile Completed

First Application

First Skill Verified

Assessment Completed

Interview Reached

Offer Received

Career Goal Achieved

Use completed / upcoming milestones.

==================================================
AI CAREER ASSISTANT PREVIEW
==================================================

Create a highly attractive AI Career Assistant card.

Example:

"Your AI Career Assistant"

Future example:

"I found three opportunities worth your attention today."

Possible quick prompts:

What should I improve?

Which jobs fit me?

What skill should I learn next?

How competitive is my profile?

How should I prepare for my interview?

Initially this can have an appropriate future state if AI Assistant is not implemented.

==================================================
PART 11 — MY CAREER PROFILE
==================================================

Create a comprehensive candidate-controlled Career Profile.

Sections:

Overview
Experience
Education
Skills
Languages
Certifications
Resume
Career Preferences
Assessments
Career Activity

Header:

Photo
Name
Professional Headline
Current Role
Location
Experience

Profile Strength

Edit Profile

Resume:

View
Download
Replace

Allow candidates to control profile visibility.

==================================================
PART 12 — OPPORTUNITIES
==================================================

Create a dedicated opportunities experience.

Tabs / views:

Recommended for Me

Explore All Jobs

Saved Jobs


RECOMMENDED

Future AI recommendations.

Show match percentage prominently.


EXPLORE

Powerful search and filters:

Keyword
Job Title
Company
Industry
Country
City
Remote
Hybrid
Onsite
Experience
Salary
Job Type
Date Posted


JOB CARD

Show:

Job Title
Company
Location
Workplace Type
Salary if available
Experience
Top Skills
Posted Date

Match Percentage where available

Save

Apply


JOB DETAILS

Create a premium candidate-facing job detail page.

Show:

Job Overview

Responsibilities

Requirements

Must-Have Skills

Preferred Skills

Salary / Benefits

Company Information

Work Arrangement

Match Analysis

"Why You Match"

"Where You May Be Missing Requirements"

CTA:

Apply Now

Secondary:

Save Job

==================================================
PART 13 — JOB APPLICATION EXPERIENCE
==================================================

Make applying exceptionally simple.

If Career Profile is complete:

Do NOT ask candidates to repeatedly fill their resume information.

Application should reuse Career Profile data.

Show:

Profile being submitted

Resume

Screening Questions

Required Documents

Candidate Consent

CTA:

Submit Application

After submission:

Create a satisfying confirmation.

"Application submitted."

Then:

Track Application

Explore Similar Opportunities

==================================================
PART 14 — APPLICATIONS
==================================================

Create candidate application management.

Tabs:

All

Applied by Me

Applied by AI — future


Statuses:

Applied

Under Review

Shortlisted

Interview

Offer

Rejected

Withdrawn


Each application should show:

Job
Company
Application Date
Current Stage
Latest Update
Match Score where available

Clicking opens Application Details.

APPLICATION DETAILS:

Job Summary

Application Timeline

Current Stage

Upcoming Interview

Documents

Messages / Updates where appropriate

Withdraw Application

Future AI Interview Preparation

==================================================
PART 15 — AI APPLY
==================================================

AI Apply belongs to the CANDIDATE.

Do not allow employers to enable AI Apply on behalf of a candidate.

Candidate explicitly opts in.

Initially show locked state if requirements are not met.

Example:

"Complete your Career Profile to unlock AI Apply."

Show requirements.

When available:

Toggle:

Enable AI Apply


Candidate controls:

Minimum Match Percentage

Preferred Job Titles

Preferred Locations

Preferred Industries

Work Preference

Employment Type

Minimum Salary

Excluded Companies — future

Maximum Applications per day/week — recommended

Candidate should always understand:

Where AI applied

Why AI applied

When AI applied

Candidate can disable AI Apply anytime.

Employers/jobs may separately decide whether automated applications are accepted.

==================================================
PART 16 — CAREER INTELLIGENCE
==================================================

Create a future-ready Career Intelligence area.

Modules:

Career Strength

Career Path

Skill Gap Analysis

Salary Intelligence

Market Demand

Career Readiness

Potential Next Roles


CAREER PATH

Visualize:

Current Role

Potential Next Role

Future Role

Leadership / Specialist paths

Show:

Readiness

Missing Skills

Experience Gap

Qualifications

Potential actions

Do not create fake functionality if not implemented.

Use intelligent preview states.

==================================================
PART 17 — SKILLS & ASSESSMENTS
==================================================

Create:

My Skills

Skill Assessments

Cognitive Assessment

Certifications

Badges


MY SKILLS

Separate:

Confirmed Skills

Verified Skills

Suggested Skills


ASSESSMENTS

Cards:

Assessment Name

Type

Duration

Difficulty

Status

Score

Completed Date

Retake Eligibility


Assessment types:

Technical Skills

Functional Skills

Communication

Role-Specific

Cognitive / Reasoning


COGNITIVE ASSESSMENTS

May include:

Logical Reasoning

Numerical Reasoning

Verbal Reasoning

Pattern Recognition

Problem Solving


IMPORTANT:

Do NOT represent cognitive score as a person's overall intelligence or personal worth.

Present it as role-relevant cognitive assessment information where appropriate.

==================================================
PART 18 — BADGES & VERIFICATION
==================================================

Create future-ready verified capability badges.

Examples:

Verified Python

Verified Excel

Advanced English

Problem Solving Assessment

Certification Verified

Clearly distinguish:

Self-Declared

AI-Inferred

Assessment Verified

Credential Verified

This trust layer may become important to employers later.

==================================================
PART 19 — INTERVIEW EXPERIENCE
==================================================

Create future-ready Interview area.

Sections:

Upcoming Interviews

Interview Preparation

AI Practice Interview

Past Interviews

Interview Insights


AI PRACTICE

Candidate can choose:

Target Job

Interview Type

Difficulty

Practice Mode


Future AI can analyze:

Answer Quality

Clarity

Structure

Confidence

Role Knowledge

Communication

Improvement Areas

Never use superficial appearance-based judgments.

==================================================
PART 20 — NOTIFICATIONS
==================================================

Candidate notifications:

Application Updates

Interview Invitations

New Matching Opportunities

Recruiter Activity where allowed

Assessment Results

Profile Recommendations

Career Insights

AI Apply Activity

System Notifications

Allow notification preferences.

==================================================
PART 21 — SETTINGS & PRIVACY
==================================================

Create candidate settings.

Sections:

Account

Security

Profile Visibility

Career Preferences

Job Search Status

AI Apply

Notifications

Email Preferences

Privacy

Data & Consent

Delete Account


PROFILE VISIBILITY

Example controls:

Visible to recruiters

Hidden from current employer — future

Show salary expectations

Show contact information

Allow recruiter contact


Privacy should be clear and candidate-friendly.

==================================================
GLOBAL UX REQUIREMENTS
==================================================

Design all relevant states:

Empty

Loading

Processing

Success

Error

Offline / Connection Error

AI Failure

Resume Parsing Failure

Autosaving

Saved

Permission Error

Expired Session

No Opportunities

No Applications

Incomplete Profile

Future Feature

Do not leave important states undefined.

==================================================
RESPONSIVE DESIGN
==================================================

Candidate experience must be excellent on:

Desktop

Tablet

Mobile

Mobile experience is especially important because many candidates will register, upload CVs, browse jobs and apply from phones.

Do not simply shrink desktop layouts.

Design intentional mobile interactions.

==================================================
ACCESSIBILITY
==================================================

Use accessible:

Contrast

Typography

Form labels

Focus states

Keyboard navigation

Error messages

Touch targets

Progress indicators

Do not rely only on color to communicate status.

==================================================
DESIGN PERSONALITY
==================================================

Candidate Experience should feel:

Premium

Optimistic

Intelligent

Personal

Calm

Trustworthy

Motivating

Modern

Human

Do NOT make it:

Corporate HR software

Overly gamified

Childish

Sci-fi

Neon AI

Generic job board

LinkedIn clone

Dashboard-heavy

Avoid excessive charts.

Use visualization only when it helps candidates understand themselves or take action.

==================================================
CRITICAL PRODUCT DISTINCTION
==================================================

Maintain the distinction between:

PROFILE STRENGTH

"How complete and trustworthy is my Career Profile?"

and

CAREER STRENGTH

"How competitive is my professional position and career readiness?"

These are NOT the same score.

Future AI Matching is also separate:

JOB MATCH SCORE

"How well do I fit this particular opportunity?"

Therefore the platform eventually has three distinct concepts:

Profile Strength
Career Strength
Job Match Score

Do not combine them.

==================================================
AI DESIGN PRINCIPLE
==================================================

AI must not appear as decorative sparkle buttons everywhere.

AI should appear when it creates meaningful value.

Examples:

Resume Understanding

Suggested Skills

Career Insights

Job Matching

Skill Gaps

Career Path

Resume Improvement

Interview Preparation

Next Best Action

AI Apply

AI Career Assistant

AI suggestions must be:

Explainable

Editable where relevant

Dismissible

Transparent

Never silently accepted for important candidate information.

==================================================
FINAL PRODUCT EXPERIENCE
==================================================

The candidate should NOT feel:

"I joined another website to apply for jobs."

The candidate should feel:

"I now have an intelligent system helping me manage and improve my career."

Every major screen should reinforce one or more of these questions:

Where am I?

Where can I go?

What opportunities fit me?

What am I missing?

What should I improve?

What should I do next?

Design the complete Candidate Experience as a coherent journey rather than disconnected pages.

The experience should naturally evolve from:

Visitor

→ Account

→ Verified Candidate

→ Resume Understanding

→ Career Profile

→ Career Home

→ Opportunities

→ Applications

→ Career Intelligence

→ Skills & Assessments

→ Interview Preparation

→ AI Career Assistant

Think deeply beyond these requirements.

If an important UX state, candidate action, privacy control, onboarding improvement, career insight, accessibility consideration, mobile interaction or future-ready component has been missed, add it intelligently.

However, DO NOT add features simply to make the product look complicated.

SIMPLICITY IS CRITICAL.

The finished design should feel like the candidate career platform people would expect in 2035–2050, built with an interface simple enough for anyone to use today.