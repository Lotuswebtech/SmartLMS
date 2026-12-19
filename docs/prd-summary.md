# SmartLMS — condensed spec for developers

Source: SmartLMS PRD v3.0 and BRD v3.0 (Hindu Heritage Foundation of America).

This file is the single reference for implementation. When this file and the PRD disagree, follow the PRD and update this file.

## 1. Product

- Free, English-only web LMS. Up to 500 students in year one, about 50 concurrent users.
- Hierarchy: Category → Course → Module → Lesson → Assessment. A quiz is a lesson type.
- Development runs on local PostgreSQL. Production database and app hosting are Railway.

## 2. Roles and permissions

One role per user. All checks run on the server.

| Action | Visitor | Student | Teacher | Admin |
| --- | --- | --- | --- | --- |
| Browse catalog, course landing pages, check a certificate code | Yes | Yes | Yes | Yes |
| Register as a student | Yes | — | — | — |
| Enroll in a published course | Sign up first | Yes | No | No |
| View lessons and take quizzes | No | Enrolled courses | Own courses (preview) | All courses (preview) |
| Download own certificates | No | Yes | — | — |
| Create and edit courses | No | No | Own | All |
| Submit a course for review | No | No | Own | — |
| Approve, request changes, publish, unpublish | No | No | No | Yes |
| Course reports | No | No | Own | All |
| Invite teachers, manage users and roles | No | No | No | Yes |
| Categories, site settings, analytics, bulk import | No | No | No | Yes |

## 3. Data model

- **User**: id, name, email (unique, lowercase), passwordHash, role (`STUDENT` / `TEACHER` / `ADMIN`), status (`ACTIVE` / `SUSPENDED`), createdAt, lastLoginAt
- **Invitation**: id, email, tokenHash, expiresAt (+7 days), status (`SENT` / `ACCEPTED` / `EXPIRED` / `REVOKED`), invitedBy
- **PasswordResetToken / EmailVerificationToken**: userId, tokenHash, expiresAt, usedAt
- **Category**: id, name, slug, description, position
- **Course**: id, categoryId, ownerId, title, slug, summary (≤200), description (HTML), learning outcomes, cover image, syllabus, status (`DRAFT` / `IN_REVIEW` / `CHANGES_REQUESTED` / `PUBLISHED` / `UNPUBLISHED`), priceCents (always 0 in v1), certificateEnabled, createdAt, publishedAt
- **Module**: id, courseId, title, position
- **Lesson**: id, moduleId, title, type (`VIDEO` / `READING` / `PDF` / `QUIZ`), position, video URL or rich text or PDF file, estimated minutes
- **Quiz**: id, lessonId (1:1), passMark (default 70), maxAttempts (null = unlimited), shuffleQuestions, requiredForCertificate (default true)
- **Question**: id, quizId, text, options (JSON array of `{ id, text }`, 2–6), correctOptionId, optional explanation, position. One correct answer.
- **Enrollment**: id, userId, courseId (unique pair), status (`ACTIVE` / `COMPLETED`), progressPercent, enrolledAt, completedAt
- **LessonProgress**: enrollmentId, lessonId (unique pair), status (`NOT_STARTED` / `COMPLETED`), completedAt, last video position
- **QuizAttempt**: id, enrollmentId, quizId, answers (JSON), scorePercent, passed, startedAt, submittedAt
- **Certificate**: id, code (unique, for example `SL-7KQ2-M9XA`), enrollmentId (unique), student name snapshot, course title snapshot, issuedAt, PDF file
- **Setting**: key, value (JSON) — site name, logo, colors, footer, certificate threshold, email templates
- **AuditEvent**: id, actorId, action, objectType, objectId, metadata, createdAt
- **DiscussionPost**: leave the model in the schema so discussions can be enabled later. Do not build the UI unless the sponsor asks.

## 4. Features

### F1 Accounts and access

