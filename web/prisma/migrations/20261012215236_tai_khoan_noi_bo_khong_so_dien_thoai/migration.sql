PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;

CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "phone" TEXT,
    "email" TEXT,
    "fullName" TEXT NOT NULL,
    "username" TEXT,
    "passwordHash" TEXT,
    "avatarUrl" TEXT,
    "roles" TEXT NOT NULL DEFAULT 'USER',
    "kycStatus" TEXT NOT NULL DEFAULT 'NONE',
    "kycVerifiedAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deletionRequestedAt" DATETIME,
    "anonymizedAt" DATETIME,
    "orgId" TEXT,
    CONSTRAINT "User_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

INSERT INTO "new_User"
  ("id","phone","email","fullName","username","passwordHash","avatarUrl","roles",
   "kycStatus","kycVerifiedAt","createdAt","deletionRequestedAt","anonymizedAt","orgId")
SELECT
   "id","phone","email","fullName","username","passwordHash","avatarUrl","roles",
   "kycStatus","kycVerifiedAt","createdAt","deletionRequestedAt","anonymizedAt","orgId"
FROM "User";

DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";

CREATE UNIQUE INDEX "User_phone_key" ON "User"("phone");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_orgId_idx" ON "User"("orgId");
CREATE INDEX "User_deletionRequestedAt_idx" ON "User"("deletionRequestedAt");

PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
