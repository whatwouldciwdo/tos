"use client";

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

function CardGlyph({
  kind,
}: {
  kind: "total" | "approved" | "review" | "draft" | "timer";
}) {
  if (kind === "total") {
    return (
      <svg className="w-[18px] h-[18px] text-[#2563eb] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M5 2.5A1.5 1.5 0 0 0 3.5 4v12A1.5 1.5 0 0 0 5 17.5h10a1.5 1.5 0 0 0 1.5-1.5V7.414a1.5 1.5 0 0 0-.44-1.06l-3.414-3.415A1.5 1.5 0 0 0 11.586 2.5H5Z" />
      </svg>
    );
  }
  if (kind === "approved") {
    return (
      <svg className="w-[18px] h-[18px] text-[#16a34a] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clipRule="evenodd" />
      </svg>
    );
  }
  if (kind === "review") {
    return (
      <svg className="w-[18px] h-[18px] text-[#dc2626] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M6 3.75A2.75 2.75 0 0 1 8.75 1h2.5A2.75 2.75 0 0 1 14 3.75v.443c.572.055 1.14.122 1.706.2C17.053 4.582 18 5.75 18 7.07v3.469c0 1.126-.694 2.191-1.83 2.54-1.952.599-4.024.921-6.17.921s-4.219-.322-6.17-.921C2.694 12.73 2 11.665 2 10.539V7.07c0-1.321.947-2.489 2.294-2.676A41.047 41.047 0 0 1 6 4.193V3.75Zm6.5 0v.325a41.622 41.622 0 0 0-5 0V3.75c0-.69.56-1.25 1.25-1.25h2.5c.69 0 1.25.56 1.25 1.25ZM10 10a1 1 0 0 0-1 1v.01a1 1 0 0 0 1 1h.01a1 1 0 0 0 1-1V11a1 1 0 0 0-1-1H10Z" clipRule="evenodd" />
        <path d="M3 15.055v-.684c.126.053.255.1.39.142 2.092.642 4.313.987 6.61.987 2.297 0 4.518-.345 6.61-.987.135-.041.264-.089.39-.142v.684c0 1.347-.985 2.53-2.363 2.686a41.454 41.454 0 0 1-9.274 0C3.985 17.585 3 16.402 3 15.055Z" />
      </svg>
    );
  }
  if (kind === "draft") {
    return (
      <svg className="w-[18px] h-[18px] text-[#7c3aed] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M5.433 13.917l1.262-3.155A4 4 0 0 1 7.58 9.42l6.92-6.918a2.121 2.121 0 0 1 3 3l-6.92 6.918c-.383.383-.84.685-1.343.886l-3.154 1.262a.5.5 0 0 1-.65-.65Z" />
        <path d="M3.5 5.75c0-.69.56-1.25 1.25-1.25H10A.75.75 0 0 0 10 3H4.75A2.75 2.75 0 0 0 2 5.75v9.5A2.75 2.75 0 0 0 4.75 18h9.5A2.75 2.75 0 0 0 17 15.25V10a.75.75 0 0 0-1.5 0v5.25c0 .69-.56 1.25-1.25 1.25h-9.5c-.69 0-1.25-.56-1.25-1.25v-9.5Z" />
      </svg>
    );
  }
  return (
    <svg className="w-[18px] h-[18px] text-[#52525b] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z" clipRule="evenodd" />
    </svg>
  );
}

export default function OverallTorSummary({ stats }: OverallTorSummaryProps) {
  const cards: {
    label: string;
    value: string;
    meta: string;
    kind: "total" | "approved" | "review" | "draft" | "timer";
  }[] = [
    {
      label: "Total TOR",
      value: formatNumber(stats.total),
      meta: "Seluruh bidang",
      kind: "total",
    },
    {
      label: "Disetujui",
      value: formatNumber(stats.completed),
      meta: "Final approved",
      kind: "approved",
    },
    {
      label: "Sedang Review",
      value: formatNumber(stats.inProgress),
      meta: "Dalam persetujuan",
      kind: "review",
    },
    {
      label: "Draft",
      value: formatNumber(stats.drafts),
      meta: "Belum diajukan",
      kind: "draft",
    },
    {
      label: "Rata-rata Selesai",
      value: stats.avgDurationFormatted,
      meta: "Submit ke final",
      kind: "timer",
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
      {cards.map((card, idx) => (
        <div
          key={card.label}
          className={`bg-white border border-[#ececef] rounded-2xl px-4 py-3.5 ${
            idx === 4 ? "col-span-2 lg:col-span-1" : ""
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52525b] truncate">
              {card.label}
            </span>
            <CardGlyph kind={card.kind} />
          </div>
          <div className="mt-2 text-[24px] leading-tight font-semibold text-[#111827] tabular-nums truncate">
            {card.value}
          </div>
          <p className="mt-1 text-[11px] text-[#71717a]">{card.meta}</p>
        </div>
      ))}
    </div>
  );
}