- F1.1 Student signup: name, email, password, confirm, accept terms and privacy.
- F1.2 (Should) Email verification. Unverified users can log in but cannot enroll.
- F1.3 Password at least 8 characters with a letter and a number. Store bcrypt.
- F1.4 Login. "Remember me" is a 30-day session. Otherwise the session ends after 24 hours of inactivity.
- F1.5 Reset link: 60 minutes, single use. Never reveal whether an email is registered.
- F1.6 (Should) Lock for 15 minutes after 5 failed logins.
- F1.7 Admin invites a teacher by email. Link valid 7 days. Resend and revoke.
- F1.8 Invited teacher sets name and password and becomes a `TEACHER`.
- F1.9 Admin user list: search name or email, filter by role and status.
- F1.10 Admin changes role, suspends, or reactivates. Suspended users cannot log in.
- F1.11 Profile: edit name (and bio for teachers), change password.
- F1.12 (Should) Request account deletion. An admin completes it within 30 days by anonymizing the user.

### F2 Catalog, search, enrollment

- F2.1 Catalog cards: cover, title, category, teacher, lesson count, total estimated time.
- F2.2 Filter by category in admin order.
- F2.3 Keyword search over title, summary, and description. Results within 1 second.
- F2.4 (Could) Sort by newest or title A–Z.
- F2.5 Landing page: title, cover, summary, description, outcomes, syllabus, teacher name and bio, time, certificate note, Enroll.
- F2.6 A visitor who clicks Enroll signs up or logs in, then returns and is enrolled.
- F2.7 An enrolled student sees "Continue learning".
- F2.8 Enrollment is free, immediate, and unlimited.
- F2.9 (Could) Unenroll keeps progress.
- F2.10 (Should) Open Graph meta for sharing.
- An unpublished course URL returns 404. No duplicate enrollments.

### F3 Dashboard and course player

- F3.1 Enrolled course cards with a progress bar and Continue.
- F3.2 A Completed group with Download certificate.
- F3.3 (Should) Recent activity, last 5 items.
- F3.4 Empty state with a link to the catalog.
- F3.5 Left sidebar: modules, lessons with a type icon and a check mark. Modules collapse. The sidebar can be hidden.
- F3.6 Right pane with Previous and Next.
- F3.7 YouTube unlisted, Vimeo, or MP4.
- F3.8 Rich text reading.
- F3.9 Embedded PDF viewer and a download button the teacher can turn off.
- F3.10 A video lesson completes at 90% watched.
- F3.11 Reading and PDF lessons complete on Next, or when the student scrolls to the end of a reading.
- F3.12 A quiz lesson completes when the quiz rule says it is complete.
- F3.13 No lesson locking.
- F3.14 (Should) Remember the last lesson and, where the host allows, the video position.
- F3.15 Under 768 px the sidebar is a slide-out and the content is full width.

### F4 Quiz engine

- F4.1 A quiz is a lesson type.
- F4.2 Each question has text, 2–6 options, one correct option, and an optional explanation.
- F4.3 Settings: pass mark (default 70, range 1–100), max attempts (default unlimited), shuffle, required for certificate (default on).
- F4.4 All questions on one page. All must be answered to submit.
- F4.5 Score = `round(correct / total × 100)`. Pass if score ≥ pass mark.
- F4.6 Results show the score, pass or fail, and per-question correctness and explanation.
- F4.7 (Should) The correct answer for a miss is shown only after the student passes or uses all attempts.
- F4.8 Retake while attempts remain. Every attempt is saved. The best score counts.
- F4.9 (Should) Out of attempts shows "Contact your teacher". A teacher or admin can grant extra attempts.
- F4.10 Grading runs on the server. Correct answers are never sent before submission.
- F4.11 (Should) Teacher preview does not record an attempt.
- F4.12 (Should) Editing questions that already have attempts requires confirmation. Past scores stay as recorded.

### F5 Progress, completion, certificates

- Progress = `floor(completed / total × 100)`.
- A required quiz counts only when passed. An optional quiz counts after the first submission.
- **A certificate is issued when progress ≥ 75% (the setting) AND every required quiz is passed.**
- The enrollment then becomes `COMPLETED`. That status is the completion rate. Learning can continue to 100%. A second certificate is never issued.
- Lessons added later do not revoke a certificate.
- F5.1 Recalculate progress on each completion.
- F5.2 Check the certificate rule after each lesson completion and quiz pass. Show a congratulations screen with Download. Say that remaining lessons stay available.
- F5.3 At or above 75% with a required quiz still unpassed, show "Pass [quiz name] to get your certificate" with a link.
- F5.4 PDF, landscape: organization name and logo, student name, course title, date, teacher name, signature, unique code.
- F5.5 Generated once, stored, and the same file is served on every download.
- F5.6 The code is random and hard to guess.
- F5.7 (Should) Public check page.
- F5.8 My certificates page.
- F5.9 (Should) Teachers can turn certificates off for a course.
- F5.10 (Should) The 75% threshold is a platform setting, not editable in the v1 interface.
- F5.11 / F5.12 (Could) Reissue after a name change. Admin can revoke.
- Issue the certificate within 10 seconds of the triggering completion.

