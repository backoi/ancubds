CREATE TABLE "Feedback" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "kind" TEXT NOT NULL,
    "score" INTEGER,
    "message" TEXT,
    "name" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "path" TEXT,
    "userId" TEXT,
    "status" TEXT NOT NULL DEFAULT 'MOI',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Feedback_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "Feedback_kind_status_idx" ON "Feedback"("kind", "status");

CREATE INDEX "Feedback_createdAt_idx" ON "Feedback"("createdAt");
