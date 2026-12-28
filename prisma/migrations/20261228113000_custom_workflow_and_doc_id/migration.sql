-- Add custom workflow fields to Tor (preserving all existing Bidang template workflows)
ALTER TABLE "Tor"
  ADD COLUMN IF NOT EXISTS "workflowMode" TEXT NOT NULL DEFAULT 'TEMPLATE',
  ADD COLUMN IF NOT EXISTS "customWorkflowSteps" JSONB;