### F6 Authoring and publishing

| Status | Set by | Visible to students | Teacher can edit |
| --- | --- | --- | --- |
| DRAFT | Teacher | No | Yes |
| IN_REVIEW | Teacher submits | No | No |
| CHANGES_REQUESTED | Admin, with a comment | No | Yes, then resubmits |
| PUBLISHED | Admin | Yes | Yes, see F6.12 |
| UNPUBLISHED | Admin | No. Enrolled students keep progress and certificates. | Yes |

- F6.1 Course fields. Cover JPG/PNG up to 2 MB.
- F6.2 Drag-and-drop modules and lessons.
- F6.3 Video URL validation and preview.
- F6.4 Rich text editor.
- F6.5 PDF up to 20 MB, with a download on/off switch.
- F6.6 Quiz builder.
- F6.7 (Should) Autosave every 10 seconds and on blur.
- F6.8 Preview as student, without recording progress.
- F6.9 Submit checks: at least 1 module, every module has at least 1 lesson, cover, summary, every quiz has at least 1 question. List what is missing.
- F6.10 Admin review queue: Publish, or Request changes with a required comment.
- F6.11 (Should) Email and an on-screen notice to the teacher.
- F6.12 (Should) Text edits to a published course go live. Adding or removing lessons, modules, or questions needs admin re-approval.
- F6.13 Admin can unpublish and reassign the owner.
- F6.14 (Should) Audit log.

### F7 Reporting and analytics

- Teacher, own courses: enrolled, completed, completion rate, average progress, student list. Quiz results and lesson drop-off are Should. CSV export of the student list is Should.
- Admin: totals for students, teachers, published courses, enrollments, completions, and certificates. Date range filter. Course table. CSV export. A weekly chart is Should.
- Completion rate = `COMPLETED` enrollments ÷ all enrollments. An active student completed a lesson or submitted a quiz in the last 30 days.
- Exclude teacher and admin preview activity.

### F8 Settings, bulk import, discussions

- F8.1 Site settings: name, logo, favicon, primary color, footer, contact email. Categories. Certificate template. Editable email templates. Privacy policy and terms.
- F8.2 (Should) One JSON file per course. Validate the whole file first. Report every error with its location. Nothing is saved if there is an error. Imported courses arrive as drafts.
- F8.3 (Could) Per-course discussion board. Not in v1 unless the sponsor asks.

## 5. Non-functional

- NFR-1 Largest Contentful Paint under 2.5 s on 4G. API p95 under 500 ms.
- NFR-2 50 concurrent users, 500 registered users, data model ready for 5,000.
- NFR-3 99% monthly uptime.
- NFR-4 HTTPS, bcrypt, server-side role checks, OWASP Top 10 protections.
- NFR-5 Collect only name, email, and learning activity. No ad trackers. Privacy policy and terms. Account deletion on request.
- NFR-6 WCAG 2.1 AA basics.
- NFR-7 Latest two versions of Chrome, Edge, Firefox, and Safari, including mobile. Screens from 360 px wide.
- NFR-8 Daily backups of the database and uploaded files, kept 30 days. Restore tested before launch.
- NFR-9 Monthly cost within the budget set by the sponsor.
- NFR-10 README, setup notes, and tests for progress, quiz grading, and certificate logic.
- NFR-11 Error logging and alerts.
- NFR-12 Transactional email within 2 minutes, from the organization domain, with SPF and DKIM.

## 6. Out of scope for v1

Payments, languages other than English, open teacher signup, native apps, non-multiple-choice questions, lesson locking, live classes, chat, video hosting on SmartLMS servers, SCORM or xAPI, gamification, and multiple roles per user.
