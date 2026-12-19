-- Indexes for course reports and admin analytics. Does not touch Course.searchVector.
CREATE INDEX "User_role_createdAt_idx" ON "User"("role", "createdAt");
CREATE INDEX "Course_publishedAt_idx" ON "Course"("publishedAt");
CREATE INDEX "Enrollment_enrolledAt_idx" ON "Enrollment"("enrolledAt");
CREATE INDEX "Enrollment_completedAt_idx" ON "Enrollment"("completedAt");
CREATE INDEX "LessonProgress_lessonId_status_idx" ON "LessonProgress"("lessonId", "status");
CREATE INDEX "LessonProgress_completedAt_idx" ON "LessonProgress"("completedAt");
CREATE INDEX "QuizAttempt_quizId_submittedAt_idx" ON "QuizAttempt"("quizId", "submittedAt");
CREATE INDEX "Certificate_issuedAt_idx" ON "Certificate"("issuedAt");
