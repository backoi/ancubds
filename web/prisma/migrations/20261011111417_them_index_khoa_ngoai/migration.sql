DROP INDEX "Listing_status_transactionType_idx";

CREATE INDEX "AuditLog_actorId_occurredAt_idx" ON "AuditLog"("actorId", "occurredAt");

CREATE INDEX "BuyerRequirement_userId_idx" ON "BuyerRequirement"("userId");

CREATE INDEX "CoBroking_listingId_idx" ON "CoBroking"("listingId");

CREATE INDEX "CrmActivity_contactId_idx" ON "CrmActivity"("contactId");

CREATE INDEX "Deal_contactId_idx" ON "Deal"("contactId");

CREATE INDEX "DealStageHistory_dealId_idx" ON "DealStageHistory"("dealId");

CREATE INDEX "Lead_buyerId_idx" ON "Lead"("buyerId");

CREATE INDEX "Lead_listingId_idx" ON "Lead"("listingId");

CREATE INDEX "LegalDocument_propertyId_idx" ON "LegalDocument"("propertyId");

CREATE INDEX "LegalReview_legalCaseId_idx" ON "LegalReview"("legalCaseId");

CREATE INDEX "LegalReview_reviewerId_idx" ON "LegalReview"("reviewerId");

CREATE INDEX "Listing_status_transactionType_publishedAt_idx" ON "Listing"("status", "transactionType", "publishedAt");

CREATE INDEX "Listing_createdById_idx" ON "Listing"("createdById");

CREATE INDEX "Listing_propertyId_idx" ON "Listing"("propertyId");

CREATE INDEX "ListingPriceHistory_listingId_changedAt_idx" ON "ListingPriceHistory"("listingId", "changedAt");

CREATE INDEX "ListingReport_listingId_idx" ON "ListingReport"("listingId");

CREATE INDEX "MatchResult_listingId_idx" ON "MatchResult"("listingId");

CREATE INDEX "MediaAsset_propertyId_sortOrder_idx" ON "MediaAsset"("propertyId", "sortOrder");

CREATE INDEX "Project_developerId_idx" ON "Project"("developerId");

CREATE INDEX "Project_wardId_idx" ON "Project"("wardId");

CREATE INDEX "ProjectBlock_projectId_idx" ON "ProjectBlock"("projectId");

CREATE INDEX "ProjectProgress_projectId_idx" ON "ProjectProgress"("projectId");

CREATE INDEX "ProjectUnit_blockId_idx" ON "ProjectUnit"("blockId");

CREATE INDEX "Property_ownerId_idx" ON "Property"("ownerId");

CREATE INDEX "Property_projectId_idx" ON "Property"("projectId");

CREATE INDEX "Property_wardId_idx" ON "Property"("wardId");

CREATE INDEX "SavedItem_listingId_idx" ON "SavedItem"("listingId");

CREATE INDEX "SavedSearch_userId_idx" ON "SavedSearch"("userId");

CREATE INDEX "UnitHold_heldById_idx" ON "UnitHold"("heldById");

CREATE INDEX "User_orgId_idx" ON "User"("orgId");

CREATE INDEX "Viewing_listingId_idx" ON "Viewing"("listingId");
