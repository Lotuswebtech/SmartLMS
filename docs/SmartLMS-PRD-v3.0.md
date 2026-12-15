# SmartLMS — Product Requirements Document

Oct 28, 2026 · vhs

## Document information

This PRD v3.0 turns the approved business requirements in BRD v3.0 into product features, user stories and acceptance criteria for the SmartLMS MVP. Changes in v3.0: a certificate is issued at 75% course completion with required quizzes passed (F5), and the database is PostgreSQL hosted on Railway. Items in [brackets] still need a decision.

|Field|Value|
|---|---|
|Product|SmartLMS — MVP (v1.0)|
|Document version|3.0|
|Organization|Hindu Heritage Foundation of America|
|Project sponsor|Hindu Heritage Foundation of America|
|Product owner|Hindu Heritage Foundation of America|
|Prepared by|VHS Team|
|Source documents|SmartLMS BRD v3.0; SmartLMS FRD v1.0 (MVP)|

**How to read requirement IDs:** each feature requirement (for example F4.3) traces back to a BRD requirement (BR-xx). Priorities use MoSCoW: Must, Should, Could.

## Product overview and goals

SmartLMS is a free, English-language web platform where invited teachers publish structured courses, and students enroll, learn, pass quizzes and earn certificates. It must go live within 8 weeks and serve up to 500 learners in year one.

### Product principles

- **Simple over complete.** Only the core learning loop ships in v1: enroll, learn, take a quiz, earn a certificate.
- **Clean, familiar layout.** A Canvas-style course player on a Moodle-style hierarchy: Category → Course → Module → Lesson → Assessment.
- **Low running cost.** Video is embedded from external hosts; the platform stores only PDFs, images and certificates.
- **Ready for later payments.** Courses carry a price field (always 0 in v1) so paid features can be added without a rebuild.

### Product goals and how we measure them

|BRD objective|Product metric|Target|Measured from|
|---|---|---|---|
|O1 Launch quickly|MVP live in production|Within 8 weeks of kickoff|Release log|
|O2 Reach learners|Registered students|500 in 12 months|Admin analytics (F7)|
|O3 Useful content at launch|Published courses at go-live|[N] (proposed 3–5)|Course list|
|O4 Learners finish|Enrollments that end with a certificate|Proposed: 40% or higher|Admin analytics (F7)|
|O5 Courses teach effectively|Quiz attempts passed within 2 tries|Proposed: 75% or higher|Quiz results (F4)|
|O7 Easy for teachers|Time from invite to first course submitted|Proposed: under 1 working day|Course audit log (F6)|
|O8 Reliable|Monthly uptime|99%|Uptime monitor|

## Personas

Three personas, one per role, guide design decisions. They are illustrative and should be checked with real users during testing.

|Persona|Role|Goals|Frustrations|What SmartLMS must do for them|
|---|---|---|---|---|
|Priya, 24, self-learner|Student|Learn at her own pace on phone or laptop; earn a certificate to show|Scattered links and PDFs; no sense of progress; long sign-ups|1-minute signup, one-click enroll, a clear "continue where I left off", visible progress, an instant certificate|
|Dr. Rao, 52, subject expert|Teacher (invited)|Share knowledge in a structured course without technical help|Complex LMS menus; uploading large videos|Simple course builder, paste a YouTube/Vimeo link, build quizzes quickly, see who is stuck|
|Anita, 38, program coordinator|Administrator|Keep content quality high; report impact to the board and donors|Manual tracking in spreadsheets; no approval control|Invite teachers, review and publish courses in one place, export enrollment and completion numbers|

## Key user flow

A course passes two gates: an admin must approve it before students can see it, and a student must complete 75% of the course and pass the required quizzes before a certificate is issued.

