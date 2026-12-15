# SmartLMS BRD and PRD v3.0 review: fixes for v3.1 (draft)

Draft · Dec 14, 2026 · Sri Bolisetty

## How to use this review

This is a draft review of SmartLMS BRD v3.0 (Oct 19, 2026) and PRD v3.0 (Oct 28, 2026) for the business analyst who owns them. It lists 46 fixes for a v3.1, each with a prompt the BA can run to draft the change. Nothing here is decided yet: items owned by the sponsor or the dev team need their answer before the text changes.

Each item has four parts:

- **What's wrong**, with the section IDs it touches
- **Why it matters**, in one or two lines
- **Suggested fix**, which the BA can accept, change or reject
- **Prompt**, ready to paste into Claude or another AI writing tool

**Severity.** High means it blocks the build or would mislead the sponsor or funders. Medium means rework later or a wrong number in a report. Low means cleanup.

**Judgment calls.** Most findings are direct reads of the text: a contradiction, a gap, a missing rule. Items marked *judgment* are recommendations; the BA should weigh them, not just apply them.

**Running the prompts.** Start one AI session with BRD v3.0, PRD v3.0 and prd-summary.md attached, paste the context prompt below once, then paste item prompts one at a time. Every prompt asks for replacement text and a list of other sections affected, so each change stays small and reviewable.

```text
You are helping a business analyst revise the SmartLMS BRD v3.0 and PRD v3.0 (attached, with prd-summary.md) into v3.1. The client is Hindu Heritage Foundation of America; the build is an 8-week MVP by a volunteer team using AI coding tools. For every request I give you:
1. Quote the current text you are changing, with its section ID.
2. Give the replacement text in the same style as the document: short sentences, requirement IDs kept, MoSCoW priority kept unless I say otherwise.
3. List every other section in either document (and prd-summary.md) that must change to stay consistent, with the exact edit.
4. If the fix needs a decision from the sponsor or the dev team, say so, write the decision as a one-line question, and draft the text for the most likely answer as a default.
Do not specify implementation details (libraries, code, schemas) unless I ask. Describe what the product must do, not how to build it. Do not use em dashes.
```

## Fix order at a glance

Thirteen of the 46 items are High, and 17 need an answer from the sponsor, so the fastest path is one decision memo to the sponsor (prompt A5), then the BA edits. Work top to bottom within each severity.

| ID | Issue | Where | Severity | Owner |
| --- | --- | --- | --- | --- |
| A1 | Sign-off blank and placeholders unfilled | BRD sign-off; both docs | High | Sponsor |
| A2 | No named sponsor, product owner or course reviewer | BRD stakeholders | High | Sponsor |
| A3 | prd-summary.md makes decisions the PRD does not contain | prd-summary.md, PRD | High | BA + Dev |
| A4 | Stack and open-source question still open | BRD risks, open questions | Medium | Dev |
| B1 | Clicking Next completes reading and PDF lessons | F3.11, F3.13 | High | BA + Sponsor |
| B2 | 90% played can be faked by seeking ahead | F3.10 | Medium | BA + Dev |
| B3 | Quizzes can be passed by trial and error | F4.3, F4.6, F4.7 | High | BA + Sponsor |
| B4 | Certificate prints a self-entered name | F1.11, F5.4, F5.7 | Low | BA |
| C1 | Optional quiz completion rule conflicts | F3.12, F5 rules | High | BA |
| C2 | Three different Continue targets | F2.7, F3.1, F3 criteria | Medium | BA |
| C3 | Auto-enroll conflicts with email verification | F1.2, F2.6, F2 criteria | High | BA + Sponsor |
| C4 | Courses without certificates never complete | F5 rules, F5.9, F7 | High | BA |
| C5 | Progress goes stale when lessons are added or removed | F5.1 | Medium | BA + Dev |
| C6 | A quiz with zero questions can be submitted | F4.5, F6.9 | Low | BA |
| C7 | An attempt limit can block a certificate forever | F4.3, F4.9 | Medium | BA |
| D1 | No Must-level rule for editing published courses | F6 status table, F6.12 | High | BA + Sponsor |
| D2 | Text fix is undefined | F6.12 | Medium | BA |
| D3 | What students see while changes await approval | F6.12, prd-summary.md | High | Dev |
| D4 | Unclear access to unpublished courses | F6 status table, F2 criteria | Medium | BA |
| E1 | 13 BRD Musts became 61 PRD Musts | BRD requirements, PRD release plan | High | BA + Sponsor |
| E2 | F8.1 site settings not traced to the BRD | F8.1, BR-03 | Medium | BA |
| E3 | All 12 NFRs are launch gates | PRD release plan | Medium | BA + Sponsor |
| F1 | Completed means certified at 75% | O4, F7 definitions | High | BA + Sponsor |
| F2 | 40% completion target has nothing driving it (judgment) | BRD O4 | Medium | Sponsor |
| F3 | Period completion rate mixes cohorts | F7 definitions | Medium | BA |
| F4 | O7 worded differently and measured by a Should | BRD O7, PRD goals, F6.14 | Low | BA |
| F5 | Account deletion vs reports and certificates | F1.12, F5.7, F7 | Medium | BA |
| F6 | O6 cost goal missing from PRD goals | PRD goals table | Low | BA |
| G1 | Learner age range unknown | BRD privacy, NFR-5, F1.1 | High | Sponsor |
| G2 | Video embeds conflict with the no-trackers rule | F3.7, NFR-5 | Medium | Dev |
| G3 | No content rights from teachers | F1.8, terms | Medium | Sponsor |
| G4 | Teachers see student emails | F7.2, NFR-5 | Low | BA |
| G5 | No course review criteria | F6.10, BR-06 | Medium | BA + Sponsor |
| H1 | Railway is not free in production | BRD costs, NFR-9 | Medium | BA + Dev |
| H2 | Nobody hosts the MP4 fallback | F3.7, F6.3, BRD open questions | Medium | Sponsor + Dev |
| H3 | MP4 lessons have no captions field | NFR-6, F6.3 | Low | BA |
| H4 | Block download cannot be enforced | F3.9, F6.5 | Low | BA |
| H5 | Price field does not fit the likely phase 2 (judgment) | BR-18, Course entity | Low | Sponsor |
| I1 | Progress formula prints as raw LaTeX | PRD F5 | Low | BA |
| I2 | Stretch list cites F5.6 but means F5.7 | PRD release plan | Low | BA |
| I3 | Urdu named as the excluded language | BRD scope, PRD out of scope | Low | Sponsor |
| I4 | Teacher role lists discussions | BRD user roles | Low | BA |
| I5 | Teacher bio shown but not editable | F2.5, F1.11 | Low | BA |
| I6 | Lesson minutes needed but not required | F2.1, F2.5, F6.1 | Low | BA |
| I7 | One role per user; admin courses have no review path | Permissions table | Low | BA + Sponsor |
| I8 | Users cannot change their email | F1.11 | Low | BA |

