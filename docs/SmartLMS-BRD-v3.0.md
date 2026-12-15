# SmartLMS — Business Requirements Document

Oct 19, 2026 · vhs

## Document control

This is v3.0 of the BRD (changes since v2.0: certificates are issued at 75% course completion under BR-12, and the database is PostgreSQL hosted on Railway), based on the SmartLMS Functional Requirements Document v1.0 (MVP). Items in [brackets] are placeholders to fill in before sign-off.

|Field|Value|
|---|---|
|Project|SmartLMS — MVP|
|Document version|3.0|
|Organization|Hindu Heritage Foundation of America|
|Project sponsor|Hindu Heritage Foundation of America|
|Product owner|Hindu Heritage Foundation of America|
|Prepared by|VHS Team|
|Source document|SmartLMS FRD v1.0 (MVP)|

## Executive summary

Hindu Heritage Foundation of America will launch SmartLMS, a free, lightweight learning platform, within 8 weeks for up to 500 learners in its first year. It gives students structured courses with video, reading material, quizzes and certificates, at very low running cost.

SmartLMS borrows Canvas's clean layout and Moodle's clear course hierarchy, but drops the setup and upkeep those platforms need. The MVP is free to learners, English-only, and courses come from teachers the organization invites. The platform will be built so paid features can be added in a later phase without a rebuild.

## Business problem and opportunity

Small nonprofits need to deliver structured courses, but full LMS platforms cost too much to run and are too complex for a small team.

### Problem

- Full platforms such as Moodle and Canvas need server administration, plugin upkeep and training that a volunteer team cannot sustain.
- Hosted commercial LMS products charge per user or per seat, which a free education program cannot fund.
- Ad-hoc tools (video links, shared PDFs, form-based quizzes) give learners no clear path, no progress tracking and no proof of completion.
- Without data, the organization cannot show funders how many people learned and finished.

### Opportunity

- A focused platform covering only the core learning loop: enroll, learn, take a quiz, earn a certificate.
- Learners stay motivated through visible progress and certificates they can share.
- Completion data supports reporting to donors and partners.
- A foundation for optional paid features later, such as paid certificates, to help cover running costs.

## Business objectives and success metrics

The MVP succeeds if it goes live within 8 weeks, reaches 500 registered learners in year one, and runs on a near-zero budget. Targets marked "proposed" need confirmation from the sponsor.

|#|Objective|Success metric|Target|
|---|---|---|---|
|O1|Launch quickly|MVP live in production|Within 8 weeks of kickoff|
|O2|Reach learners|Registered students|500 in first 12 months|
|O3|Launch with useful content|Published courses at go-live|[N] courses (proposed: 3–5)|
|O4|Learners finish what they start|Course completion rate (enrolled → certificate)|Proposed: 40% or higher|
|O5|Courses teach effectively|Quiz pass rate within 2 attempts|Proposed: 75% or higher|
|O6|Keep running costs minimal|Monthly hosting and services cost|Proposed: under [$X] per month|
|O7|Easy for teachers|Time for an invited teacher to publish a first course|Proposed: under 1 day of work, no developer help|
|O8|Reliable for learners|Platform uptime|Proposed: 99% monthly|

## Scope

The MVP covers the core learning loop: a free web platform where invited teachers publish courses and students enroll, learn, take quizzes and earn certificates.

### In scope (MVP)

- Responsive web application for desktop and mobile browsers, in English
- Three roles: Student, Teacher, Administrator
- Email/password registration for students, password reset, admin-managed roles
- Teacher accounts created by admin invitation only
- Content structure: Category → Course → Module → Lesson → Assessment
- Lesson types: embedded video (YouTube unlisted, Vimeo, or MP4), rich text, embedded PDF, multiple-choice quiz
- Admin review and publishing of courses
- Public course catalog with category browsing, search, and course landing pages
- Free, one-click enrollment
- Student dashboard with enrolled courses, progress per course, recent activity, certificates
- Canvas-style course player with automatic lesson completion
- Quiz engine with automatic grading, pass threshold, and retakes
- Automatic PDF certificates once a student completes 75% of a course
- Completion reports for teachers and basic platform analytics for admins

