-- AlterEnum
ALTER TYPE "TorActionType" ADD VALUE IF NOT EXISTS 'REVIEW';

-- AlterTable
ALTER TABLE "Tor"
  ADD COLUMN IF NOT EXISTS "pbjReviewedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "pbjReviewedByUserId" INTEGER,
  ADD COLUMN IF NOT EXISTS "pbjReviewedByName" TEXT,
  ADD COLUMN IF NOT EXISTS "pbjReviewNote" TEXT;

-- Mark Manager Enjiniring step as the final formal approval step
UPDATE "WorkflowStep" ws
SET "isLastStep" = true
FROM "Position" p
WHERE ws."positionId" = p."id"
  AND (
    UPPER(p."name") LIKE '%MANAGER ENJINIRING%'
    OR UPPER(p."name") LIKE '%MANAGER ENGINEERING%'
    OR UPPER(ws."label") LIKE '%MANAGER ENJINIRING%'
    OR UPPER(ws."label") LIKE '%MANAGER ENGINEERING%'
  );

-- Clamp any existing TOR pointing to the removed PBJ step back to the new final step (MENG)
UPDATE "Tor" t
SET "currentStepNumber" = sub.max_step,
    "statusStage" = sub.final_stage
FROM (
  SELECT w."bidangId",
         ws."stepNumber" AS max_step,
         ws."statusStage" AS final_stage
  FROM "Workflow" w
  JOIN "WorkflowStep" ws ON ws."workflowId" = w."id"
  JOIN "Position" p ON ws."positionId" = p."id"
  WHERE UPPER(p."name") LIKE '%MANAGER ENJINIRING%'
     OR UPPER(p."name") LIKE '%MANAGER ENGINEERING%'
     OR UPPER(ws."label") LIKE '%MANAGER ENJINIRING%'
     OR UPPER(ws."label") LIKE '%MANAGER ENGINEERING%'
) sub
WHERE t."bidangId" = sub."bidangId"
  AND t."currentStepNumber" > sub.max_step;

-- Remove Asman Pengadaan (PBJ) from formal approval workflow steps
DELETE FROM "WorkflowStep" ws
USING "Position" p
WHERE ws."positionId" = p."id"
  AND (
    UPPER(p."name") LIKE '%PENGADAAN%'
    OR UPPER(ws."label") LIKE '%PENGADAAN%'
  );