## Group A: governance and open decisions

Both documents read as approved, but neither shows sign-off, and the developer summary already contains decisions the PRD does not. Fix this group first, because every other change depends on knowing what has actually been decided.

### A1. Sign-off is blank and placeholders remain

- **What's wrong:** The BRD approval table is empty. Both documents still carry \[$X\] (O6, cost table, NFR-9), \[Jurisdiction\] (BRD privacy, NFR-5), \[N\] (O3, MVP acceptance), \[Names\] (stakeholders, sign-off) and no kickoff date. The PRD's opening says it turns "the approved business requirements in BRD v3.0" into features.
- **Why it matters:** The plan's first gate is "BRD and PRD approved" at the end of week 1. Without sign-off, nobody can say which version the build follows.
- **Suggested fix:** Until the BRD is signed, change the PRD wording to "based on BRD v3.0, pending sign-off". Add a decision log to both documents. Give every placeholder an owner and a due date.

```text
List every placeholder in square brackets in BRD v3.0 and PRD v3.0 (for example [$X], [Jurisdiction], [N], [Names]) and every place the kickoff date is needed. For each one give: section ID, the placeholder, who should answer it (sponsor, product owner or dev lead), and a one-line question to send them. Then draft a "Decision log" table for both documents with columns Decision, Owner, Date decided, Source. Finally, rewrite the PRD's Document information paragraph so it does not claim BRD v3.0 is approved until the sign-off table is complete.
```

### A2. No named sponsor, product owner or course reviewer

- **What's wrong:** The sponsor and the product owner are both listed as "Hindu Heritage Foundation of America". Administrators are \[Names\]. The BRD assumes one administrator reviews courses within 2 working days.
- **Why it matters:** An organization cannot sign, accept features or meet a review deadline. Course review is on the critical path to launch.
- **Suggested fix:** Name a person for each role, plus a backup course reviewer.

```text
In BRD v3.0, rewrite the Document control table, the Stakeholders table and the Approval and sign-off table so each role (project sponsor, product owner, development lead, administrator, backup course reviewer) has a named person, shown as [Name, title] placeholders I will fill. Add one sentence under Assumptions saying who reviews courses when the main reviewer is away. List any PRD sections that refer to these roles and need the same change.
```

### A3. The developer summary makes decisions the PRD does not contain

- **What's wrong:** prd-summary.md, which the coding tool reads as its single source, says the PRD wins in any conflict. But it adds decisions the PRD never makes: the app hosted on Railway, bcrypt only (PRD F1.3 says bcrypt or Argon2), a teacher bio, a review comment and a pending-changes flag on courses, an extra-attempt grant record, name and title snapshots on certificates, and the certificate rule depending on certificates being enabled.
- **Why it matters:** Where the PRD is silent, the summary is the real spec, and nobody signed it.
- **Suggested fix:** Bring each decision into PRD v3.1 (or drop it from the summary), then regenerate the summary from v3.1.

```text
Compare prd-summary.md with PRD v3.0 line by line. List every rule, field, value or decision that appears in the summary but not in the PRD, and every place the two disagree. For each item say: where it is in the summary, the closest PRD section, and whether it reads as a product decision (belongs in the PRD) or an implementation detail (can stay only in the summary). Then draft the PRD v3.1 text for each product decision, in the PRD's style, describing behavior only.
```

### A4. The stack and open-source question is still open on paper

- **What's wrong:** The BRD risk table still suggests "an existing open-source base". The BRD and PRD open questions list the framework as undecided. The repository already holds a Next.js application with a Prisma data layer, so in practice this has been decided.
- **Why it matters:** A reader of v3.0 cannot tell what is being built on, and risks tied to that choice are not recorded.
- **Suggested fix:** Record the decision, its date and owner. Remove the open-source option from the risk mitigations if it was rejected.

```text
The dev team has chosen the application stack and hosting (I will paste their decision below). Update BRD v3.0 and PRD v3.0 so this is recorded as decided: the Open questions sections, the Dependencies list, the Cost considerations table and the risk "Volunteer developers have less time than planned". Add one new risk if the chosen stack creates one (for example, depending on one hosting vendor). Keep it at the level of a business document: name the choice, not the libraries.
Decision: [paste here]
```

### A5. One decision memo for the sponsor

Seventeen items in this review need a sponsor answer. Send them together, as a draft for the sponsor's input, so they come back in one round instead of seventeen.

```text
From this review, collect every item whose owner includes Sponsor (A1, A2, B1, B3, C3, D1, E1, E3, F1, F2, G1, G3, G5, H2, H5, I3, I7). Draft a short memo to the SmartLMS sponsor, labeled DRAFT FOR YOUR INPUT, that lists each decision as: the question in one line, why it matters in one line, the options, and the default the team will use if no answer arrives by [date]. Order them by how much of the build each one blocks. Write it for a non-technical nonprofit leader. End with the two questions we most need answered first.
```

## Group B: what the certificate actually proves

As written, a student can earn a certificate by clicking Next through the reading lessons and retrying each quiz until it passes. That may be acceptable for a free, non-accredited course, but the sponsor should choose it knowingly, and the PRD should say so.

