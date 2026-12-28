"use client";

import { CheckCircle2, Circle, Clock, ClipboardCheck } from "lucide-react";
import { formatDateTime } from "@/lib/format";

interface WorkflowStep {
  stepNumber: number;
  label: string;
  statusStage: string;
  positionName?: string;
}

interface PbjReviewInfo {
  reviewedAt?: string | Date | null;
  reviewedByName?: string | null;
  note?: string | null;
}

interface ApprovalProgressBarProps {
  workflowSteps: WorkflowStep[];
  currentStepNumber: number;
  isFinalApproved: boolean;
  variant?: "compact" | "detailed";
  className?: string;
  approvalDates?: Record<number, string | Date>;
  pbjReview?: PbjReviewInfo;
  workflowMode?: string;
}

export default function ApprovalProgressBar({
  workflowSteps,
  currentStepNumber,
  isFinalApproved,
  variant = "compact",
  className = "",
  approvalDates = {},
  pbjReview,
  workflowMode,
}: ApprovalProgressBarProps) {
  const sortedSteps = [...workflowSteps].sort((a, b) => a.stepNumber - b.stepNumber);
  const totalSteps = sortedSteps.length;
  const finalApproverName =
    sortedSteps.length > 0
      ? sortedSteps[sortedSteps.length - 1].positionName ||
        sortedSteps[sortedSteps.length - 1].label
      : "MENG";

  const getStepStatus = (step: WorkflowStep) => {
    if (isFinalApproved) return "completed";
    if (step.stepNumber < currentStepNumber) return "completed";
    if (step.stepNumber === currentStepNumber) return "current";
    return "pending";
  };

  const getProgressPercentage = () => {
    if (isFinalApproved) return 100;
    if (currentStepNumber === 0 || totalSteps === 0) return 0;
    return Math.min(100, ((currentStepNumber - 1) / totalSteps) * 100);
  };

  if (variant === "compact") {
    const currentStep = sortedSteps.find((s) => s.stepNumber === currentStepNumber);

    return (
      <div className={`space-y-3 ${className}`}>
        <div className="h-1.5 w-full bg-[#e5e7eb] rounded-full overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${
              isFinalApproved ? "bg-[#16a34a]" : "bg-[#2563eb]"
            }`}
            style={{ width: `${getProgressPercentage()}%` }}
          />
        </div>

        <div
          className="grid gap-2"
          style={{ gridTemplateColumns: `repeat(${Math.max(1, totalSteps)}, minmax(0, 1fr))` }}
        >
          {sortedSteps.map((step) => {
            const status = getStepStatus(step);
            const displayText = step.positionName || step.label;
            return (
              <div
                key={step.stepNumber}
                className="flex flex-col items-center text-center min-w-0"
                title={displayText}
              >
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium border tabular-nums ${
                    status === "completed"
                      ? "bg-[#16a34a] text-white border-[#16a34a]"
                      : status === "current"
                      ? "bg-[#2563eb] text-white border-[#2563eb]"
                      : "bg-white text-[#6b7280] border-[#d1d5db]"
                  }`}
                >
                  {status === "completed" ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    step.stepNumber
                  )}
                </div>
                <span
                  className={`mt-1 text-xs truncate w-full hidden sm:block ${
                    status === "current"
                      ? "text-[#1d4ed8] font-medium"
                      : status === "completed"
                      ? "text-[#15803d]"
                      : "text-[#6b7280]"
                  }`}
                >
                  {displayText}
                </span>
              </div>
            );
          })}
        </div>

        <p className="text-xs text-[#6b7280]">
          {isFinalApproved
            ? `Persetujuan final selesai (${finalApproverName}).`
            : currentStepNumber === 0
            ? "Belum diajukan."
            : `Tahap ${currentStepNumber} dari ${totalSteps}: ${currentStep?.positionName || currentStep?.label || "-"}`}
        </p>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-[#111827] truncate">
            Alur Persetujuan (Final: {finalApproverName})
          </h3>
          {workflowMode === "CUSTOM" && (
            <span className="px-2 py-0.5 rounded bg-[#eff6ff] border border-[#bfdbfe] text-[#1d4ed8] text-[11px] font-medium shrink-0">
              Custom
            </span>
          )}
        </div>
        <span className="text-xs text-[#6b7280] tabular-nums shrink-0">
          {isFinalApproved ? "Selesai" : `${currentStepNumber} / ${totalSteps} tahap`}
        </span>
      </div>

      <div className="space-y-0">
        {sortedSteps.map((step, index) => {
          const status = getStepStatus(step);
          const isLast = index === sortedSteps.length - 1;
          const approvedDate = approvalDates[step.stepNumber];

          return (
            <div key={step.stepNumber} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                    status === "completed"
                      ? "bg-[#f0fdf4] text-[#16a34a] border border-[#bbf7d0]"
                      : status === "current"
                      ? "bg-[#eff6ff] text-[#2563eb] border border-[#bfdbfe]"
                      : "bg-[#f9fafb] text-[#9ca3af] border border-[#e5e7eb]"
                  }`}
                >
                  {status === "completed" ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : status === "current" ? (
                    <Clock className="w-4 h-4" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" />
                  )}
                </div>

                {!isLast && (
                  <div
                    className={`w-px flex-1 min-h-[24px] my-1 ${
                      status === "completed" ? "bg-[#86efac]" : "bg-[#e5e7eb]"
                    }`}
                  />
                )}
              </div>

              <div className={`flex-1 min-w-0 ${isLast ? "" : "pb-4"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium ${
                        status === "current"
                          ? "text-[#1d4ed8]"
                          : status === "completed"
                          ? "text-[#111827]"
                          : "text-[#6b7280]"
                      }`}
                    >
                      Tahap {step.stepNumber}: {step.positionName || step.label}
                      {isLast && (
                        <span className="ml-2 text-xs font-normal text-[#6b7280]">
                          (Final)
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[#6b7280] mt-0.5 tabular-nums">
                      {status === "completed"
                        ? approvedDate
                          ? `Disetujui · ${formatDateTime(approvedDate)} WIB`
                          : "Disetujui"
                        : status === "current"
                        ? "Menunggu persetujuan"
                        : "Belum diproses"}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Non-approval review indicator for Asman PBJ */}
      <div className="pt-4 border-t border-[#e5e7eb]">
        <div className="flex items-start gap-3 p-3 rounded-lg bg-[#f9fafb] border border-[#e5e7eb]">
          <span
            className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${
              pbjReview?.reviewedAt
                ? "bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]"
                : "bg-white text-[#6b7280] border-[#e5e7eb]"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#111827]">
                Review Pengadaan (Asman PBJ)
              </span>
              <span className="text-xs text-[#6b7280]">Non-approval</span>
            </div>
            {pbjReview?.reviewedAt ? (
              <>
                <p className="text-xs text-[#15803d] tabular-nums">
                  Direview oleh {pbjReview.reviewedByName || "Asman PBJ"} ·{" "}
                  {formatDateTime(pbjReview.reviewedAt)} WIB
                </p>
                {pbjReview.note && (
                  <p className="text-xs text-[#4b5563] mt-1">{pbjReview.note}</p>
                )}
              </>
            ) : (
              <p className="text-xs text-[#6b7280]">
                Belum direview PBJ. PBJ tetap dapat melakukan validasi maupun revisi setelah persetujuan final.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
