"use client";

import { FileText, Clock, CheckCircle2, FileEdit } from "lucide-react";
import { formatNumber } from "@/lib/format";

interface DashboardStatsProps {
  stats: {
    total: number;
    pending: number;
    drafts: number;
    completed: number;
  };
  className?: string;
}

export default function DashboardStats({ stats, className = "" }: DashboardStatsProps) {
  const cards = [
    {
      label: "Total TOR",
      value: formatNumber(stats.total),
      meta: "Semua dokumen Anda",
      icon: FileText,
      iconColor: "text-[#374151]",
    },
    {
      label: "Sedang Review",
      value: formatNumber(stats.pending),
      meta: "Menunggu persetujuan",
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
      label: "Disetujui",
      value: formatNumber(stats.completed),
      meta: "Final approved",
      icon: CheckCircle2,
      iconColor: "text-[#16a34a]",
    },
  ];

  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-3 ${className}`}>
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="bg-white border border-[#e5e7eb] rounded-xl px-3.5 py-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#6b7280]">{card.label}</span>
              <Icon className={`w-3.5 h-3.5 shrink-0 ${card.iconColor}`} aria-hidden="true" />
            </div>
            <div className="mt-1 text-xl font-semibold text-[#111827] tabular-nums">
              {card.value}
            </div>
            <p className="text-[11px] text-[#6b7280]">{card.meta}</p>
          </div>
        );
      })}
    </div>
  );
}
