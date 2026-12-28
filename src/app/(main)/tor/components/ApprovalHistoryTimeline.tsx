"use client";

import { CheckCircle2, XCircle, RotateCcw, Send, FileEdit, Download, ClipboardCheck } from "lucide-react";
import { formatDateTime } from "@/lib/format";

interface ApprovalHistoryEntry {
  id: number;
  action: string;
  fromStatusStage: string | null;
  toStatusStage: string;
  actedByNameSnapshot: string;
  actedByPositionSnapshot: string;
  note: string | null;
  createdAt: string | Date;
  stepNumber: number;
}

interface ApprovalHistoryTimelineProps {
  history: ApprovalHistoryEntry[];
  className?: string;
}

const actionConfig: Record<
  string,
  { label: string; icon: typeof Send; iconClass: string }
> = {
  SUBMIT: {
    label: "Diajukan",
    icon: Send,
    iconClass: "bg-[#eff6ff] text-[#2563eb] border-[#bfdbfe]",
  },
  APPROVE: {
    label: "Disetujui",
    icon: CheckCircle2,
    iconClass: "bg-[#f0fdf4] text-[#16a34a] border-[#bbf7d0]",
  },
  REVISE: {
    label: "Permintaan Revisi",
    icon: RotateCcw,
    iconClass: "bg-[#fffbeb] text-[#d97706] border-[#fde68a]",
  },
  REJECT: {
    label: "Ditolak",
    icon: XCircle,
    iconClass: "bg-[#fef2f2] text-[#dc2626] border-[#fecaca]",
  },
  EXPORT: {
    label: "Diekspor",
    icon: Download,
    iconClass: "bg-[#f3f4f6] text-[#374151] border-[#e5e7eb]",
  },
  REVIEW: {
    label: "Review PBJ",
    icon: ClipboardCheck,
    iconClass: "bg-[#f0f9ff] text-[#0369a1] border-[#bae6fd]",
  },
};

export default function ApprovalHistoryTimeline({
  history,
  className = "",
}: ApprovalHistoryTimelineProps) {
  if (!history || history.length === 0) {
    return (
      <div className={`py-8 text-center ${className}`}>
        <FileEdit className="w-8 h-8 mx-auto text-[#9ca3af] mb-2" aria-hidden="true" />
        <p className="text-sm text-[#6b7280]">Belum ada riwayat persetujuan.</p>
      </div>
    );
  }

  const sortedHistory = [...history].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-sm font-semibold text-[#111827]">Riwayat Aktivitas</h3>

      <div className="space-y-0">
        {sortedHistory.map((entry, index) => {
          const config = actionConfig[entry.action] || actionConfig.SUBMIT;
          const Icon = config.icon;
          const isLast = index === sortedHistory.length - 1;

          return (
            <div key={entry.id} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${config.iconClass}`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
                {!isLast && <div className="w-px flex-1 min-h-[24px] bg-[#e5e7eb] my-1" />}
              </div>

              <div className={`flex-1 min-w-0 ${isLast ? "" : "pb-4"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#111827]">
                      {config.label} oleh {entry.actedByNameSnapshot}
                    </p>
                    <p className="text-xs text-[#6b7280] mt-0.5">
                      {entry.actedByPositionSnapshot}
                    </p>
                  </div>
                  <span className="text-xs text-[#6b7280] whitespace-nowrap tabular-nums">
                    {formatDateTime(entry.createdAt)}
                  </span>
                </div>

                {entry.note && (
                  <p className="mt-2 px-3 py-2 rounded-lg bg-[#f9fafb] border border-[#e5e7eb] text-xs text-[#374151]">
                    {entry.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
