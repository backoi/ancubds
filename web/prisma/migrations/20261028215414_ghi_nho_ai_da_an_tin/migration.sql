ALTER TABLE "Listing" ADD COLUMN "hiddenBy" TEXT;

UPDATE "Listing"
SET "hiddenBy" = COALESCE((
  SELECT CASE WHEN a."action" = 'OWNER_LISTING_HIDDEN' THEN 'OWNER' ELSE 'MOD' END
  FROM "AuditLog" a
  WHERE a."resourceType" = 'Listing'
    AND a."resourceId" = "Listing"."id"
    AND a."action" IN ('LISTING_HIDDEN', 'OWNER_LISTING_HIDDEN')
  ORDER BY a."seq" DESC
  LIMIT 1
), 'MOD')
WHERE "status" = 'HIDDEN';
