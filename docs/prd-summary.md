# SmartLMS — condensed spec for developers

Source: SmartLMS PRD v3.0 and BRD v3.0 (Hindu Heritage Foundation of America, prepared by VHS Team).
This file is the single reference for Cursor. When this file and the PRD disagree, the PRD wins — ask.

## 1. Product
- Free, English-only web LMS. Up to 500 students in year one; ~50 concurrent users.
- MVP live 8 weeks after kickoff. Volunteer team, near-zero running cost.
- Database: **PostgreSQL on Railway**. App also deployed on Railway.
- Hierarchy: Category → Course → Module → Lesson → Assessment (quiz is a lesson type).

## 2. Roles and permissions

| Action | Visitor | Student | Teacher | Admin |
| --- | --- | --- | --- | --- |
| Browse catalog, course landing pages, check certificate code | Yes | Yes | Yes | Yes |
| Register as student | Yes | — | — | — |
| Enroll in a published course | Sign up first | Yes | No | No |
| View lessons, take quizzes | No | Enrolled courses | Own courses (preview) | All (preview) |
| Download own certificates | No | Yes | — | — |
| Create/edit courses | No | No | Own | All |
| Submit course for review | No | No | Own | — |
| Approve / request changes / publish / unpublish | No | No | No | Yes |
| Course reports | No | No | Own | All |
| Invite teachers, manage users and roles | No | No | No | Yes |
| Categories, site settings, analytics, bulk import | No | No | No | Yes |

One role per user. All checks on the server.

## 3. Data model (entities and key fields)
- **User**: id, name, email (unique, lowercase), passwordHash, role (STUDENT/TEACHER/ADMIN), status (ACTIVE/SUSPENDED), emailVerifiedAt, bio, failedLoginCount, lockedUntil, deletionRequestedAt, createdAt, lastLoginAt
- **Invitation**: id, email, tokenHash, expiresAt (+7 days), status (SENT/ACCEPTED/EXPIRED/REVOKED), invitedById
- **PasswordResetToken / EmailVerificationToken**: userId, tokenHash, expiresAt, usedAt
- **Category**: id, name, slug, description, position
- **Course**: id, categoryId, ownerId, title, slug, summary (≤200), description (HTML), learningOutcomes (string[]), coverImageKey, status (DRAFT/IN_REVIEW/CHANGES_REQUESTED/PUBLISHED/UNPUBLISHED), reviewComment, priceCents (0), certificateEnabled (true), pendingStructuralChanges (bool), createdAt, submittedAt, publishedAt
- **Module**: id, courseId, title, position
- **Lesson**: id, moduleId, title, type (VIDEO/READING/PDF/QUIZ), position, videoUrl, videoProvider (YOUTUBE/VIMEO/MP4), bodyHtml, pdfKey, pdfDownloadable, estimatedMinutes
- **Quiz**: id, lessonId (1:1), passMark (70), maxAttempts (null = unlimited), shuffleQuestions, requiredForCertificate (true)
- **Question**: id, quizId, text, options (JSON array of {id, text}, 2–6), correctOptionId, explanation, position
- **Enrollment**: id, userId, courseId (unique pair), status (ACTIVE/COMPLETED), progressPercent, enrolledAt, completedAt, lastLessonId
- **LessonProgress**: enrollmentId, lessonId (unique pair), status (NOT_STARTED/COMPLETED), completedAt, videoPositionSeconds
- **QuizAttempt**: id, enrollmentId, quizId, answers (JSON), scorePercent, passed, submittedAt
- **ExtraAttemptGrant**: enrollmentId, quizId, extraAttempts, grantedById
- **Certificate**: id, code (unique, e.g. SL-7KQ2-M9XA), enrollmentId (unique), studentNameSnapshot, courseTitleSnapshot, issuedAt, pdfKey, revokedAt
- **Setting**: key, value (JSON) — siteName, logoKey, faviconKey, primaryColor, footerText, contactEmail, certificateThresholdPercent (75), certificateSignatoryName, certificateSignatoryTitle, certificateSignatureKey, emailTemplates, privacyPolicyHtml, termsHtml
- **AuditEvent**: id, actorId, action, objectType, objectId, metadata (JSON), createdAt
- **DiscussionPost** (only if F8.3 approved): id, courseId, authorId, parentId, body, hidden, createdAt

