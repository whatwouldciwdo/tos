-- Preserve historical creator name & position on submitted TORs even if User.name is later renamed
ALTER TABLE "Tor"
  ADD COLUMN IF NOT EXISTS "creatorNameSnapshot" TEXT,
  ADD COLUMN IF NOT EXISTS "creatorPositionSnapshot" TEXT;

-- 1. Backfill already-submitted TORs from their first SUBMIT history snapshot (most accurate historical record)
UPDATE "Tor" t
SET
  "creatorNameSnapshot" = h."actedByNameSnapshot",
  "creatorPositionSnapshot" = h."actedByPositionSnapshot"
FROM (
  SELECT DISTINCT ON ("torId")
    "torId",
    "actedByNameSnapshot",
    "actedByPositionSnapshot"
  FROM "TorApprovalHistory"
  WHERE "action" = 'SUBMIT'
  ORDER BY "torId", "createdAt" ASC
) h
WHERE t."id" = h."torId"
  AND t."creatorNameSnapshot" IS NULL;

-- 2. Fallback backfill for any non-DRAFT TOR without a SUBMIT history row
UPDATE "Tor" t
SET
  "creatorNameSnapshot" = u."name",
  "creatorPositionSnapshot" = p."name"
FROM "User" u
LEFT JOIN "Position" p ON p."id" = u."positionId"
WHERE t."creatorUserId" = u."id"
  AND t."statusStage" <> 'DRAFT'
  AND t."creatorNameSnapshot" IS NULL;
