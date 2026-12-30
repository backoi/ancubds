ALTER TABLE "User" ADD COLUMN "deletionRequestedAt" DATETIME;
ALTER TABLE "User" ADD COLUMN "anonymizedAt" DATETIME;
CREATE INDEX "User_deletionRequestedAt_idx" ON "User"("deletionRequestedAt");
