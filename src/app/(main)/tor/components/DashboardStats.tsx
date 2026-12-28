"use client";

import { FileText, Clock, FileEdit, CheckCircle2 } from "lucide-react";
import { formatNumber } from "@/lib/format";

interface DashboardStatsProps {
  stats: {
    total: number;
    pending: number;
    drafts: number;
    completed: number;
  };
}

export default function DashboardStats({ stats }: DashboardStatsProps) {
  const cards = [
    {
      label: "Total TOR",
      value: stats.total,
      meta: "Semua dokumen Anda",
      icon: FileText,
      iconBg: "bg-[#eff6ff] text-[#2563eb]",
      metaColor: "text-[#16a34a]",
    },
    {
      label: "Sedang Review",
      value: stats.pending,
      meta: "Menunggu persetujuan",
      icon: Clock,
      iconBg: "bg-[#fef2f2] text-[#dc2626]",
      metaColor: "text-[#6b7280]",
    },
    {
      label: "Draft",
      value: stats.drafts,
      meta: "Belum diajukan",
      icon: FileEdit,
      iconBg: "bg-[#f5f3ff] text-[#7c3aed]",
      metaColor: "text-[#6b7280]",
    },
    {
      label: "Disetujui",
      value: stats.completed,
      meta: "Final approved",
      icon: CheckCircle2,
      iconBg: "bg-[#f0fdf4] text-[#16a34a]",
      metaColor: "text-[#16a34a]",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white border border-[#ececef] rounded-2xl px-4 py-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.02)]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#52525b]">
                {card.label}
              </span>
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${card.iconBg}`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-1.5 text-[26px] leading-tight font-semibold text-[#111827] tabular-nums">
              {formatNumber(card.value)}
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