### B1. Clicking Next completes reading and PDF lessons

- **What's wrong:** F3.11 marks reading and PDF lessons complete when the student clicks Next or scrolls to the end, whichever comes first. F3.13 leaves every lesson unlocked. Together they let a student reach 75% in seconds on any course that is mostly reading.
- **Why it matters:** For reading-heavy courses, the 75% rule means little. In practice the certificate rests on videos and required quizzes alone.
- **Suggested fix:** The sponsor picks one. (a) Keep it, and state in the PRD that quizzes are the real check. (b) Count a reading lesson only after the student scrolls to the end, or after a minimum time on the page based on its estimated minutes. (c) Add a "Mark as complete" button and drop the Next rule.

```text
In PRD v3.0, F3.11 marks reading and PDF lessons complete when the student clicks Next (or scrolls to the end), and F3.13 allows lessons in any order. This lets a student reach the 75% certificate threshold without reading anything. Draft three alternative versions of F3.11, each with its acceptance criteria: (a) keep Next-to-complete and add a sentence to the F5 rules saying required quizzes are the real check of learning; (b) complete only after scrolling to the end, or after a minimum time on the lesson based on its estimated minutes; (c) an explicit Mark as complete button. For each, list its effect on F5, F7 completion numbers and the student experience in one line. Mark (a) as the default until the sponsor decides.
```

### B2. "90% played" is not defined

- **What's wrong:** F3.10 completes a video lesson once 90% of it "has been played". It does not say whether skipping ahead to the 90% mark counts.
- **Why it matters:** If position counts, any video completes in two clicks. Developers will pick whichever is easier.
- **Suggested fix:** Define it as 90% of the video's length actually watched, adding up the parts watched. Say what happens when a video host does not report watching (for example, fall back to completing on Next).

```text
Rewrite PRD F3.10 so "90% played" has one meaning: the student has watched at least 90% of the video's length in total, and skipping ahead does not count the skipped part. Add a rule for video hosts that cannot report what was watched, with a sensible fallback. Update the matching acceptance criterion under F3 and add one new criterion for a student who skips to the end. Describe behavior only, not how to measure it.
```

### B3. Quizzes can be passed by trial and error

- **What's wrong:** Attempts default to unlimited (F4.3). Questions come back the same every time, and only question order can shuffle, not answer order. After every attempt the results show which answers were wrong, with the explanation (F4.6). F4.7 hides the correct answer, but a wrong mark plus an explanation usually gives it away.
- **Why it matters:** With four options, a student can pass any quiz in about four attempts without learning anything. That also makes O5 ("pass within 2 attempts") a weak measure.
- **Suggested fix:** Shuffle answer order too. Show explanations only when the correct answer would be shown under F4.7. Consider a default attempt limit for required quizzes, such as 3, paired with C7 so no one gets stuck.

```text
In PRD v3.0, quizzes allow unlimited attempts by default (F4.3), keep the same questions and answer order on every attempt, and show per-question right or wrong plus the explanation after each attempt (F4.6). F4.7 hides the correct answer until a pass or the last attempt, but the explanation often reveals it. Rewrite F4.3, F4.6 and F4.7 so that: answer options can be shuffled as well as questions; explanations follow the same reveal rule as correct answers; required quizzes have a suggested default attempt limit the sponsor can confirm. Update the F4 acceptance criteria, and say in one line how this changes what O5 measures.
```

### B4. The certificate prints a name the student typed

- **What's wrong:** Students can set any name on their profile (F1.11), and that name goes on the certificate (F5.4) and the public check page (F5.7).
- **Why it matters:** The documents already say certificates are not accredited. The certificate itself should say so too, so employers are not misled.
- **Suggested fix:** Add a line to the certificate, such as "Certificate of completion. Not an accredited qualification", and say on the check page that names are self-reported.

```text
Add to PRD F5.4 a required line of text on every certificate stating it is a certificate of completion from Hindu Heritage Foundation of America and not an accredited qualification. Add to F5.7 a note on the public check page that names are entered by learners. Keep the wording short and friendly; offer two options for the certificate line.
```

## Group C: contradictions in progress and completion

The progress and certificate rules in F5 are the most carefully written part of the PRD, but seven places elsewhere contradict them or leave edge cases open. NFR-10 asks for automated tests of exactly this logic, so every gap here becomes a test nobody can write.

### C1. Optional quizzes complete in two different ways

- **What's wrong:** F3.12 says quiz lessons complete when the student passes. The F5 rules say an optional quiz counts as complete after its first submission, pass or fail.
- **Why it matters:** Progress percentages, the 75% threshold and teacher reports all depend on which rule applies.
- **Suggested fix:** Keep the F5 rule and reword F3.12 to point to it.

```text
PRD v3.0 F3.12 says "Quiz lessons complete when the student passes the quiz", but the F5 progress rules say an optional quiz counts as complete after its first submission, pass or fail. Rewrite F3.12 to match F5: required quizzes complete on a pass, optional quizzes on first submission. Add an acceptance criterion under F3 for a failed optional quiz. Check F4, F5 and F7 for any other wording that assumes all quizzes must be passed.
```

### C2. "Continue" goes to three different places

- **What's wrong:** F2.7 links Continue learning to the student's last lesson. F3.1 links Continue to the next incomplete lesson. An F3 acceptance criterion says the first incomplete lesson, or the last one opened if F3.14 is built.
- **Why it matters:** These give different results whenever a student skips around, which F3.13 allows.
- **Suggested fix:** Pick one rule and use it everywhere. Suggested: the last lesson opened, if it is not complete; otherwise the next incomplete lesson after it.

```text
PRD v3.0 defines the Continue target three ways: F2.7 (last lesson), F3.1 (next incomplete lesson) and the F3 acceptance criterion (first incomplete, or last opened if F3.14 is built). Write one rule for where Continue and Continue learning go, covering: a new enrollment, a student who skipped ahead, a student who has completed every lesson, and a student with a certificate but unfinished lessons. Apply it to F2.7, F3.1 and the F3 criteria, and note that it must not depend on F3.14, a Should.
```