### Out of scope (MVP)

- Payments, paid courses, subscriptions or paid certificates
- Languages other than English, including Urdu
- Open teacher signup
- Native mobile apps
- Question types other than multiple choice (essays, file uploads, assignments)
- Live classes, video conferencing, or messaging
- SCORM/xAPI packages, integrations with other LMS or HR systems
- Gamification (badges, points, leaderboards)

### Future phases (candidates)

- Optional paid features to cover costs, such as paid certificates or donations
- Urdu and other languages
- Open teacher applications with admin approval
- More assessment types and graded assignments
- Certificate verification page for employers and partners

## Stakeholders and user roles

The sponsor owns the business case and sign-off. Three user roles cover everyone who uses the platform.

### Stakeholders

|Stakeholder|Interest|Responsibility|
|---|---|---|
|Project sponsor — Hindu Heritage Foundation of America|Mission impact, cost, reporting to funders|Approves the BRD, budget, and go-live|
|Product owner — Hindu Heritage Foundation of America|Platform meets learner and teacher needs|Prioritizes requirements, accepts delivered features|
|Development team (volunteer) — [Names]|Clear, buildable scope within 8 weeks|Builds, tests, deploys, and maintains the platform|
|Administrators — [Names]|Easy control of users and content|Invite teachers, review and publish courses, run reports|
|Teachers (invited)|Simple course building, insight into learner progress|Create and maintain course content and quizzes|
|Students|Free, easy learning with recognized completion|Enroll, complete lessons and quizzes|
|Donors and partners|Evidence of reach and outcomes|Receive impact reports built on platform data|

### User roles

|Role|How they get access|What they can do|
|---|---|---|
|Student|Self-registration with email and password|Browse and enroll in courses, watch videos, read materials, take quizzes, track progress, download certificates|
|Teacher|Invited by an administrator|Create and edit courses, upload videos and PDFs, build quizzes, submit courses for publishing, view completion rates, manage course discussions|
|Administrator|Set up by the organization|Manage users and roles, invite teachers, approve and publish courses, view platform analytics, manage site settings|

## High-level business requirements

The MVP has 13 "Must" requirements that cover the full learning loop; the rest can slip past launch if time runs short. Priorities use MoSCoW (Must, Should, Could). Detailed behavior belongs in the PRD.

|ID|Requirement|Business rationale|Priority|
|---|---|---|---|
|BR-01|Students can register with email and password and reset a forgotten password|Self-service access with no admin effort|Must|
|BR-02|Teacher accounts are created only by administrator invitation|Keeps content quality and trust under control|Must|
|BR-03|Administrators can manage user accounts and assign roles|Basic platform governance|Must|
|BR-04|Content follows the hierarchy Category → Course → Module → Lesson → Assessment|Consistent, easy-to-navigate course structure|Must|
|BR-05|Teachers can build lessons from embedded video, rich text, PDF, and quizzes|Covers the main content formats teachers already have|Must|
|BR-06|Courses go public only after an administrator approves and publishes them|Quality check before learners see content|Must|
|BR-07|Anyone can browse a public catalog by category, search it, and view a course landing page|Lets learners find courses and helps outreach|Must|
|BR-08|Students enroll in any published course for free with one click|Removes barriers in line with the nonprofit mission|Must|
|BR-09|Students learn in a two-column course player; lessons are marked complete automatically|Clear navigation and accurate progress without extra clicks|Must|
|BR-10|Quizzes are graded automatically, with a pass threshold per quiz (default 70%) and retakes allowed|Measures learning with no grading workload for teachers|Must|
|BR-11|Students see a progress percentage for each enrolled course on their dashboard|Keeps learners motivated to finish|Must|
|BR-12|A PDF certificate is generated automatically when a student completes 75% of a course and passes the required quizzes|Recognizes achievement; a key motivator|Must|
|BR-13|Teachers can see completion rates and progress for their courses|Helps teachers improve content and support learners|Must|
|BR-14|Administrators can see platform analytics: users, enrollments, completions, certificates issued|Supports impact reporting to donors|Should|
|BR-15|The initial course content can be loaded in bulk|Makes the 8-week launch with ready content realistic|Should|
|BR-16|Each certificate carries a unique ID that can be checked|Builds trust in certificates; prepares for future verification|Should|
|BR-17|Teachers can run a discussion area for each course|Peer support and Q&A (listed in the FRD role table, but not specified as a module)|Could — to confirm|
|BR-18|The data model allows a course price or paid add-on to be introduced later|Avoids a rebuild when paid features arrive|Should|

