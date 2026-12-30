/*
  Warnings:

  - You are about to drop the column `districtName` on the `Poi` table. All the data in the column will be lost.
  - You are about to drop the column `districtName` on the `Project` table. All the data in the column will be lost.
  - You are about to drop the column `districtName` on the `Property` table. All the data in the column will be lost.
  - Added the required column `wardName` to the `Poi` table without a default value. This is not possible if the table is not empty.
  - Added the required column `wardName` to the `Project` table without a default value. This is not possible if the table is not empty.
  - Added the required column `wardName` to the `Property` table without a default value. This is not possible if the table is not empty.

*/
ALTER TABLE "Location" ADD COLUMN "kind" TEXT;

PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Poi" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "subtype" TEXT,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "wardName" TEXT NOT NULL
);
INSERT INTO "new_Poi" ("category", "id", "lat", "lng", "name", "subtype") SELECT "category", "id", "lat", "lng", "name", "subtype" FROM "Poi";
DROP TABLE "Poi";
ALTER TABLE "new_Poi" RENAME TO "Poi";
CREATE INDEX "Poi_category_idx" ON "Poi"("category");
CREATE TABLE "new_Project" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "developerId" TEXT,
    "addressLine" TEXT NOT NULL,
    "wardId" TEXT,
    "wardName" TEXT NOT NULL,
    "provinceName" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "projectType" TEXT NOT NULL,
    "scale" TEXT,
    "totalUnits" INTEGER,
    "priceFromVnd" REAL,
    "priceToVnd" REAL,
    "handoverYear" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'SELLING',
    "description" TEXT NOT NULL,
    "amenities" TEXT NOT NULL DEFAULT '',
    "coverUrl" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Project_developerId_fkey" FOREIGN KEY ("developerId") REFERENCES "Organization" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Project_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Project" ("addressLine", "amenities", "coverUrl", "createdAt", "description", "developerId", "handoverYear", "id", "lat", "lng", "name", "priceFromVnd", "priceToVnd", "projectType", "provinceName", "scale", "slug", "status", "totalUnits", "wardId") SELECT "addressLine", "amenities", "coverUrl", "createdAt", "description", "developerId", "handoverYear", "id", "lat", "lng", "name", "priceFromVnd", "priceToVnd", "projectType", "provinceName", "scale", "slug", "status", "totalUnits", "wardId" FROM "Project";
DROP TABLE "Project";
ALTER TABLE "new_Project" RENAME TO "Project";
CREATE UNIQUE INDEX "Project_slug_key" ON "Project"("slug");
CREATE INDEX "Project_developerId_idx" ON "Project"("developerId");
CREATE INDEX "Project_wardId_idx" ON "Project"("wardId");
CREATE TABLE "new_Property" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "code" TEXT NOT NULL,
    "nationalCode" TEXT,
    "propertyType" TEXT NOT NULL,
    "areaSqm" REAL NOT NULL,
    "bedrooms" INTEGER,
    "bathrooms" INTEGER,
    "floors" INTEGER,
    "direction" TEXT,
    "balconyDir" TEXT,
    "frontageM" REAL,
    "roadWidthM" REAL,
    "furnishing" TEXT,
    "legalDocType" TEXT,
    "addressLine" TEXT NOT NULL,
    "streetName" TEXT,
    "wardId" TEXT,
    "wardName" TEXT NOT NULL,
    "provinceName" TEXT NOT NULL,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "hideExactLocation" BOOLEAN NOT NULL DEFAULT false,
    "legalStatus" TEXT NOT NULL DEFAULT 'DRAFT',
    "verifiedAt" DATETIME,
    "legalScore" INTEGER,
    "legalTier" TEXT,
    "ownerId" TEXT NOT NULL,
    "projectId" TEXT,
    "unitId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Property_wardId_fkey" FOREIGN KEY ("wardId") REFERENCES "Location" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Property_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Property_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "ProjectUnit" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Property" ("addressLine", "areaSqm", "balconyDir", "bathrooms", "bedrooms", "code", "createdAt", "direction", "floors", "frontageM", "furnishing", "hideExactLocation", "id", "lat", "legalDocType", "legalScore", "legalStatus", "legalTier", "lng", "nationalCode", "ownerId", "projectId", "propertyType", "provinceName", "roadWidthM", "streetName", "unitId", "updatedAt", "verifiedAt", "wardId") SELECT "addressLine", "areaSqm", "balconyDir", "bathrooms", "bedrooms", "code", "createdAt", "direction", "floors", "frontageM", "furnishing", "hideExactLocation", "id", "lat", "legalDocType", "legalScore", "legalStatus", "legalTier", "lng", "nationalCode", "ownerId", "projectId", "propertyType", "provinceName", "roadWidthM", "streetName", "unitId", "updatedAt", "verifiedAt", "wardId" FROM "Property";
DROP TABLE "Property";
ALTER TABLE "new_Property" RENAME TO "Property";
CREATE UNIQUE INDEX "Property_code_key" ON "Property"("code");
CREATE UNIQUE INDEX "Property_nationalCode_key" ON "Property"("nationalCode");
CREATE UNIQUE INDEX "Property_unitId_key" ON "Property"("unitId");
CREATE INDEX "Property_legalStatus_idx" ON "Property"("legalStatus");
CREATE INDEX "Property_legalScore_idx" ON "Property"("legalScore");
CREATE INDEX "Property_propertyType_idx" ON "Property"("propertyType");
CREATE INDEX "Property_wardName_idx" ON "Property"("wardName");
CREATE INDEX "Property_ownerId_idx" ON "Property"("ownerId");
CREATE INDEX "Property_projectId_idx" ON "Property"("projectId");
CREATE INDEX "Property_wardId_idx" ON "Property"("wardId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