```mermaid
flowchart TD
    subgraph AUTH["✍️ Authoring and review (F6)"]
        T1["📝 Teacher builds course<br/>status: Draft"] --> T2["📤 Submits course<br/>status: In review"]
        T2 --> D1{"Admin approves?"}
        D1 -- "no: changes requested" --> T1
        D1 -- yes --> P1["✅ Published<br/>shown in catalog"]
    end
    subgraph LEARN["🎓 Learning and certification (F2 to F5)"]
        S1["🙋 Student enrolls<br/>free, one click"] --> S2["📚 Learns lessons<br/>auto-marked done"]
        S2 --> D2{"75% + required<br/>quizzes passed?"}
        D2 -- "no: review and retake" --> S2
        D2 -- yes --> C1["🏅 Certificate<br/>PDF, unique code"]
    end
    P1 -- "students find it in the catalog" --> S1

    classDef action fill:#f0f9ff,stroke:#38bdf8
    classDef accepted fill:#f0fdf4,stroke:#22c55e
    classDef critical fill:#fff7ed,stroke:#f97316
    class T1,T2,S1,S2 action
    class P1,C1 accepted
    class D1,D2 critical
```

*Admin approval gates publishing; passing quizzes gates the certificate. Course lifecycle · authoring and review, then learning and certification.*

The top row is the teacher and admin flow (F6); the bottom row is the student flow (F2–F5). Both loops, "changes requested" and "review and retake", send the user back a step instead of ending the journey.

## Information architecture and data model

All content sits in a five-level tree: Category → Course → Module → Lesson → Assessment. A course belongs to one category, and each module and lesson has a fixed position set by the teacher. All data is stored in a PostgreSQL database hosted on Railway.

### Site map (v1)

- Public: Home, Course catalog, Category page, Course landing page, Sign up, Log in, Reset password, Certificate check page, Privacy policy, Terms
- Student: Dashboard, Course player, Quiz, My certificates, Profile
- Teacher: My courses, Course builder (modules, lessons, quizzes), Course reports, Profile
- Admin: Users, Teacher invitations, Course review queue, Categories, Analytics, Site settings

### Core entities

|Entity|Key fields|Notes|
|---|---|---|
|User|id, full name, email, password hash, role (student / teacher / admin), status (active / suspended), created at, last login|One role per user in v1|
|Invitation|id, email, role = teacher, token, expires at, status (sent / accepted / expired / revoked), invited by|Token valid 7 days|
|Category|id, name, slug, description, display order|Admin-managed|
|Course|id, category, owner teacher, title, slug, short summary, description, cover image, syllabus, status (draft / in review / changes requested / published / unpublished), price (0 in v1), certificate enabled, created / published at|Price field supports future paid features (BR-18)|
|Module|id, course, title, position||
|Lesson|id, module, title, type (video / reading / pdf / quiz), position, content (video URL, rich text, or PDF file), estimated minutes||
|Quiz|id, lesson, pass mark % (default 70), max attempts (default unlimited), shuffle questions (yes / no), required for certificate (yes / no)||
|Question|id, quiz, text, options (2–6), correct option, explanation (optional), position|Single correct answer in v1|
|Enrollment|id, user, course, enrolled at, progress %, status (active / completed), completed at|One per user per course|
|Lesson progress|enrollment, lesson, status (not started / completed), completed at, last video position||
|Quiz attempt|id, enrollment, quiz, answers, score %, passed, started / submitted at||
|Certificate|id, unique code, enrollment, issued at, PDF file|Code shown on the PDF and checkable online|
|Discussion post|id, course, author, parent post, body, created at, hidden flag|Only if F8.3 is confirmed|
|Audit event|id, actor, action, object, timestamp|Course review and admin actions|

## Roles and permissions

Each user has exactly one role, and every action is checked on the server, not only hidden in the interface. "Own" means only courses the teacher owns.

|Action|Visitor|Student|Teacher|Admin|
|---|---|---|---|---|
|Browse catalog and course landing pages|Yes|Yes|Yes|Yes|
|Check a certificate code|Yes|Yes|Yes|Yes|
|Register as a student|Yes|—|—|—|
|Enroll in a published course|No (asked to sign up)|Yes|No|No|
|View lessons and take quizzes|No|Enrolled courses|Own courses (preview)|All courses (preview)|
|Download own certificates|No|Yes|—|—|
|Create and edit courses|No|No|Own|All|
|Submit a course for review|No|No|Own|—|
|Approve, request changes, publish, unpublish|No|No|No|Yes|
|View course reports (progress, quiz results)|No|No|Own|All|
|Post in course discussions (if F8.3)|No|Enrolled courses|Own courses|All|
|Hide discussion posts (if F8.3)|No|No|Own courses|All|
|Invite teachers; manage users and roles|No|No|No|Yes|
|Manage categories and site settings|No|No|No|Yes|
|View platform analytics|No|No|No|Yes|