### C3. Auto-enroll after signup conflicts with email verification

- **What's wrong:** F2.6 says a visitor who clicks Enroll and signs up is enrolled automatically, after email verification if F1.2 is built. The F2 acceptance criterion says they land on lesson 1 as soon as signup completes. F1.2 sits fourth in the stretch order.
- **Why it matters:** Verification changes the signup flow, the emails and the enrollment rule. Adding it later means rebuilding all three.
- **Suggested fix:** The sponsor decides now: verification at launch, or never in v1. Write the flow for that answer only.

```text
The sponsor will decide whether email verification (PRD F1.2) is part of v1.0 at launch or left out of v1. Write two complete versions of the signup-to-first-lesson journey, one for each answer, covering F1.1, F1.2, F2.6 and the F2 acceptance criteria: what the student sees after signup, when enrollment happens, what happens if they never verify, and what the verification email says. Then rewrite the release plan's stretch list so F1.2 is no longer a stretch item in either version.
```

### C4. Courses without certificates can never be completed

- **What's wrong:** Under F5, an enrollment becomes Completed only when the certificate is earned. F5.9 lets teachers turn certificates off.
- **Why it matters:** Those courses report 0% completion forever, which pulls down O4 and every donor report built on F7.
- **Suggested fix:** Separate the two: an enrollment completes when it meets the completion rule, whether or not a certificate is issued.

```text
In PRD v3.0, an enrollment becomes Completed only when a certificate is earned (F5 rules), but F5.9 lets teachers turn certificates off for a course. Rewrite the F5 rules so completion and certificate issue are separate: an enrollment completes when it meets the completion rule, and a certificate is issued at that moment only if the course has certificates on. Update F5.2, F5.9, the F7 completion rate definition and the BRD O4 metric wording. Add an acceptance criterion for a course with certificates off.
```

### C5. Progress goes stale when lessons change

- **What's wrong:** F5.1 recalculates progress only when the student completes a lesson. F5 says students keep their certificates when lessons are added, but says nothing about students still working. It also says nothing about deleted lessons the student had completed.
- **Why it matters:** Dashboards and teacher reports show wrong numbers. A student at 76% drops below 75% without warning the next time they finish a lesson.
- **Suggested fix:** Recalculate every enrollment in a course whenever lessons are added or removed. State what happens at the 75% boundary.

```text
Extend PRD F5.1 and the F5 rules to cover course structure changes on a published course: lessons or quizzes added, lessons deleted after students completed them, and a lesson's required-for-certificate setting changed. For each, say what happens to stored progress, to students just above or below the 75% threshold, and to existing certificates. Add acceptance criteria for a student at 76% when two lessons are added, and for a completed lesson that is deleted.
```

### C6. A quiz with no questions can be submitted

- **What's wrong:** The F6.9 submit check requires modules, lessons, a cover and a summary, but not that each quiz has questions. F4.5 then divides by zero questions.
- **Why it matters:** Small, but it breaks scoring and blocks certificates.
- **Suggested fix:** Add "every quiz has at least one question" and "every video lesson has a working link" to F6.9.

```text
Add to PRD F6.9 (Submit for review checks) that every quiz has at least one question with one correct option, and every video lesson has a link that passed the F6.3 check. Add the same checks to the F8.2 bulk import validation. Update the F6 acceptance criteria with one new example.
```

### C7. An attempt limit can block a certificate forever

- **What's wrong:** Teachers can set a maximum number of attempts on a required quiz (F4.3). Granting extra attempts (F4.9) is only a Should.
- **Why it matters:** If F4.9 slips, a student who uses up their attempts can never earn the certificate, and nobody can fix it.
- **Suggested fix:** Make the admin side of F4.9 a Must, or allow attempt limits only when F4.9 ships.

```text
In PRD v3.0, required quizzes can have a maximum number of attempts (F4.3), but granting extra attempts (F4.9) is a Should. Rewrite F4.3 and F4.9 so no student can be permanently blocked from a certificate in v1.0: either split F4.9 so that an admin granting extra attempts is a Must, or make attempt limits available only when F4.9 is built. Give both options and recommend one in a sentence.
```

## Group D: editing a course after it is published

The PRD defines how a course gets published, but not what happens when a teacher changes it afterwards. This is likely the largest piece of hidden work in the MVP, and it needs a Must-level rule.

### D1. No Must-level rule for editing published courses

- **What's wrong:** In the F6 status table, the Published row says the teacher can edit and points to F6.12, which is only a Should.
- **Why it matters:** If F6.12 slips, v1.0 has no rule at all. Developers will either let every edit go live, which skips the BR-06 review gate, or block edits, which stops teachers from fixing typos.
- **Suggested fix:** Pick a simple Must default for v1.0 and move the full F6.12 behavior to v1.1. Suggested default: edits to a published course go live at once, are written to the audit log, and notify the admin, who can unpublish if needed.

```text
PRD v3.0's F6 status table says teachers can edit a published course and points to F6.12, but F6.12 is only a Should. Draft a Must-level rule for v1.0 that works even if F6.12 is never built. Give two options: (1) edits go live at once, are logged and notify the admin; (2) a published course must be unpublished before any edit and resubmitted. For each, state the effect on enrolled students, on BR-06 and on teacher effort in one line. Rewrite the status table row and add the chosen rule as a new F6 requirement, marked as pending sponsor choice with option (1) as default.
```

### D2. "Text fix" is not defined

- **What's wrong:** F6.12 lets "text fixes" go live without review but needs re-approval for adding or removing lessons or quizzes.
- **Why it matters:** A teacher could rewrite an entire lesson, or change quiz answers, as a "text fix".
- **Suggested fix:** List exactly which changes need re-approval: new or removed lessons and quizzes, changed questions or correct answers, changed video links. Everything else is a text fix.

```text
Rewrite PRD F6.12 with an explicit list of which changes to a published course go live immediately and which need admin re-approval. Cover: lesson text, lesson titles, video links, PDF files, quiz questions, answer options, correct answers, pass marks, required-for-certificate settings, adding or removing modules, lessons and quizzes, the cover image and the course summary. Present it as a two-column table, Goes live now and Needs re-approval.
```