## Non-functional business requirements

The platform must be fast, secure and cheap to run on a volunteer budget. Exact thresholds will be confirmed in the PRD.

|Area|Requirement|
|---|---|
|Performance|Pages load in under 3 seconds on a typical broadband or 4G connection. Video streams from an external host so platform bandwidth stays low.|
|Capacity|Supports 500 registered users and around 50 at the same time at launch, and can grow to about 5,000 users without a redesign.|
|Availability|99% monthly uptime, with planned maintenance outside peak learning hours.|
|Security|HTTPS everywhere, securely hashed passwords, role-based access so each role sees only what it should.|
|Privacy|Collect only the personal data needed (name, email, learning progress). Follow the data protection rules of [Jurisdiction]. Publish a privacy policy at launch.|
|Usability|Learners and teachers can use core features without training. Works on desktop and mobile browsers. Follows basic WCAG 2.1 AA accessibility practices.|
|Cost|Prefer free and open-source tools and free hosting tiers. Monthly running cost stays within the agreed budget (O6).|
|Maintainability|A simple, well-documented stack that a small volunteer team can support and hand over.|
|Backup and recovery|Daily automated backups of data and uploaded files, with a restore tested before launch.|

## Assumptions, constraints and dependencies

The 8-week plan depends on a volunteer team, ready course content, and free third-party video hosting.

### Assumptions

- Course content (videos, PDFs, quiz questions) for the launch courses is ready or nearly ready by week 6.
- Teachers can upload their own videos to YouTube (unlisted) or Vimeo, or provide MP4 files.
- Learners have internet access good enough to stream video.
- One administrator can review and publish courses within 2 working days of submission.
- Certificates are issued by the organization but are not accredited qualifications.

### Constraints

- Timeline: MVP live within 8 weeks.
- Budget: very low, volunteer-built; free tools and hosting tiers preferred.
- Team: volunteer developers with limited weekly hours.
- Language: English only at launch.
- Scale: designed for fewer than 500 users in year one.

### Dependencies

- Third-party video hosts (YouTube, Vimeo) and their embedding terms.
- An email delivery service for registration, password reset, and teacher invitations.
- PostgreSQL database hosted on Railway, plus application hosting and file storage for PDFs and certificates.
- A domain name and SSL certificate.
- Sponsor sign-off of this BRD before the PRD and build start.

## Risks and mitigations

The biggest risks are scope creep and limited volunteer time against the 8-week deadline; strict MoSCoW priorities are the main defense.

|Risk|Impact|Likelihood|Mitigation|
|---|---|---|---|
|Scope grows beyond the MVP|Launch slips past 8 weeks|High|Freeze scope at BRD sign-off; new ideas go to the future-phase list; "Should" and "Could" items drop first|
|Volunteer developers have less time than planned|Delays, unfinished features|Medium|Weekly check-ins; build "Must" items first; consider ready-made components or an existing open-source base|
|Course content not ready at launch|Platform goes live with little to learn|Medium|Assign content owners per course; content deadline in week 6; launch with fewer, complete courses|
|Low completion rates|Weak impact story for donors|Medium|Short modules, visible progress, certificates; review completion data monthly|
|Video host changes terms or removes videos|Broken lessons|Low|Support MP4 as a fallback; keep original video files|
|Data breach or account misuse|Loss of trust, legal exposure|Low|HTTPS, hashed passwords, role-based access, admin-only teacher accounts, backups|
|Running costs grow with usage|Budget overrun|Low|Free tiers, external video hosting, monthly cost review|
|Adding payments later needs major rework|Delays phase 2|Medium|BR-18: design the data model for pricing from the start|

