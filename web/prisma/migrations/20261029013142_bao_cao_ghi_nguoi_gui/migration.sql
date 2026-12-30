PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ListingReport" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "listingId" TEXT NOT NULL,
    "reasonCode" TEXT NOT NULL,
    "note" TEXT,
    "reporterId" TEXT,
    "reporterPhone" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ListingReport_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ListingReport_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ListingReport" ("createdAt", "id", "listingId", "note", "reasonCode", "reporterPhone", "status") SELECT "createdAt", "id", "listingId", "note", "reasonCode", "reporterPhone", "status" FROM "ListingReport";
DROP TABLE "ListingReport";
ALTER TABLE "new_ListingReport" RENAME TO "ListingReport";
CREATE INDEX "ListingReport_listingId_idx" ON "ListingReport"("listingId");
CREATE INDEX "ListingReport_reporterId_idx" ON "ListingReport"("reporterId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

UPDATE "ListingReport"
SET "reporterId" = (
  SELECT u."id" FROM "User" u
  WHERE u."phone" = "ListingReport"."reporterPhone" AND u."anonymizedAt" IS NULL
)
WHERE "reporterPhone" IS NOT NULL AND "reporterPhone" <> '';