### D3. What students see while changes wait for approval

- **What's wrong:** If structural changes need re-approval while the course stays published, the system has to keep the live version and the proposed version side by side. The summary reduces this to a single yes-or-no flag on the course.
- **Why it matters:** A flag cannot tell students which version they are seeing. Keeping two versions is real work and is not in the 8-week plan.
- **Suggested fix:** Ask the dev team whether v1.0 can support two versions at once. If not, use the D1 default and move this to v1.1.

```text
Write a short question for the dev team, plus the PRD text for each likely answer. The question: can v1.0 keep a published course live for students while a teacher's structural changes wait for admin approval? If yes, describe what students see during the wait, what happens to their progress when the changes are approved, and what the teacher sees. If no, state that in v1.0 structural changes follow the D1 default rule and that review-before-live for published courses moves to v1.1. Describe behavior only.
```

### D4. Unclear access to unpublished courses

- **What's wrong:** The status table says that when a course is unpublished, enrolled students keep "read access to their progress and certificates". The only other rule, an F2 acceptance criterion, covers visitors: they see "Course not found" for an unpublished course. Enrolled students are not mentioned.
- **Why it matters:** Nobody can say whether a student halfway through an unpublished course can finish it.
- **Suggested fix:** State whether enrolled students can keep learning, and make the not-found rule apply only to visitors and students who are not enrolled.

```text
PRD v3.0 says enrolled students keep "read access to their progress and certificates" when a course is unpublished, while the F2 acceptance criteria only say that a visitor sees "Course not found" (404) for an unpublished course. Write one rule covering visitors, non-enrolled students, enrolled students in progress and students with a certificate: can each one see the landing page, open lessons, take quizzes and download certificates? Update the F6 status table, the F2 criteria and F5.8 to match. Suggest a default: enrolled students can finish the course.
```

## Group E: scope against the 8-week plan

The BRD promises 13 Must requirements; the PRD turns them into 61 Must line items, plus 12 NFRs that all gate the launch, inside a four-week build window (weeks 3 to 6). Even with AI coding tools, the risk is decision time, content and testing, not typing code.

### E1. 13 BRD Musts became 61 PRD Musts

- **What's wrong:** The BRD says the MVP has 13 Must requirements. The PRD's requirement tables hold 60 Must, 21 Should and 5 Could items, and F8.1 adds one more Must. Several Musts are heavy on their own: tracking video watching across three providers, PDF certificate generation, a rich text editor, drag-and-drop ordering, CSV exports and date-range analytics.
- **Why it matters:** The BRD says any late feature drops to phase 2 so testing is not squeezed, but the PRD accepts the MVP only when every Must passes UAT. A late Must therefore breaks one rule or delays launch.
- **Suggested fix:** Have the product owner rank the Musts into "launch blockers" and "Must for v1.0 but can follow two weeks after launch". Keep the BRD's 13 as the true launch line.

```text
List every requirement marked Must in PRD v3.0 (F1 to F8 and F8.1's bullets) with its ID, the BRD requirement it traces to, and a one-line note on how much work it likely carries (small, medium, large) from a product point of view. Then propose a split into Launch blockers (needed for the BRD's 13 Must requirements to work end to end) and Must soon after launch. Present it as a table I can take to the product owner, labeled draft. Do not change any priorities in the PRD yet.
```

### E2. F8.1 site settings are not in the BRD

- **What's wrong:** F8.1 is a Must that traces to BR-03 (manage users and roles). Its content is branding, a theme color, a certificate template, seven editable email templates and editable privacy and terms pages. The BRD mentions "manage site settings" only as an administrator capability in the user roles table. No BR requirement covers it, and nothing mentions theming or editable emails.
- **Why it matters:** It is scope with no business requirement behind it, and editable email templates are a sizable build.
- **Suggested fix:** Keep the certificate template, logo and legal pages as Must. Move the theme color and editable email templates to Should, with fixed email wording for v1.0. Add a BRD line if the sponsor wants the rest.

```text
PRD v3.0 F8.1 (Must) traces to BR-03, but its contents (site name, logo, favicon, primary color, footer, category management, certificate template, seven editable email templates, editable privacy and terms pages) are not covered by BR-03 or any other BR requirement; BRD v3.0 mentions "manage site settings" only in the Administrator row of the user roles table. Split F8.1 into numbered requirements (F8.1.1, F8.1.2 and so on), give each a suggested priority with a one-line reason, and trace each to a BRD requirement or flag it as needing a new one. Draft the new BRD requirement text where needed. Category management already traces to BR-04; say so.
```

### E3. All 12 NFRs are launch gates

- **What's wrong:** The release plan puts "NFR-1 to NFR-12" in v1.0. The launch checklist also requires the 50-user load test, a security scan with no high or critical issues, and a tested restore.
- **Why it matters:** Each gate is reasonable, but together they fill week 7 with no slack, and a failed load test stops launch with no fallback.
- **Suggested fix:** Mark which NFRs are hard gates (security, backups, HTTPS) and which can be met within 30 days of launch (WCAG audit, full browser matrix, analytics speed targets).

```text
For each NFR in PRD v3.0 (NFR-1 to NFR-12), propose whether it should be a hard launch gate or a target to meet within 30 days of launch, with a one-line reason tied to risk to learners or the organization. Then rewrite the release plan's v1.0 row and the MVP acceptance list to match, keeping security, privacy, backups and HTTPS as hard gates. Label it as a proposal for the sponsor.
```

## Group F: metric definitions

The BRD's goals feed donor and board reports, so each metric needs one definition that survives a funder's question. Six items here are loose or inconsistent today.

### F1. "Completed" means certified at 75%

- **What's wrong:** O4 measures completion as enrolled to certificate, and F7 defines completion rate the same way. A certificate comes at 75% of lessons.
- **Why it matters:** A donor report saying "40% completed" will be read as "finished the course", when up to a quarter of each course may be unseen.
- **Suggested fix:** Report two numbers: Certified (met the certificate rule) and Finished (100% of lessons). Rename O4 to match.

