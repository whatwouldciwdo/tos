import type { TorStatusStage } from "@prisma/client";

export interface EffectiveWorkflowStep {
  stepNumber: number;
  label: string;
  statusStage: TorStatusStage;
  positionId: number;
  positionName: string;
  isLastStep: boolean;
}

export interface CustomWorkflowStepInput {
  positionId: number;
  positionName?: string;
  label?: string;
}

export function mapStepNumberToStatusStage(stepNumber: number): TorStatusStage {
  if (stepNumber <= 1) return "APPROVAL_1";
  if (stepNumber === 2) return "APPROVAL_2";
  if (stepNumber === 3) return "APPROVAL_3";
  if (stepNumber === 4) return "APPROVAL_4";
  return "APPROVAL_4_1";
}

export function normalizeCustomWorkflowSteps(
  rawSteps: unknown
): EffectiveWorkflowStep[] {
  if (!Array.isArray(rawSteps)) return [];

  const validItems = rawSteps
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const positionId = Number(obj.positionId);
      if (!Number.isFinite(positionId) || positionId <= 0) return null;
      const positionName = String(obj.positionName || obj.label || "").trim();
      const label = String(obj.label || positionName || "").trim();
      return { positionId, positionName, label };
    })
    .filter((item): item is { positionId: number; positionName: string; label: string } => Boolean(item));

  if (validItems.length === 0) return [];

  return validItems.map((item, idx) => {
    const stepNumber = idx + 1;
    const isLastStep = idx === validItems.length - 1;
    const fallbackName = item.positionName || item.label || `Tahap ${stepNumber}`;
    return {
      stepNumber,
      positionId: item.positionId,
      positionName: fallbackName,
      label: item.label || (isLastStep ? `Final Approval (${fallbackName})` : `Approval ${stepNumber} (${fallbackName})`),
      statusStage: mapStepNumberToStatusStage(stepNumber),
      isLastStep,
    };
  });
}

export function mapTemplateSteps(
  steps: Array<{
    stepNumber: number;
    label: string;
    statusStage: TorStatusStage;
    positionId: number;
    isLastStep?: boolean;
    position?: { name?: string | null } | null;
  }> = []
): EffectiveWorkflowStep[] {
  const sorted = [...steps].sort((a, b) => a.stepNumber - b.stepNumber);
  return sorted.map((step, idx) => ({
    stepNumber: step.stepNumber,
    label: step.label,
    statusStage: step.statusStage,
    positionId: step.positionId,
    positionName: step.position?.name || step.label,
    isLastStep:
      typeof step.isLastStep === "boolean"
        ? step.isLastStep
        : idx === sorted.length - 1,
  }));
}

export function resolveEffectiveWorkflowSteps(
  tor: {
    workflowMode?: string | null;
    customWorkflowSteps?: unknown;
  },
  templateSteps: Array<{
    stepNumber: number;
    label: string;
    statusStage: TorStatusStage;
    positionId: number;
    isLastStep?: boolean;
    position?: { name?: string | null } | null;
  }> = []
): EffectiveWorkflowStep[] {
  if (tor.workflowMode === "CUSTOM") {
    const custom = normalizeCustomWorkflowSteps(tor.customWorkflowSteps);
    if (custom.length > 0) {
      return custom;
    }
  }
  return mapTemplateSteps(templateSteps);
}

export function getFinalApproverName(steps: EffectiveWorkflowStep[]): string {
  if (steps.length === 0) return "MENG";
  const last = steps.find((s) => s.isLastStep) || steps[steps.length - 1];
  return last.positionName || last.label || "MENG";
}