## 4. Features (Must unless marked)

### F1 Accounts and access
- F1.1 Student signup: name, email, password, confirm, accept terms/privacy.
- F1.2 (Should) Email verification; unverified users can log in but cannot enroll.
- F1.3 Password ≥8 chars with a letter and a number; bcrypt.
- F1.4 Login; "remember me" = 30-day session, otherwise 24 h of inactivity.
- F1.5 Reset link: 60 min, single use; never reveal whether an email exists.
- F1.6 (Should) Lock 15 min after 5 failed logins.
- F1.7 Admin invites teacher by email; link valid 7 days; resend/revoke.
- F1.8 Invited teacher sets name and password → TEACHER account.
- F1.9 Admin user list: search name/email, filter role/status.
- F1.10 Admin changes role, suspends/reactivates; suspended users cannot log in.
- F1.11 Profile: edit name (and bio for teachers), change password.
- F1.12 (Should) Request account deletion; admin completes within 30 days.

### F2 Catalog, search, enrollment
- F2.1 Catalog cards: cover, title, category, teacher, lesson count, total estimated time.
- F2.2 Filter by category (admin order). F2.3 Keyword search over title/summary/description, < 1 s.
- F2.4 (Could) Sort newest / A–Z.
- F2.5 Landing page: title, cover, summary, description, outcomes, syllabus, teacher + bio, time, certificate offered, Enroll.
- F2.6 Visitor → sign up/log in → returned and auto-enrolled (after verification if F1.2).
- F2.7 Enrolled → "Continue learning" to last/next lesson. F2.8 Free, instant, unlimited.
- F2.9 (Could) Unenroll keeps progress. F2.10 (Should) Open Graph meta for sharing.
- Unpublished course URL → 404. No duplicate enrollments.

### F3 Dashboard and course player
- F3.1 Enrolled course cards with progress bar and Continue. F3.2 Completed group with certificate link.
- F3.3 (Should) Recent activity (last 5). F3.4 Empty state.
- F3.5 Left sidebar: modules (collapsible), lessons with type icon and check mark; sidebar can hide.
- F3.6 Right pane with Previous/Next. F3.7 YouTube unlisted, Vimeo, MP4 embeds.
- F3.8 Rich text reading. F3.9 Embedded PDF viewer + download (teacher can disable).
- F3.10 Video completes at 90% watched. F3.11 Reading/PDF complete on Next or scroll to end.
- F3.12 Quiz lesson completes per quiz rule. F3.13 No locking.
- F3.14 (Should) Remember last lesson and MP4 position. F3.15 < 768 px: slide-out sidebar.

### F4 Quiz engine
- F4.1 Quiz is a lesson type. F4.2 Question: text, 2–6 options, one correct, optional explanation.
- F4.3 Settings: pass mark (default 70, 1–100), max attempts (default unlimited), shuffle, required for certificate (default on).
- F4.4 All questions on one page; all must be answered to submit.
- F4.5 Score = round(correct/total×100); pass if ≥ pass mark.
- F4.6 Results: score, pass/fail, per-question correctness and explanation.
- F4.7 (Should) Correct answer revealed only after passing or using all attempts.
- F4.8 Retake while attempts remain; all attempts saved; best score counts.
- F4.9 (Should) Out of attempts → "Contact your teacher"; teacher/admin can grant extra attempts.
- F4.10 Grading on server; correct answers never sent before submission.
- F4.11 (Should) Teacher preview without recording. F4.12 (Should) Editing questions with attempts needs confirmation; past scores unchanged.

### F5 Progress, completion, certificates
- Progress = floor(completed / total × 100).
- Required quiz counts only when passed; optional quiz after first submission.
- **Certificate when progress ≥ 75% (setting) AND all required quizzes passed** (and certificates enabled for the course).
- Then enrollment = COMPLETED (this defines completion rate). Learning continues to 100%; no second certificate.
- Lessons added later don't revoke a certificate.
- F5.1 Recalculate on each completion. F5.2 Check rule after each lesson completion and quiz pass; congratulations screen.
- F5.3 ≥75% but required quiz not passed → "Pass [quiz] to get your certificate" with link.
- F5.4 PDF (A4/Letter landscape): org name and logo, student name, course title, date, teacher, signature image, code.
- F5.5 Generated once, stored, same file every download. F5.6 Random hard-to-guess code.
- F5.7 (Should) Public check page. F5.8 My certificates. F5.9 (Should) Certificates off per course.
- F5.10 (Should) Threshold stored as setting, not editable in UI. F5.11/F5.12 (Could) reissue, revoke.
- Certificate issued within 10 s of the triggering completion.