```text
In BRD v3.0 O4 and PRD v3.0 F7, "completion" means the enrollment earned a certificate, which happens at 75% of lessons plus required quizzes. Rewrite O4, the PRD goals table row for O4, the F7 Definitions and F7.1, F7.6 and F7.9 so reports show two separate measures, Certified and Finished (100% of lessons), with clear names a donor would understand. Keep the O4 target attached to Certified unless I say otherwise.
```

### F2. The 40% completion target has nothing driving it (judgment)

- **What's wrong:** O4 proposes 40% or higher. The MVP has no reminders, cohorts or deadlines, and no messages to learners beyond account and certificate emails.
- **Why it matters:** Free, self-paced courses usually see much lower completion than that. A missed target in year one weakens the impact story the BRD is built around.
- **Suggested fix:** Ask the sponsor to either lower the target or add one cheap nudge, such as a reminder email after 14 days without activity, as a Should.

```text
Draft a short note to the SmartLMS sponsor, labeled draft for input, about BRD O4 (40% or more of enrollments end with a certificate). Explain in plain words that free self-paced courses with no reminders or deadlines tend to see much lower completion, and offer two options: lower the target, or add a low-cost reminder email to inactive learners as a Should requirement. Then draft that reminder requirement in PRD style (trigger, content, opt-out, frequency limit) with acceptance criteria, ready to drop into F3 or F8.1.
```

### F3. The period completion rate mixes cohorts

- **What's wrong:** F7 defines completion rate as Completed enrollments divided by all enrollments "in the course or period". For a 30-day window, that divides this month's completions by this month's enrollments, which are mostly different students.
- **Why it matters:** The number can swing widely or even pass 100% in a quiet month, and it will not match the course table.
- **Suggested fix:** Use cohorts: of the students who enrolled in the period, the share who have completed so far. Show it next to the count of completions in the period.

```text
Rewrite the F7 Definitions in PRD v3.0 so a date-range completion rate is cohort-based: of the enrollments that started in the selected period, the percentage that have completed by today. Add a separate count, Completions in period, for activity reporting. Update F7.7, F7.9 and the F7 acceptance criteria with one example showing both numbers for a 30-day range.
```

### F4. O7 is worded differently and measured by a Should

- **What's wrong:** The BRD's O7 is time to publish a first course, under one day of work. The PRD's goals table says time from invite to first course submitted, under one working day, measured from the audit log (F6.14, a Should).
- **Why it matters:** Publish and submit are different events, effort and elapsed time are different measures, and the data source may not ship.
- **Suggested fix:** Pick one definition, and measure it from data that is a Must (invitation accepted date and course submitted date).

```text
BRD v3.0 O7 and the PRD v3.0 goals table define the teacher-ease metric differently (publish vs submit; work effort vs elapsed working day) and the PRD measures it from the audit log, which is a Should (F6.14). Write one O7 definition for both documents, measurable from Must-level data (invitation accepted and course submitted timestamps), and say in one line why submission is the better event to time.
```

### F5. Account deletion breaks reports and certificates

- **What's wrong:** F1.12 lets users request deletion. Nothing says what happens to their enrollments, quiz attempts, analytics counts or certificates on the public check page (F5.7).
- **Why it matters:** Past donor figures change after the fact, and a certificate an employer checked yesterday disappears.
- **Suggested fix:** Anonymize instead of deleting activity: keep the counts, remove the name and email, and show deleted users' certificates as "no longer available".

```text
Extend PRD F1.12 (account deletion) with what happens to the user's enrollments, lesson progress, quiz attempts, certificates, discussion posts (if F8.3 is built) and their share of F7 analytics. Propose anonymizing activity rather than deleting it, so totals stay stable, and say what the F5.7 check page shows for a deleted user's certificate. Note that the privacy policy must describe this.
```

### F6. The cost goal is missing from the PRD goals table

- **What's wrong:** The PRD goals table lists O1 to O5, O7 and O8. O6 (running cost) is only covered by NFR-9.
- **Why it matters:** Small, but it is the goal the sponsor will check every month.
- **Suggested fix:** Add an O6 row measured from the monthly hosting and service invoices.

```text
Add an O6 row to the PRD v3.0 Product goals table: Keep running costs minimal, measured as the total monthly hosting and service invoices, target under the BRD's [$X], reviewed monthly. Cross-reference NFR-9.
```

## Group G: privacy, legal and content

The privacy section is still a placeholder (\[Jurisdiction\]), and the biggest open question is who the learners are. Five items here need a sponsor answer or a line in the terms of use.

### G1. The learner age range is unknown

- **What's wrong:** The organization's name places it in the US, but the BRD leaves data protection rules as \[Jurisdiction\]. The student persona is 24, yet nothing in signup (F1.1) excludes children.
- **Why it matters:** Heritage education often serves children and teens. If anyone under 13 can sign up, US children's privacy law (COPPA) applies, which changes signup, consent and data handling. This is a question for the sponsor and their legal adviser, not a technical one.
- **Suggested fix:** Ask the sponsor the audience age range now. If adults only, add an age confirmation to F1.1 and state it in the terms. If children are in scope, flag it as a scope change before the build continues.

```text
Draft a one-paragraph question to the SmartLMS sponsor, labeled draft for input, asking who the intended learners are by age, and whether anyone under 13 or under 18 may sign up. Explain in plain words why the answer matters (US children's privacy rules, parental consent) without giving legal advice, and recommend they confirm with their legal adviser. Then draft two versions of PRD F1.1 and NFR-5: one for adults-only (age confirmation at signup, stated in the terms) and one that flags children in scope as a change needing a separate privacy review.
```

### G2. Video embeds conflict with the no-trackers rule

- **What's wrong:** NFR-5 says no third-party ad trackers. Standard YouTube and Vimeo embeds (F3.7) set their own cookies.
- **Why it matters:** The privacy policy would be wrong on day one.
- **Suggested fix:** Require the privacy-enhanced embed modes both hosts offer, and mention embedded video in the privacy policy.

