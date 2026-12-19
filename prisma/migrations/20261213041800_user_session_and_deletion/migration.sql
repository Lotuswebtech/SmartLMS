-- AlterTable
ALTER TABLE "Invitation" ADD COLUMN "name" TEXT;

-- AlterTable
ALTER TABLE "User" ADD COLUMN "deletionRequestedAt" TIMESTAMP(3),
ADD COLUMN "sessionVersion" INTEGER NOT NULL DEFAULT 0;