### F6 Authoring and publishing
| Status | Set by | Visible to students | Teacher can edit |
| --- | --- | --- | --- |
| DRAFT | teacher | No | Yes |
| IN_REVIEW | teacher submits | No | No |
| CHANGES_REQUESTED | admin + comment | No | Yes, then resubmit |
| PUBLISHED | admin | Yes | Yes (see F6.12) |
| UNPUBLISHED | admin | No (enrolled keep progress/certificates) | Yes |
- F6.1 Course fields; cover JPG/PNG ≤2 MB. F6.2 Drag-and-drop modules/lessons.
- F6.3 Video URL validation + preview. F6.4 Rich text editor. F6.5 PDF ≤20 MB, download toggle.
- F6.6 Quiz builder. F6.7 (Should) Autosave every 10 s and on blur. F6.8 Preview as student.
- F6.9 Submit checks: ≥1 module, every module ≥1 lesson, cover, summary; list what's missing.
- F6.10 Admin review queue: Publish or Request changes (comment required).
- F6.11 (Should) Email + on-screen notice to teacher. F6.12 (Should) Text edits live immediately; adding/removing lessons or quizzes on a published course needs re-approval.
- F6.13 Admin unpublish and reassign owner. F6.14 (Should) Audit log.

### F7 Reporting and analytics
- Teacher (own courses): F7.1 enrolled, completed, completion rate, avg progress; F7.2 student list (sortable/searchable); F7.3 (Should) quiz stats + 3 most-missed questions; F7.4 (Should) lesson drop-off; F7.5 (Should) CSV.
- Admin: F7.6 totals (students, teachers, published courses, enrollments, completions, certificates); F7.7 date range (default 30 days, all time); F7.8 (Should) weekly signups/enrollments chart; F7.9 per-course table; F7.10 CSV export; F7.11 (Could) privacy-friendly web analytics.
- Completion rate = COMPLETED enrollments ÷ all enrollments. Active student = completed a lesson/quiz in last 30 days. Exclude preview activity.

### F8 Settings, bulk import, discussions
- F8.1 Site settings: name, logo, favicon, primary color, footer, contact email; categories CRUD (delete only empty); certificate template; editable email templates; privacy and terms pages.
- F8.2 (Should) JSON import per course; validate whole file first; report every error with location; nothing saved on error; import as DRAFT owned by chosen teacher; PDFs/covers referenced by file name.
- F8.3 (Could — pending sponsor) Per-course discussion board; one reply level; teacher/admin hide posts.

## 5. Non-functional
- NFR-1 LCP < 2.5 s on 4G; API p95 < 500 ms. NFR-2 50 concurrent users, 500 registered, model fine to 5,000.
- NFR-3 99% uptime. NFR-4 HTTPS + HSTS, bcrypt, server-side role checks, OWASP Top 10 (SQLi, XSS, CSRF).
- NFR-5 Minimal personal data, no ad trackers, privacy/terms, deletion on request.
- NFR-6 WCAG 2.1 AA basics. NFR-7 Latest 2 versions of Chrome, Edge, Firefox, Safari; iOS Safari, Android Chrome; from 360 px.
- NFR-8 Daily backups of the Railway PostgreSQL database and uploaded files, 30-day retention, restore tested, RTO/RPO 24 h.
- NFR-9 Monthly cost within budget. NFR-10 README, setup, tests for progress/quiz/certificate logic.
- NFR-11 Error logging and alerts. NFR-12 Emails within 2 min from org domain with SPF/DKIM.

## 6. Out of scope (v1)
Payments, non-English, open teacher signup, native apps, non-MCQ questions, lesson locking, live classes/chat/DMs, self-hosted video or transcoding, SCORM/xAPI/SSO, gamification, multiple roles per user, co-teachers.