```text
Rewrite PRD F3.7 and NFR-5 so video lessons use each host's privacy-enhanced or do-not-track embed mode where it exists, and the privacy policy names the video hosts as third parties whose players load in lessons. Keep it at the level of a requirement: what must be true for the learner, not how to configure it.
```

### G3. No content rights from teachers

- **What's wrong:** Invited teachers upload PDFs and embed videos (F6.3, F6.5), but nothing has them confirm they own the content or grant the organization the right to publish it.
- **Why it matters:** The organization carries the risk if a teacher posts someone else's material, and it may lose access to courses if a teacher leaves.
- **Suggested fix:** Add a content agreement that teachers accept when they set up their account (F1.8), and cover it in the terms of use.

```text
Add to PRD F1.8 a step where an invited teacher accepts a teacher content agreement before their account is created. List what the agreement must cover in plain words (teacher owns or may share the content, the organization may publish and keep it, what happens if the teacher leaves) without drafting legal text. Add the agreement to F8.1's editable pages and to the MVP acceptance list as something the sponsor approves. Add a matching BRD assumption.
```

### G4. Teachers see student emails

- **What's wrong:** The teacher report student list (F7.2) shows each student's email.
- **Why it matters:** That is personal data shared with volunteers outside the organization. With discussions deferred, it is also the only way a teacher can reach a student, so teachers will use it.
- **Suggested fix:** Keep it if the sponsor agrees, and say so in the privacy policy. Otherwise show names only and give teachers a contact-through-admin route.

```text
PRD v3.0 F7.2 shows student emails to teachers. Write two options for the sponsor: (1) keep emails visible, with a privacy policy line telling students that teachers of their courses can see their name and email; (2) hide emails from teachers and add a Should requirement for teachers to message a student through the platform or via the admin. Update F7.2, F7.5 and NFR-5 for the default, option (1).
```

### G5. No course review criteria

- **What's wrong:** BR-06 and F6.10 have an admin approve every course, but neither says what the admin checks.
- **Why it matters:** For a heritage organization, accuracy and tone are the real reason for the review gate. Without criteria, reviews are slow and inconsistent, and the 2-day review assumption fails.
- **Suggested fix:** Add a short review checklist to the PRD or the admin quick-start guide, with the sponsor deciding the content standards.

```text
Draft a course review checklist for SmartLMS admins (BR-06, PRD F6.10), labeled draft for the sponsor's input. Include structure checks (already in F6.9), content checks (accuracy, tone and respect for the tradition, sources for factual claims, rights to the material), learner checks (videos play, quizzes match the lessons, captions where available) and accessibility basics. Keep it to one page. Suggest where it should live: a new F6 requirement or the admin quick-start guide in the MVP acceptance list.
```

## Group H: infrastructure and cost

The cost table is all \[TBD\], and its "free tier" assumption does not hold for the chosen database host once the site runs on its own domain. Video hosting also has one unanswered branch.

### H1. Railway is not free in production

