-- AlterTable
ALTER TABLE "QuizAttempt" ADD COLUMN "clientAttemptId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "QuizAttempt_clientAttemptId_key" ON "QuizAttempt"("clientAttemptId");