## F1 Accounts and access

Students sign themselves up with email and password; teachers join only through an admin invitation; admins manage all accounts. Traces to BR-01, BR-02, BR-03.

### User stories

- As a student, I want to sign up with my name, email and password so I can enroll in courses.
- As any user, I want to reset a forgotten password by email so I don't lose my progress.
- As an admin, I want to invite a teacher by email so only approved people can publish content.
- As an invited teacher, I want to set my password from the invitation link so I can start building a course.
- As an admin, I want to change a user's role or suspend an account so I can keep the platform safe.

### Requirements

|ID|Requirement|Priority|
|---|---|---|
|F1.1|Student signup form: full name, email, password, password confirmation, acceptance of terms and privacy policy|Must|
|F1.2|Email verification link sent at signup; unverified users can log in but cannot enroll until verified|Should|
|F1.3|Password rules: at least 8 characters with at least one letter and one number; stored with a strong one-way hash (e.g., bcrypt or Argon2)|Must|
|F1.4|Login with email and password; "remember me" keeps the session for 30 days, otherwise sessions end after 24 hours of inactivity|Must|
|F1.5|Password reset: emailed link valid for 60 minutes, single use; the response never reveals whether an email is registered|Must|
|F1.6|Lock login for 15 minutes after 5 failed attempts on one account|Should|
|F1.7|Admin invites a teacher by email; invitation link valid 7 days; admin can resend or revoke|Must|
|F1.8|Invited teacher sets name and password from the link; account is created with the Teacher role|Must|
|F1.9|Admin user list with search by name or email and filter by role and status|Must|
|F1.10|Admin can change a user's role, suspend or reactivate an account; suspended users cannot log in|Must|
|F1.11|Profile page: users can edit their name and change their password|Must|
|F1.12|Users can request account deletion; an admin completes it within 30 days|Should|

### Acceptance criteria

- Given a new visitor, when they submit a valid signup form, then a Student account is created and they land on their dashboard.
- Given an email already registered, when someone signs up with it, then signup fails with "An account with this email already exists" and a link to log in.
- Given a reset link older than 60 minutes or already used, when it is opened, then the user sees "This link has expired" and can request a new one.
- Given a student account, when it tries to open any teacher or admin page by URL, then access is denied (403) and nothing is shown.
- Given an invitation older than 7 days, when the teacher opens it, then they see that it expired and are told to contact the admin.

## F2 Catalog, search and enrollment

Anyone can browse and search published courses; a logged-in student enrolls for free in one click. Traces to BR-07, BR-08.

### User stories

- As a visitor, I want to browse courses by category so I can find something relevant.
- As a visitor, I want to search by keyword so I can find a specific topic quickly.
- As a visitor, I want a course page showing what I'll learn, the syllabus and the teacher, so I can decide to enroll.
- As a student, I want to enroll in one click and start the first lesson right away.

### Requirements

|ID|Requirement|Priority|
|---|---|---|
|F2.1|Catalog page lists published courses as cards: cover image, title, category, teacher name, number of lessons, estimated total time|Must|
|F2.2|Filter by category; categories listed in admin-set order|Must|
|F2.3|Keyword search over course title, summary and description; results within 1 second for the v1 catalog size|Must|
|F2.4|Sort by newest or title (A–Z)|Could|
|F2.5|Course landing page: title, cover, summary, full description, "What you'll learn", syllabus (modules and lesson titles), teacher name and bio, estimated time, whether a certificate is offered, and an Enroll button|Must|
|F2.6|Visitor clicking Enroll is sent to sign up or log in, then returned to the course and enrolled automatically (after email verification, if F1.2 is built)|Must|
|F2.7|Enrolled students see "Continue learning" instead of Enroll, linking to their last lesson|Must|
|F2.8|Enrollment is free and immediate; no capacity limits in v1|Must|
|F2.9|Students can unenroll; progress is kept if they enroll again|Could|
|F2.10|Each course landing page has a shareable URL with title, description and cover for link previews|Should|

### Acceptance criteria

