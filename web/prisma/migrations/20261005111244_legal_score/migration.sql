ALTER TABLE "Property" ADD COLUMN "legalScore" INTEGER;
ALTER TABLE "Property" ADD COLUMN "legalTier" TEXT;

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_LegalCase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "propertyId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "checklistVersion" TEXT NOT NULL DEFAULT 'v1',
    "gatesOk" BOOLEAN NOT NULL DEFAULT false,
    "score" INTEGER,
    "scoreJson" TEXT,
    "scoreVersion" TEXT NOT NULL DEFAULT '2026-09-28',
    "riskFlags" TEXT NOT NULL DEFAULT '',
    "autoCheckResult" TEXT,
    "nationalLookup" TEXT,
    "assignedToId" TEXT,
    "priority" INTEGER NOT NULL DEFAULT 2,
    "slaDueAt" DATETIME,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decidedAt" DATETIME,
    CONSTRAINT "LegalCase_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_LegalCase" ("assignedToId", "autoCheckResult", "checklistVersion", "decidedAt", "id", "nationalLookup", "priority", "propertyId", "riskFlags", "slaDueAt", "status", "submittedAt") SELECT "assignedToId", "autoCheckResult", "checklistVersion", "decidedAt", "id", "nationalLookup", "priority", "propertyId", "riskFlags", "slaDueAt", "status", "submittedAt" FROM "LegalCase";
DROP TABLE "LegalCase";
ALTER TABLE "new_LegalCase" RENAME TO "LegalCase";
CREATE UNIQUE INDEX "LegalCase_propertyId_key" ON "LegalCase"("propertyId");
CREATE INDEX "LegalCase_status_priority_idx" ON "LegalCase"("status", "priority");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

CREATE INDEX "Property_legalScore_idx" ON "Property"("legalScore");