## Timeline and milestones

The MVP goes live at the end of week 8. The plan only holds if the BRD and PRD are approved by the end of week 1.

```mermaid
timeline
    title Go-live at the end of week 8, one week after UAT sign-off
    Week 1 : Discovery and sign-off : Gate - BRD and PRD approved
    Week 2 : Design and technical setup
    Week 3 : Build core features
    Week 4 : Build core features
    Week 5 : Build core features : Load course content
    Week 6 : Build core features : Load course content : Gate - content ready
    Week 7 : Testing and UAT : Gate - UAT sign-off
    Week 8 : Launch and handover : Go-live
```

*MVP timeline · 6 phases, 4 gates over 8 weeks. Week 1 starts at kickoff (date to be set).*

Building runs in weeks 3–6, with launch content loaded in parallel in weeks 5–6. Week 7 is kept for testing and user acceptance, so any late feature drops to phase 2 rather than squeezing testing.

## Cost considerations

Development is volunteer-built, so the main costs are monthly running costs, kept as close to zero as possible. Amounts are left open until the development team picks the stack and providers.

|Cost item|Low-cost approach|Estimated monthly cost|
|---|---|---|
|Development labor|Volunteer team|$0 (in-kind)|
|Application hosting and database|PostgreSQL on Railway; app hosting on a free or entry-level tier|[TBD]|
|Video hosting|YouTube unlisted (free); Vimeo or MP4 only where needed|[TBD]|
|File storage (PDFs, certificates)|Object storage free tier|[TBD]|
|Transactional email|Free tier of an email delivery service|[TBD]|
|Domain name and SSL|Domain registration; free SSL certificate|[TBD] (domain billed yearly)|
|**Total**||**Target: under [$X] per month**|

One-off costs, such as a paid design template or a short security review, should be approved by the sponsor before they are incurred.

## Open questions

Three technical questions go to the developer sync and six business questions to the sponsor; all should be settled before the PRD is finalized. For the technical ones, the business priorities are an 8-week launch, the lowest running cost, and easy volunteer maintenance.

### For the developer sync

- **Tech stack:** The database is decided (PostgreSQL on Railway). Which framework fits the 8-week timeline and a volunteer team best (for example, Next.js with a Node or Python backend, a monolith, or extending an existing open-source LMS)?
- **Video storage and streaming:** Third-party hosts (YouTube unlisted, Vimeo) or object storage such as AWS S3? Business preference: third-party hosting to keep cost and bandwidth low, with MP4 as a fallback.
- **Bulk upload format:** JSON, CSV, or entering content directly through an admin interface for the initial courses?

### For the sponsor and product owner

- Are course discussions (BR-17) needed at launch, or can they wait for phase 2?
- How many courses must be live at launch, and who owns each one's content?
- What is the monthly budget ceiling ([$X]) for running costs?
- Which data protection rules apply ([Jurisdiction])?
- Which paid features are most likely in phase 2 (paid certificates, donations, paid courses)?
- What is the kickoff date that starts the 8-week clock?

## Approval and sign-off

Signing below approves the scope and business requirements in this BRD as the basis for the PRD and the build.

|Role|Name|Signature|Date|
|---|---|---|---|
|Project sponsor|Hindu Heritage Foundation of America|||
|Product owner|Hindu Heritage Foundation of America|||
|Development lead|[Name]|||
|Administrator representative|[Name]|||