- Given a course is not published, when a visitor opens its URL, then they see "Course not found" (404).
- Given a search with no matches, when it runs, then the page shows "No courses found" and a link to browse all courses.
- Given a logged-out visitor clicks Enroll and then signs up, when signup completes, then they are enrolled and land on lesson 1 of that course.
- Given a student is already enrolled, when they click Enroll again, then no duplicate enrollment is created.

## F3 Student dashboard and course player

The dashboard shows each enrolled course with its progress, and the player uses a two-column layout that marks lessons complete without extra clicks. Traces to BR-09, BR-11.

### User stories

- As a student, I want my dashboard to show my courses and progress so I know what to do next.
- As a student, I want to jump back to where I stopped with one click.
- As a student, I want a sidebar of modules and lessons so I always know where I am in the course.
- As a student, I want lessons to be marked complete on their own so my progress is accurate without extra work.

### Dashboard requirements

|ID|Requirement|Priority|
|---|---|---|
|F3.1|"My enrolled courses" as cards: cover, title, progress bar with %, and a "Continue" button to the next incomplete lesson|Must|
|F3.2|Separate "Completed" group with a "Download certificate" link on each card|Must|
|F3.3|Recent activity: the last 5 lessons completed or quizzes taken, with dates|Should|
|F3.4|Empty state for new students with a link to the catalog|Must|

### Course player requirements

|ID|Requirement|Priority|
|---|---|---|
|F3.5|Left sidebar lists modules and their lessons in order, with a type icon and a completed check mark; modules can be collapsed; the whole sidebar can be hidden|Must|
|F3.6|Right pane shows the current lesson, with Previous and Next buttons at the bottom|Must|
|F3.7|Video lessons embed YouTube (unlisted), Vimeo, or a direct MP4 URL in a responsive player|Must|
|F3.8|Reading lessons show formatted rich text (headings, lists, bold, links, images)|Must|
|F3.9|PDF lessons show the file in an embedded viewer with a download button (teacher can turn download off)|Must|
|F3.10|Video lesson completes automatically when 90% of the video has been played|Must|
|F3.11|Reading and PDF lessons complete automatically when the student clicks Next, or after scrolling to the end of reading content|Must|
|F3.12|Quiz lessons complete when the student passes the quiz (see F4)|Must|
|F3.13|Lessons can be opened in any order (no locking) in v1|Must|
|F3.14|The player remembers the last lesson opened and, for MP4 and where the host allows, the video position|Should|
|F3.15|On screens under 768 px wide, the sidebar becomes a slide-out menu and content fills the screen|Must|

### Acceptance criteria

- Given a student watches 90% of a video lesson, when that point is reached, then the lesson shows a check mark and course progress updates without a page reload.
- Given a student clicks Next on a reading lesson, when the next lesson opens, then the reading lesson is marked complete.
- Given a student returns to a course, when they click Continue on the dashboard, then the first incomplete lesson opens (or the last one opened, if F3.14 is built).
- Given a phone-sized screen, when the player opens, then the lesson content is readable without horizontal scrolling.

## F4 Quiz engine

Quizzes are multiple choice with one correct answer, graded instantly against a pass mark the teacher sets (default 70%), with retakes allowed. Traces to BR-10.

### User stories

- As a teacher, I want to build a multiple-choice quiz quickly and set its pass mark.
- As a student, I want my score straight away, with what I got wrong, so I can learn from it.
- As a student, I want to retake a quiz I failed.

### Requirements

|ID|Requirement|Priority|
|---|---|---|
|F4.1|A quiz is a lesson type inside a module; a module can hold several quizzes|Must|
|F4.2|Each question has text, 2–6 answer options, exactly one correct option, and an optional explanation|Must|
|F4.3|Teacher sets per quiz: pass mark % (default 70, range 1–100), maximum attempts (default unlimited), shuffle question order (on/off), and "required for certificate" (default on)|Must|
|F4.4|Students see all questions on one page and submit once; all questions must be answered before submitting|Must|
|F4.5|Grading is automatic on submit: score % = correct answers ÷ total questions × 100, rounded to the nearest whole number; pass if score ≥ pass mark|Must|
|F4.6|Results screen shows score, pass or fail, and for each question the student's answer, whether it was right, and the explanation|Must|
|F4.7|The correct answer for a missed question is shown only after the student passes or has used all attempts|Should|
|F4.8|"Retake" button while attempts remain; every attempt is saved; the best score counts|Must|
|F4.9|If maximum attempts are used without a pass, the student sees "Contact your teacher"; the teacher or admin can grant extra attempts|Should|
|F4.10|Answers are checked on the server; correct answers are never sent to the browser before submission|Must|
|F4.11|A teacher can preview and take their own quiz without the attempt being recorded|Should|
|F4.12|Questions cannot be edited while a quiz has student attempts unless the teacher confirms; past scores stay as recorded|Should|

