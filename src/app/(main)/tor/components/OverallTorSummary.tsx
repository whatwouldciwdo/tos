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
      iconColor: "text-[#374151]",
    },
    {
      label: "Disetujui",
      value: formatNumber(stats.completed),
      meta: "Final approved",
      icon: CheckCircle2,
      iconColor: "text-[#16a34a]",
    },
    {
      label: "Sedang Review",
      value: formatNumber(stats.inProgress),
      meta: "Dalam persetujuan",
      icon: Clock,
      iconColor: "text-[#2563eb]",
    },
    {
      label: "Draft",
      value: formatNumber(stats.drafts),
      meta: "Belum diajukan",
      icon: FileEdit,
      iconColor: "text-[#6b7280]",
    },
    {
      label: "Rata-rata Selesai",
      value: stats.avgDurationFormatted,
      meta: "Dari submit ke selesai",
      icon: Timer,
      iconColor: "text-[#4b5563]",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {cards.map((card, idx) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className={`bg-white border border-[#e5e7eb] rounded-xl px-3.5 py-2.5 ${
              idx === 4 ? "col-span-2 lg:col-span-1" : ""
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#6b7280]">{card.label}</span>
              <Icon className={`w-3.5 h-3.5 shrink-0 ${card.iconColor}`} aria-hidden="true" />
            </div>
            <div className="mt-1 text-xl font-semibold text-[#111827] tabular-nums truncate">
              {card.value}
            </div>
            <p className="text-[11px] text-[#6b7280]">{card.meta}</p>
          </div>
        );
      })}
    </div>
  );
}
