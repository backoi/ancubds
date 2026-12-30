UPDATE "Property"
SET "legalTier" = NULL, "legalScore" = NULL
WHERE "legalStatus" <> 'VERIFIED' AND ("legalTier" IS NOT NULL OR "legalScore" IS NOT NULL);