### Acceptance criteria

- Given a quiz with 10 questions and a 70% pass mark, when a student gets 7 right, then the score is 70% and the result is Pass.
- Given a student gets 6 of 10 right, when results show, then the result is Fail and a Retake button appears (if attempts remain).
- Given a student passed with 80% and later retakes and scores 60%, when progress is calculated, then the quiz stays passed with a best score of 80%.
- Given a student opens a quiz, when the page source or network traffic is inspected, then the correct answers are not present.

## F5 Progress, completion and certificates

A PDF certificate with a unique, checkable code is issued automatically once a student has completed 75% of a course's lessons and passed every required quiz. The remaining lessons stay open, and progress keeps counting up to 100%. Traces to BR-11, BR-12, BR-16.

### Progress and certificate rules

```math
\text{Progress \%} = \frac{\text{completed lessons}}{\text{total lessons in the course}} \times 100
```

- Progress is rounded down to a whole number.
- A quiz marked "required for certificate" counts as complete only when passed. An optional quiz counts as complete after its first submission, pass or fail.
- A certificate is earned when both conditions are met: progress is 75% or more, **and** every required quiz in the course is passed, wherever it sits in the course.
- When the certificate is earned, the enrollment status becomes Completed. This is the figure used for completion rates (F7) and BRD objective O4.
- After that, the student can keep learning; reaching 100% does not issue a second certificate.
- If a teacher adds lessons after a student earned a certificate, the student keeps it; the new lessons show as not done.
- The 75% threshold applies to every course in v1 and is stored as a single platform setting.

### Requirements

|ID|Requirement|Priority|
|---|---|---|
|F5.1|Progress % is recalculated and saved each time a lesson is completed, and shown on the dashboard, course player and teacher reports|Must|
|F5.2|The certificate rule is checked after every lesson completion and quiz pass; when met, the enrollment is marked Completed with a date, and the student sees a congratulations screen with a "Download certificate" button and a note that the remaining lessons stay available|Must|
|F5.3|When progress is 75% or more but a required quiz is not yet passed, the dashboard and player show "Pass [quiz name] to get your certificate" with a link to that quiz|Must|
|F5.4|Certificate PDF (A4 / US Letter landscape) shows: organization name and logo, student's full name, course title, completion date, teacher name, an authorized signature image, and the unique certificate code|Must|
|F5.5|Certificate is generated once, stored, and the same file is served on every download|Must|
|F5.6|Certificate code is random and hard to guess (e.g., 10 characters such as SL-7KQ2-M9XA)|Must|
|F5.7|Public "Check a certificate" page: entering a code shows the student name, course and date, or "No certificate found"|Should|
|F5.8|"My certificates" page lists all of a student's certificates|Must|
|F5.9|Teachers can turn certificates off for a course (e.g., a short intro course)|Should|
|F5.10|The certificate threshold (default 75%) is stored as a platform setting so it can be changed later without code changes; it is not editable in the v1 interface|Should|
|F5.11|If a student changes their name, existing certificates keep the original name; an admin can reissue on request|Could|
|F5.12|Admin can revoke a certificate; the check page then shows it as revoked|Could|

### Acceptance criteria

- Given a course with 20 lessons, when a student completes 7, then progress shows 35%.
- Given a course with 20 lessons, when a student completes 15 (75%) and has passed all required quizzes, then a certificate is issued within 10 seconds and appears on the dashboard.
- Given a student has completed 16 of 20 lessons (80%) but has not passed one required quiz, when progress is shown, then no certificate is issued and the message names the quiz to pass.
- Given a student has 14 of 20 lessons done (70%) and all required quizzes passed, when progress is shown, then no certificate is issued yet.
- Given a student already has a certificate, when they complete the remaining lessons, then progress shows 100% and no second certificate is created.
- Given a valid certificate code, when it is entered on the check page, then the matching student name, course and date are shown.

