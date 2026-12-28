"use client";

import { FileText, CheckCircle2, Clock, FileEdit, Timer } from "lucide-react";
import { formatNumber } from "@/lib/format";

export interface OverallTorStats {
  total: number;
  completed: number;
  inProgress: number;
  drafts: number;
  avgDurationFormatted: string;
}

interface OverallTorSummaryProps {
  stats: OverallTorStats;
}

export default function OverallTorSummary({ stats }: OverallTorSummaryProps) {
  const cards = [
    {
      label: "Total TOR",
      value: formatNumber(stats.total),
      meta: "Seluruh bidang",
      icon: FileText,
      iconBg: "bg-[#eff6ff] text-[#2563eb]",
      metaColor: "text-[#16a34a]",
    },
    {
      label: "Disetujui",
      value: formatNumber(stats.completed),
      meta: "Final approved",
      icon: CheckCircle2,
      iconBg: "bg-[#f0fdf4] text-[#16a34a]",
      metaColor: "text-[#16a34a]",
    },
    {
      label: "Sedang Review",
      value: formatNumber(stats.inProgress),
      meta: "Dalam persetujuan",
      icon: Clock,
      iconBg: "bg-[#fef2f2] text-[#dc2626]",
      metaColor: "text-[#6b7280]",
    },
    {
      label: "Draft",
      value: formatNumber(stats.drafts),
      meta: "Belum diajukan",
      icon: FileEdit,
      iconBg: "bg-[#f5f3ff] text-[#7c3aed]",
      metaColor: "text-[#6b7280]",
    },
    {
      label: "Rata-rata Selesai",
      value: stats.avgDurationFormatted,
      meta: "Submit ke final",
      icon: Timer,
      iconBg: "bg-[#fffbeb] text-[#d97706]",
      metaColor: "text-[#6b7280]",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`bg-white border border-[#ececef] rounded-2xl px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)] ${
              idx === 4 ? "col-span-2 lg:col-span-1" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#52525b] truncate">
                {card.label}
              </span>
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-1.5 text-[24px] leading-tight font-semibold text-[#111827] tabular-nums truncate">
              {card.value}
            </div>
            <p className={`mt-1 text-[11px] font-medium ${card.metaColor}`}>
              {card.meta}
            </p>
          </div>
        );
      })}
    </div>
  );
}
