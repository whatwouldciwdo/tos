"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, ArrowUpRight } from "lucide-react";

export interface AdminTorItem {
  id: number;
  number: string | null;
  title: string;
  bidangName: string;
  creatorName: string;
  creatorPosition: string;
  statusStage: string;
  isFinalApproved: boolean;
  createdAt: string;
  startTime: string;
  completedTime: string | null;
  durationMs: number | null;
  durationFormatted: string;
  isCompleted: boolean;
}

export interface AdminTorStats {
  total: number;
  completed: number;
  inProgress: number;
  drafts: number;
  avgDurationFormatted: string;
}

interface AdminTorCompletionSectionProps {
  stats?: AdminTorStats;
  tors: AdminTorItem[];
}

export default function AdminTorCompletionSection({
  stats,
  tors,
}: AdminTorCompletionSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"completed" | "all" | "inProgress">("completed");

  const completedCount = stats?.completed ?? tors.filter((t) => t.isCompleted).length;
  const inProgressCount =
    stats?.inProgress ??
    tors.filter((t) => !t.isCompleted && t.statusStage !== "DRAFT").length;
  const totalCount = stats?.total ?? tors.length;

  const filteredTors = useMemo(() => {
    return tors.filter((tor) => {
      if (activeTab === "completed" && !tor.isCompleted) return false;
      if (activeTab === "inProgress" && (tor.isCompleted || tor.statusStage === "DRAFT")) return false;

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        tor.title.toLowerCase().includes(q) ||
        (tor.number || "").toLowerCase().includes(q) ||
        tor.creatorName.toLowerCase().includes(q) ||
        tor.bidangName.toLowerCase().includes(q)
      );
    });
  }, [tors, activeTab, searchQuery]);

  return (
    <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-[#e5e7eb] flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#111827]">
            Durasi Penyelesaian TOR
          </h2>
          <p className="text-xs text-[#6b7280] mt-0.5 tabular-nums">
            {filteredTors.length} dokumen ditampilkan
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="inline-flex items-center bg-[#f3f4f6] p-0.5 rounded-lg">
            {[
              { id: "completed" as const, label: `Selesai (${completedCount})` },
              { id: "inProgress" as const, label: `Proses (${inProgressCount})` },
              { id: "all" as const, label: `Semua (${totalCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  activeTab === tab.id
                    ? "bg-white text-[#111827] shadow-sm"
                    : "text-[#6b7280] hover:text-[#111827]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search
              className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af] pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari judul, nomor, atau bidang..."
              className="w-full h-8 pl-8 pr-3 text-xs bg-white border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-xs font-medium text-[#6b7280]">
              <th className="py-2.5 px-4 text-left">Judul TOR</th>
              <th className="py-2.5 px-4 text-left">Pembuat</th>
              <th className="py-2.5 px-4 text-left">Mulai</th>
              <th className="py-2.5 px-4 text-left">Selesai</th>
              <th className="py-2.5 px-4 text-left">Durasi</th>
              <th className="py-2.5 px-4 text-left">Status</th>
              <th className="py-2.5 px-4 text-right">Detail</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#e5e7eb]">
            {filteredTors.map((tor) => {
              const isFinished = tor.isCompleted;
              return (
                <tr key={tor.id} className="hover:bg-[#f9fafb] transition-colors">
                  <td className="py-3 px-4 align-top max-w-[320px]">
                    <Link
                      href={`/tor/${tor.id}`}
                      className="font-medium text-[#111827] hover:underline block leading-snug break-words"
                    >
                      {tor.title}
                    </Link>
                    <div className="text-xs text-[#6b7280] mt-0.5 flex flex-wrap items-center gap-2">
                      <span className="font-mono">{tor.number || "DRAFT"}</span>
                      <span>{tor.bidangName}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top">
                    <div className="text-xs font-medium text-[#111827]">
                      {tor.creatorName}
                    </div>
                    <div
                      className="text-xs text-[#6b7280] truncate max-w-[180px]"
                      title={tor.creatorPosition}
                    >
                      {tor.creatorPosition || "-"}
                    </div>
                  </td>

                  <td className="py-3 px-4 align-top text-xs text-[#374151] tabular-nums whitespace-nowrap">
                    {tor.startTime}
                  </td>

                  <td className="py-3 px-4 align-top text-xs text-[#374151] tabular-nums whitespace-nowrap">
                    {isFinished && tor.completedTime ? tor.completedTime : "-"}
                  </td>

                  <td className="py-3 px-4 align-top text-xs font-medium text-[#111827] tabular-nums whitespace-nowrap">
                    {isFinished ? tor.durationFormatted : `${tor.durationFormatted} (berjalan)`}
                  </td>

                  <td className="py-3 px-4 align-top">
                    {isFinished ? (
                      <span className="px-2 py-0.5 rounded-md bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-xs font-medium whitespace-nowrap">
                        Disetujui
                      </span>
                    ) : tor.statusStage === "DRAFT" ? (
                      <span className="px-2 py-0.5 rounded-md bg-[#f3f4f6] text-[#4b5563] text-xs font-medium whitespace-nowrap">
                        Draft
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-[#fffbeb] border border-[#fde68a] text-[#b45309] text-xs font-medium whitespace-nowrap">
                        {tor.statusStage.replace(/_/g, " ")}
                      </span>
                    )}
                  </td>

                  <td className="py-3 px-4 align-top text-right">
                    <Link
                      href={`/tor/${tor.id}`}
                      className="h-8 px-2.5 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1"
                    >
                      <span>Buka</span>
                      <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              );
            })}

            {filteredTors.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-[#6b7280]">
                  <p>Tidak ada dokumen TOR yang cocok dengan filter.</p>
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="mt-2 h-8 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] cursor-pointer"
                    >
                      Reset pencarian
                    </button>
                  )}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