## F6 Course authoring and publishing

Teachers build courses in a simple builder and submit them for review. Only an admin can publish, so no course reaches students without a check. Traces to BR-04, BR-05, BR-06.

### User stories

- As a teacher, I want to create a course and arrange its modules and lessons by dragging them.
- As a teacher, I want to add a video by pasting a YouTube or Vimeo link instead of uploading a large file.
- As a teacher, I want to preview my course as a student would see it before I submit.
- As an admin, I want a review queue where I can publish a course or send it back with comments.

### Course status

|Status|Who sets it|Visible to students|Teacher can edit|
|---|---|---|---|
|Draft|Created by teacher|No|Yes|
|In review|Teacher submits|No|No (locked until reviewed)|
|Changes requested|Admin, with a comment|No|Yes, then resubmits|
|Published|Admin approves|Yes|Yes — see F6.12|
|Unpublished|Admin|No (enrolled students keep read access to their progress and certificates)|Yes|

### Requirements

|ID|Requirement|Priority|
|---|---|---|
|F6.1|Teacher creates a course with title, category, summary (max 200 characters), description, "What you'll learn" bullets, cover image (JPG/PNG, max 2 MB), and certificate on/off|Must|
|F6.2|Add, rename, delete and reorder modules and lessons by drag and drop|Must|
|F6.3|Video lesson: paste a YouTube (unlisted) or Vimeo URL, or a direct MP4 URL; the builder validates the link and shows a preview|Must|
|F6.4|Reading lesson: rich text editor with headings, bold, italic, lists, links, images and embedded quotes|Must|
|F6.5|PDF lesson: upload a PDF up to 20 MB; option to allow or block download|Must|
|F6.6|Quiz lesson: question builder as specified in F4|Must|
|F6.7|Changes save automatically every 10 seconds and on leaving a field|Should|
|F6.8|"Preview as student" opens the course in the player without recording progress|Must|
|F6.9|"Submit for review" checks the course has at least 1 module, 1 lesson in each module, a cover and a summary, and lists anything missing|Must|
|F6.10|Admin review queue lists submitted courses with teacher, date and a preview link; actions: Publish, or Request changes with a required comment|Must|
|F6.11|Teacher gets an email and an on-screen notice when a course is published or changes are requested|Should|
|F6.12|Edits to a published course go live immediately for text fixes; adding or removing lessons or quizzes needs admin re-approval|Should|
|F6.13|Admin can unpublish a course and reassign its owner|Must|
|F6.14|Course status changes and admin actions are written to an audit log|Should|

### Acceptance criteria

- Given a teacher pastes an invalid video link, when they save, then the builder shows "We couldn't load this video" and does not save the lesson.
- Given a course missing a cover image, when the teacher clicks Submit, then submission is blocked and the missing item is listed.
- Given an admin requests changes with a comment, when the teacher opens the course, then the comment is shown at the top and the course is editable again.
- Given a course is In review, when a student searches the catalog, then the course does not appear.

## F7 Reporting and analytics

Teachers see who is progressing in their own courses, and admins see platform-wide numbers they can export for donor reports. Traces to BR-13, BR-14.

### Teacher course report

|ID|Requirement|Priority|
|---|---|---|
|F7.1|Summary per course: enrolled students, completed, completion rate %, average progress %|Must|
|F7.2|Student list: name, email, enrolled date, progress %, last activity date, status; sortable and searchable|Must|
|F7.3|Per-quiz results: attempts, average score, pass rate, and the 3 questions most often answered wrong|Should|
|F7.4|Lesson drop-off: how many students completed each lesson, in course order|Should|
|F7.5|Export the student list as CSV|Should|

### Admin analytics

|ID|Requirement|Priority|
|---|---|---|
|F7.6|Headline numbers: total students, teachers, published courses, enrollments, completions, certificates issued|Must|
|F7.7|Filter all numbers by date range (default last 30 days, plus "all time")|Must|
|F7.8|New signups and enrollments per week, as a chart|Should|
|F7.9|Course table: enrollments, completion rate, average quiz score per course|Must|
|F7.10|Export analytics as CSV for donor and board reports|Must|
|F7.11|Website traffic analytics through a free, privacy-friendly tool (page views, visitors)|Could|