- **What's wrong:** The BRD prefers free hosting tiers, and the database is fixed on Railway. Railway's [pricing page](https://railway.com/pricing) offers custom domains on the Free plan only during the trial; the Hobby plan, at a $5 monthly minimum, allows 2. The Free plan also caps each service at 0.5 GB of memory.
- **Why it matters:** A site on the organization's own domain needs a paid plan from day one, so O6 and NFR-9 need a real number.
- **Suggested fix:** Budget the Hobby plan plus usage as the floor, and fill the cost table. Railway's plans also include storage buckets, which could hold PDFs and certificates and keep one vendor (dev team to confirm).

```text
Update the BRD v3.0 Cost considerations table and NFR-9 with these facts from Railway's pricing page (as of December 2026): the Free plan allows custom domains only during the trial and caps memory at 0.5 GB per service; the Hobby plan has a $5 monthly minimum that includes $5 of usage and allows 2 custom domains. Replace "free or entry-level tier" for application hosting and database with the Hobby plan as the expected minimum, leave usage above $5 as [TBD by dev team], and add a line asking the dev team whether Railway storage buckets will hold PDFs and certificates. Do not invent other prices.
```

### H2. Nobody hosts the MP4 fallback

- **What's wrong:** F3.7 and F6.3 accept a direct MP4 link. The out-of-scope list rules out video hosting on SmartLMS's own servers. The BRD's open question about object storage for video was never answered.
- **Why it matters:** Teachers like the persona Dr. Rao will have MP4 files and nowhere to put them. MP4 is also the BRD's fallback if YouTube or Vimeo remove a video.
- **Suggested fix:** Decide who hosts MP4 files (the organization's storage, or teachers' own links) and who pays for the bandwidth. Record it in both documents.

```text
PRD v3.0 accepts direct MP4 links for video lessons (F3.7, F6.3) but rules out hosting video on SmartLMS's own servers, and BRD v3.0 left open whether video goes to object storage. Draft the decision as a question for the sponsor and dev team with two options: (1) the organization keeps MP4 files in its own storage and gives teachers a link; (2) teachers provide their own public MP4 links and SmartLMS stores nothing. For each, state who uploads, who pays for bandwidth, and what happens if the link breaks. Then update the BRD dependencies, cost table and video risk row, and the PRD F3.7, F6.3 and out-of-scope list for option (2) as the default.
```

### H3. MP4 lessons have no captions field

- **What's wrong:** NFR-6 requires captions to be supported in video players. YouTube and Vimeo carry their own captions, but the F6.3 video lesson has no way to attach a caption file for an MP4.
- **Why it matters:** MP4 lessons cannot meet NFR-6 as written.
- **Suggested fix:** Add an optional caption file upload to MP4 video lessons in F6.3.

```text
Add to PRD F6.3 an optional caption file for MP4 video lessons, shown as selectable captions in the F3.7 player. Note that YouTube and Vimeo lessons use the captions set on the host. Update NFR-6 so captions are "supported for every video type" and add one acceptance criterion.
```

### H4. "Block download" cannot be enforced

- **What's wrong:** F3.9 and F6.5 let teachers turn off PDF download.
- **Why it matters:** Any file a browser can display can be saved. Teachers will expect protection the platform cannot give.
- **Suggested fix:** Rename it to "hide the download button" and say plainly that it does not prevent copying.

```text
Reword PRD F3.9 and F6.5 so the teacher option is "Show download button (on/off)", and add a sentence in the course builder help text that hiding the button does not stop a determined learner from saving the file. Keep the default on.
```

### H5. The price field may not fit the likely phase 2 (judgment)

- **What's wrong:** BR-18 asks for a course price field so paid features can be added later. The BRD's own list of likely phase-2 features leads with paid certificates and donations, which a course price does not cover.
- **Why it matters:** The field gives a sense of readiness that may not be real. Any payment feature will need its own records anyway.
- **Suggested fix:** Keep BR-18 cheap: one price field is fine, but reword the rationale so nobody expects it to save a rebuild. Revisit once the sponsor answers the phase-2 question.

```text
Rewrite BR-18 in BRD v3.0 and the matching PRD principle ("Ready for later payments") so they promise only what a single course price field delivers. Add one sentence saying payment features (paid certificates, donations, paid courses) will be designed in phase 2 once the sponsor chooses which comes first. Update the BRD risk "Adding payments later needs major rework" so its mitigation is realistic.
```

## Group I: document cleanup

These eight items are small and mostly mechanical. Six can go through in one prompt; I3 and I7 need a quick answer first.

| ID | What's wrong | Fix |
| --- | --- | --- |
| I1 | The F5 progress formula prints as raw LaTeX in the PDF export | Replace it with plain text: Progress % = completed lessons ÷ total lessons × 100, rounded down |
| I2 | The release plan's stretch list says "F5.6 certificate check"; F5.6 is the code format (Must) and the check page is F5.7 | Change to F5.7 |
| I3 | Urdu is the one language named as excluded (BRD scope, PRD out of scope, phase 2). It reads as carried over from the source FRD | Sponsor names the real future languages; replace Urdu everywhere |
| I4 | The BRD user roles table gives teachers "manage course discussions", while BR-17 is Could and pending | Add "(if BR-17 is approved)" |
| I5 | F2.5 shows a teacher name and bio, but F1.11 lets users edit only their name and password | Add bio to F1.11 for teachers, and to the User entity |
| I6 | F2.1 and F2.5 show estimated total time, but F6.1 does not require estimated minutes per lesson | Require estimated minutes on each lesson, or drop the time display |
| I7 | One role per user means an admin who also teaches needs two accounts, and the permissions table gives admins no submit-for-review path for courses they write | Say admins publish their own courses directly, logged in the audit trail, or allow admin plus teacher |
| I8 | Users cannot change their email address (F1.11) | Add email change with confirmation to the new address, as a Should |

```text
Apply these cleanup fixes to BRD v3.0 and PRD v3.0 and show each change as before and after with its section ID:
1. PRD F5: replace the LaTeX formula with plain text: Progress % = completed lessons ÷ total lessons × 100, rounded down to a whole number.
2. PRD release plan, v1.0 stretch row: "F5.6 certificate check" becomes "F5.7 certificate check page".
3. BRD user roles table: Teacher's "manage course discussions" becomes "manage course discussions (if BR-17 is approved)".
4. PRD F1.11 and the User entity: teachers can also edit a short bio, shown on course landing pages (F2.5).
5. PRD F6.1 and the Lesson entity: estimated minutes is required for every lesson (video lessons may default to the video length), so F2.1 and F2.5 can show a total.
6. PRD F1: add a Should requirement for changing the account email, confirmed by a link sent to the new address, with one acceptance criterion.
Then list anything else in either document that refers to these items and needs the same edit.
```

```text
Two quick decisions, drafted as questions for the sponsor:
(a) BRD v3.0 and PRD v3.0 name Urdu as the one excluded and future language. Which languages does Hindu Heritage Foundation of America expect to add after English? Once answered, replace Urdu in BRD Scope (out of scope and future phases) and in the PRD out-of-scope list and Phase 2 row.
(b) PRD v3.0 allows one role per user. Should an administrator who also teaches publish their own courses directly (logged in the audit trail), or should v1 allow one person to hold both Admin and Teacher roles? Draft the permissions table change and a new F1 or F6 requirement for the first option as the default.
```

## Producing v3.1

Once the sponsor's answers are back and the item prompts have run, one final prompt assembles the changes into v3.1 and a change log, and regenerates the developer summary.

```text
I have accepted the following changes to BRD v3.0 and PRD v3.0 (pasted below, each with its review ID). Produce:
1. A v3.1 change log for each document: review ID, section, one-line description of the change, decided by whom.
2. The updated Document control paragraph for each, listing the v3.1 changes in two or three sentences.
3. A consistency check: any remaining contradiction between BRD v3.1, PRD v3.1 and their open questions, and any requirement whose BRD trace no longer holds.
4. A regenerated prd-summary.md that contains nothing the PRD v3.1 does not say, except implementation details marked as such.
Do not use em dashes.
Accepted changes: [paste here]
```

**Done when:**

- [ ] Sponsor decision memo (A5) sent and answered
- [ ] Every placeholder filled or given an owner and date
- [ ] All 13 High items changed in the text
- [ ] Medium and Low items changed or recorded as deferred
- [ ] prd-summary.md regenerated from PRD v3.1
- [ ] BRD v3.1 signed by the named sponsor, product owner and dev lead

**Questions for the BA before you start:**

1. Have any of the open questions in either document already been answered in meetings or chat, so we can mark those items resolved instead of reopening them?
2. Is there an FRD v1.0 we should check alongside these, since both documents cite it as their source?

## Sources

- [SmartLMS BRD v3.0](SmartLMS-BRD-v3.0.md) (Oct 19, 2026)
- [SmartLMS PRD v3.0](SmartLMS-PRD-v3.0.md) (Oct 28, 2026)
- [prd-summary.md](prd-summary.md)
- [Railway pricing](https://railway.com/pricing), checked December 14, 2026