### Definitions

- **Completion rate** = enrollments with status Completed (certificate earned, see F5) ÷ all enrollments in the course or period.
- **Active student** = a student who completed a lesson or quiz in the last 30 days.
- All numbers exclude teacher and admin preview activity.

### Acceptance criteria

- Given 40 enrollments and 10 completions in a course, when the teacher opens the report, then completion rate shows 25%.
- Given a teacher, when they open reports, then only their own courses are listed.
- Given an admin exports analytics, when the CSV opens in a spreadsheet, then it has one row per course with the same numbers shown on screen.

## F8 Site settings, bulk upload and course discussions

Admins control branding, categories and email content without code. Bulk upload gets launch content in fast. Course discussions are a "Could" until the sponsor decides. Traces to BR-03, BR-15, BR-17.

### F8.1 Site settings (Must)

- Site name, logo, favicon, primary color, footer text and contact email
- Categories: create, rename, reorder, delete (only when empty)
- Certificate template: logo, signatory name, title and signature image
- Editable email templates: welcome, email verification, password reset, teacher invitation, course published, changes requested, certificate issued
- Privacy policy and terms of use pages, editable as rich text

### F8.2 Bulk course upload (Should)

- Admin uploads one JSON file per course containing the course, its modules, lessons (video URL or rich text) and quizzes with questions.
- PDFs and cover images are uploaded separately and referenced by file name.
- The import validates the whole file first and reports every error with its location (e.g., "Module 2, Lesson 3: video URL missing"); nothing is saved if there are errors.
- Imported courses arrive as Drafts owned by a chosen teacher, so the normal review flow still applies.
- A sample template and field guide are provided. The format is final once the development team confirms it (see Open questions).

### F8.3 Course discussions (Could — pending sponsor decision)

- One discussion board per course, visible only to enrolled students, the course teacher and admins.
- Students and teachers can start a thread and reply; plain text with links, one level of replies.
- Teacher and admins can hide a post; hidden posts are kept for audit.
- Email notice to the teacher when a new thread is started (can be turned off).
- If deferred, the course landing page can show a contact email for questions instead.

### Acceptance criteria

- Given an admin uploads a valid course JSON, when the import finishes, then the course appears as a Draft with every module, lesson and question in the right order.
- Given a file with an error in one lesson, when it is uploaded, then nothing is imported and the error is listed with its location.
- Given an admin changes the primary color, when any page reloads, then the new color is used across the site.

## Non-functional requirements

Each target below is testable before launch, and each one makes a BRD non-functional requirement measurable.

|ID|Area|Requirement|How it is verified|
|---|---|---|---|
|NFR-1|Performance|Pages reach Largest Contentful Paint in under 2.5 s, and API responses take under 500 ms at the 95th percentile, on a 4G connection|Lighthouse and load test|
|NFR-2|Capacity|50 users at once with no errors and response times within NFR-1; 500 registered users; data model works for 5,000|Load test with 50 virtual users|
|NFR-3|Availability|99% monthly uptime; maintenance announced 48 hours ahead|Uptime monitor|
|NFR-4|Security|HTTPS only (HSTS on); passwords hashed with bcrypt or Argon2; server-side role checks on every request; protection against the OWASP Top 10 (SQL injection, XSS, CSRF)|Security checklist and automated scan before launch|
|NFR-5|Privacy|Collect only name, email and learning activity; no third-party ad trackers; privacy policy and terms published; account deletion on request (F1.12); follow [Jurisdiction] data protection rules|Privacy review|
|NFR-6|Accessibility|WCAG 2.1 AA basics: keyboard navigation, visible focus, alt text on images, 4.5:1 color contrast, labels on form fields, captions supported in video players|Automated audit plus manual keyboard test|
|NFR-7|Compatibility|Latest two versions of Chrome, Edge, Firefox and Safari; iOS Safari and Android Chrome; screens from 360 px wide|Cross-browser test|
|NFR-8|Backup and recovery|Daily automatic backups of the Railway PostgreSQL database and of uploaded files, kept 30 days; restore tested once before launch; recovery within 24 hours, losing at most 24 hours of data|Restore drill|
|NFR-9|Cost|Monthly running cost under the budget set in BRD O6 ([$X]); free tiers used where possible|Monthly cost review|
|NFR-10|Maintainability|Code in a shared repository with a README, setup steps and environment notes; automated tests for progress, quiz grading and certificate logic|Code review|
|NFR-11|Monitoring|Error logging and alerts to the dev team for server errors and downtime|Alert test|
|NFR-12|Email delivery|Transactional emails delivered within 2 minutes, sent from the organization's domain with SPF and DKIM set up|Test sends|

## Release plan and MVP acceptance criteria

All "Must" requirements ship at go-live at the end of week 8, following the BRD timeline. "Should" items ship if time allows, otherwise in v1.1. "Could" items wait for v1.1 or later.

|Release|Contents|Target|
|---|---|---|
|v1.0 MVP|All Must requirements in F1–F8 and NFR-1 to NFR-12|End of week 8|
|v1.0 stretch|Should items, built in this order: F8.2 bulk upload, F5.6 certificate check, F7.3/F7.4 quiz and drop-off reports, F1.2 email verification, F6.12 live edits, F3.14 resume position|In v1.0 if time allows, otherwise v1.1|
|v1.1|Remaining Should items; F8.3 discussions if approved; Could items chosen by the product owner|About 4 weeks after launch|
|Phase 2|Paid features (paid certificates or donations), Urdu and other languages, open teacher applications, more question types|To be planned from v1 usage data|

F8.2 bulk upload comes first among the stretch items because launch content depends on it. If it slips, admins enter launch courses by hand through the builder.

### MVP is accepted for launch when:

- Every Must requirement passes its acceptance criteria in user acceptance testing (UAT)
- At least [N] launch courses are published, each reviewed by an admin
- A full student journey is tested end to end: sign up → enroll → complete 75% of lessons and pass required quizzes → download certificate → finish the remaining lessons
- Pages pass the NFR-1 speed targets and the 50-user load test
- Security checklist and automated scan show no high or critical issues
- Backup restore has been tested successfully
- Privacy policy, terms of use, and certificate template are approved by the sponsor
- Admin and teacher quick-start guides are written
- Sponsor signs off go-live

## Out of scope for v1

These match the BRD exclusions and are not built in v1, even if time allows.

- Payments, paid courses, subscriptions, paid certificates (the price field exists but is always 0)
- Languages other than English, including Urdu
- Open teacher signup or applications
- Native iOS or Android apps (the web app is mobile-friendly instead)
- Question types other than single-answer multiple choice; essays, assignments, file submissions
- Lesson locking or prerequisites between lessons or courses
- Live classes, video conferencing, chat or direct messages
- Video hosting or transcoding on SmartLMS's own servers
- SCORM/xAPI, single sign-on, or integrations with other LMS or HR systems
- Gamification: badges, points, leaderboards
- Multiple roles per user, or co-teachers on one course

## Open questions

These decisions are needed before the build starts in week 3. Defaults are written into this PRD so work can continue if a decision is late.

- **Tech stack** (development team): framework and app hosting for an 8-week build by volunteers. Decided: PostgreSQL on Railway for the database; the rest is to be decided at the developer sync.
- **Video hosting** (development team): confirm third-party embedding. Default in this PRD: YouTube unlisted or Vimeo, with MP4 links as a fallback (F3.7, F6.3).
- **Bulk upload format** (development team): confirm JSON. Default in this PRD: one JSON file per course (F8.2).
- **Course discussions** (sponsor): in v1 or v1.1? Default: v1.1 (F8.3 is Could).
- **Launch courses** (sponsor): how many, and who owns each one's content? Needed for the [N] in the MVP acceptance list.
- **Email verification** (product owner): require verification before enrolling (F1.2)? Default: yes, if built in v1.0.
- **Certificate design** (sponsor): logo, signatory name and title, signature image.
- **Budget ceiling** (sponsor): monthly running cost limit [$X].
- **Data protection** (sponsor): which rules apply ([Jurisdiction]), and who approves the privacy policy.
- **Kickoff date** (sponsor): starts the 8-week clock.
