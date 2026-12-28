import Link from "next/link";
import {
  BadgeCheck,
  ClipboardCheck,
  Clock,
  FileText,
  FolderKanban,
  RotateCcw,
  Search,
  ArrowUpRight,
} from "lucide-react";
import Sidebar from "../../components/Sidebar";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  formatNumber,
  formatRelativeTime,
} from "@/lib/format";
import { classifyPbjTorBucket } from "@/lib/pbj";

export type PbjTabFilter = "all" | "pending" | "reviewed" | "revised";

interface PbjDashboardViewProps {
  userName: string;
  userEmail: string;
  userUsername: string;
  positionName: string;
  bidangName: string;
  pbjTab: PbjTabFilter;
  searchQuery: string;
  allPbjTors: any[];
  displayedTors: any[];
  counts: {
    all: number;
    pending: number;
    reviewed: number;
    revised: number;
  };
  recentPbjActivity: any[];
}

function PbjKpiGlyph({
  kind,
}: {
  kind: "total" | "pending" | "reviewed" | "revised";
}) {
  if (kind === "total") {
    return (
      <svg className="w-[18px] h-[18px] text-[#2563eb] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path d="M5 2.5A1.5 1.5 0 0 0 3.5 4v12A1.5 1.5 0 0 0 5 17.5h10a1.5 1.5 0 0 0 1.5-1.5V7.414a1.5 1.5 0 0 0-.44-1.06l-3.414-3.415A1.5 1.5 0 0 0 11.586 2.5H5Z" />
      </svg>
    );
  }
  if (kind === "pending") {
    return (
      <svg className="w-[18px] h-[18px] text-[#0284c7] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm.75-13a.75.75 0 0 0-1.5 0v5c0 .414.336.75.75.75h4a.75.75 0 0 0 0-1.5h-3.25V5Z" clipRule="evenodd" />
      </svg>
    );
  }
  if (kind === "reviewed") {
    return (
      <svg className="w-[18px] h-[18px] text-[#16a34a] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z" clipRule="evenodd" />
      </svg>
    );
  }
  return (
    <svg className="w-[18px] h-[18px] text-[#d97706] shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path fillRule="evenodd" d="M15.312 11.424a5.5 5.5 0 0 1-9.201 2.466l-.312-.311h2.433a.75.75 0 0 0 0-1.5H3.989a.75.75 0 0 0-.75.75v4.242a.75.75 0 0 0 1.5 0v-2.43l.31.31a7 7 0 0 0 11.712-3.138.75.75 0 0 0-1.449-.39Zm1.23-3.723a.75.75 0 0 0 .219-.53V2.929a.75.75 0 0 0-1.5 0V5.36l-.31-.31A7 7 0 0 0 3.239 8.188a.75.75 0 1 0 1.448.389A5.5 5.5 0 0 1 13.89 6.11l.311.31h-2.432a.75.75 0 0 0 0 1.5h4.243a.75.75 0 0 0 .53-.219Z" clipRule="evenodd" />
    </svg>
  );
}

export default function PbjDashboardView({
  userName,
  userEmail,
  userUsername,
  positionName,
  bidangName,
  pbjTab,
  searchQuery,
  allPbjTors,
  displayedTors,
  counts,
  recentPbjActivity,
}: PbjDashboardViewProps) {
  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const reviewedPct =
    counts.all > 0 ? Math.round((counts.reviewed / counts.all) * 100) : 0;

  const buildTabHref = (nextTab: PbjTabFilter) => {
    const p = new URLSearchParams();
    if (nextTab !== "all") p.set("pbjTab", nextTab);
    if (searchQuery) p.set("q", searchQuery);
    const qs = p.toString();
    return qs ? `/tor?${qs}` : "/tor";
  };

  const tabs: { id: PbjTabFilter; label: string; count: number }[] = [
    { id: "all", label: "Semua Masuk PBJ", count: counts.all },
    { id: "pending", label: "Menunggu Review", count: counts.pending },
    { id: "reviewed", label: "Tervalidasi PBJ", count: counts.reviewed },
    { id: "revised", label: "Direvisi PBJ", count: counts.revised },
  ];

  const kpiCards: {
    label: string;
    value: number;
    meta: string;
    kind: "total" | "pending" | "reviewed" | "revised";
  }[] = [
    {
      label: "Total Masuk PBJ",
      value: counts.all,
      meta: "Final approved & riwayat review",
      kind: "total",
    },
    {
      label: "Menunggu Review",
      value: counts.pending,
      meta: "Sudah disetujui approval akhir",
      kind: "pending",
    },
    {
      label: "Tervalidasi PBJ",
      value: counts.reviewed,
      meta: "Review PBJ selesai",
      kind: "reviewed",
    },
    {
      label: "Direvisi PBJ",
      value: counts.revised,
      meta: "Dikembalikan ke pembuat",
      kind: "revised",
    },
  ];

  return (
    <div className="min-h-screen flex bg-white text-[#111827]">
      <Sidebar
        userName={userName}
        userEmail={userEmail}
        userUsername={userUsername}
        userPosition={positionName}
        userBidang={bidangName}
        isSuperAdmin={false}
        isPbjReviewer={true}
        canCreate={false}
        counts={{
          mine: counts.all,
          approve: counts.pending,
          done: counts.reviewed,
          revise: counts.revised,
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        {/* Top bar */}
        <header className="hidden lg:flex h-16 px-6 bg-white border-b border-[#ececef] items-center justify-between gap-4 sticky top-0 z-20">
          <PageBreadcrumb
            items={[
              { label: "TOR System", href: "/tor", icon: FolderKanban },
              { label: "Dashboard Review PBJ", icon: ClipboardCheck },
            ]}
          />

          <form action="/tor" method="get" className="w-full max-w-md">
            {pbjTab !== "all" && (
              <input type="hidden" name="pbjTab" value={pbjTab} />
            )}
            <label htmlFor="pbj-search" className="sr-only">
              Cari TOR
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="pbj-search"
                name="q"
                type="search"
                defaultValue={searchQuery}
                placeholder="Cari judul, ID dokumen, bidang, atau pembuat..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#f9fafb] border border-[#ececef] rounded-xl text-[#111827] placeholder:text-[#a1a1aa] focus:bg-white focus:border-[#111827] focus:outline-none"
              />
            </div>
          </form>

          <span className="px-3 py-1 rounded-full bg-[#f0f9ff] border border-[#bae6fd] text-[#0369a1] text-xs font-medium shrink-0">
            Mode Reviewer PBJ
          </span>
        </header>

        {/* Main workspace + PBJ profile rail */}
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 flex flex-col xl:flex-row gap-5 items-start">
          <main className="flex-1 min-w-0 w-full space-y-5">
            {/* Heading */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#ececef]">
              <div>
                <h2 className="text-base font-semibold text-[#111827]">
                  Antrean &amp; Riwayat Review PBJ
                </h2>
                <p className="text-xs text-[#71717a] mt-0.5">
                  Hanya menampilkan TOR yang sudah disetujui approval terakhir serta TOR yang pernah direview atau direvisi PBJ.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-[#71717a] tabular-nums">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {formatDateTime(new Date())} WIB
              </span>
            </div>

            {/* 4 KPI cards */}
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {kpiCards.map((card) => (
                <div
                  key={card.label}
                  className="bg-white border border-[#ececef] rounded-2xl px-4 py-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-[#52525b]">
                      {card.label}
                    </span>
                    <PbjKpiGlyph kind={card.kind} />
                  </div>
                  <div className="mt-2 text-[26px] leading-tight font-semibold text-[#111827] tabular-nums">
                    {formatNumber(card.value)}
                  </div>
                  <p className="mt-1 text-[11px] text-[#71717a]">{card.meta}</p>
                </div>
              ))}
            </section>

            {/* PBJ filter tabs */}
            <div className="border-b border-[#ececef] flex items-center gap-6 overflow-x-auto">
              {tabs.map((tab) => {
                const active = pbjTab === tab.id;
                return (
                  <Link
                    key={tab.id}
                    href={buildTabHref(tab.id)}
                    className={`pb-2.5 text-[13px] whitespace-nowrap border-b-2 -mb-px flex items-center gap-2 transition-colors ${
                      active
                        ? "border-[#111827] text-[#111827] font-semibold"
                        : "border-transparent text-[#71717a] hover:text-[#111827]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-xs tabular-nums ${
                        active
                          ? "bg-[#111827] text-white"
                          : "bg-[#f4f4f5] text-[#71717a]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Mobile search */}
            <form action="/tor" method="get" className="lg:hidden">
              {pbjTab !== "all" && (
                <input type="hidden" name="pbjTab" value={pbjTab} />
              )}
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  name="q"
                  type="search"
                  defaultValue={searchQuery}
                  placeholder="Cari judul, ID dokumen, bidang, atau pembuat..."
                  className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#ececef] rounded-xl text-[#111827] placeholder:text-[#a1a1aa] focus:border-[#111827] focus:outline-none"
                />
              </div>
            </form>

            {/* PBJ TOR Review Queue List */}
            <section className="bg-white border border-[#ececef] rounded-2xl overflow-hidden">
              {displayedTors.length > 0 ? (
                <div className="divide-y divide-[#ececef]">
                  {displayedTors.map((tor: any) => {
                    const bucket = classifyPbjTorBucket(tor);
                    const badge =
                      bucket === "reviewed"
                        ? {
                            label: "Tervalidasi PBJ",
                            className:
                              "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d]",
                          }
                        : bucket === "pending"
                        ? {
                            label: "Menunggu Review PBJ",
                            className:
                              "bg-[#f0f9ff] border-[#bae6fd] text-[#0369a1]",
                          }
                        : {
                            label:
                              tor.statusStage === "REVISE"
                                ? "Direvisi PBJ (Proses Perbaikan)"
                                : "Pernah Direvisi PBJ",
                            className:
                              "bg-[#fffbeb] border-[#fde68a] text-[#b45309]",
                          };

                    return (
                      <div
                        key={tor.id}
                        className="px-4 py-3.5 hover:bg-[#fafafa] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/tor/${tor.id}/pbj-review`}
                              className="text-sm font-semibold text-[#111827] hover:underline truncate"
                            >
                              {tor.title || "Tanpa Judul"}
                            </Link>
                          </div>

                          {tor.number && (
                            <div className="text-xs text-[#71717a] font-mono truncate">
                              ID : {tor.number}
                            </div>
                          )}

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#71717a] tabular-nums">
                            <span>{tor.bidang?.name || "-"}</span>
                            {tor.workType && (
                              <span className="text-[#3f3f46]">{tor.workType}</span>
                            )}
                            {tor.executionYear && <span>TA {tor.executionYear}</span>}
                            <span>Pembuat: {tor.creator?.name || "-"}</span>
                            {tor.budgetAmount ? (
                              <span className="text-[#18181b] font-medium">
                                {formatCurrency(
                                  tor.budgetAmount,
                                  tor.budgetCurrency || "IDR"
                                )}
                              </span>
                            ) : null}
                          </div>

                          {tor.pbjReviewedAt && (
                            <p className="text-[11px] text-[#15803d] tabular-nums">
                              Divalidasi {formatDateTime(tor.pbjReviewedAt)} WIB
                              {tor.pbjReviewNote ? ` · "${tor.pbjReviewNote}"` : ""}
                            </p>
                          )}
                          {!tor.pbjReviewedAt &&
                            tor.statusStage === "REVISE" &&
                            tor.pbjReviewNote && (
                              <p className="text-[11px] text-[#b45309] line-clamp-1">
                                Catatan revisi PBJ: {tor.pbjReviewNote}
                              </p>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-lg border text-xs font-medium whitespace-nowrap ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                          <Link
                            href={`/tor/${tor.id}/pbj-review`}
                            className="h-8 px-3 bg-[#111827] text-white hover:bg-[#1f2937] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                          >
                            <span>Review PBJ</span>
                            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-6 py-12 text-center space-y-2">
                  <FileText
                    className="w-7 h-7 text-[#a1a1aa] mx-auto"
                    aria-hidden="true"
                  />
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {searchQuery
                      ? "Tidak ada TOR yang cocok"
                      : pbjTab === "pending"
                      ? "Tidak ada TOR menunggu review PBJ"
                      : pbjTab === "reviewed"
                      ? "Belum ada TOR yang divalidasi PBJ"
                      : pbjTab === "revised"
                      ? "Belum ada TOR yang direvisi PBJ"
                      : "Belum ada TOR masuk ke antrean PBJ"}
                  </h3>
                  <p className="text-xs text-[#71717a] max-w-md mx-auto">
                    TOR akan muncul otomatis di sini setelah disetujui oleh approval terakhir atau setelah direview oleh PBJ.
                  </p>
                </div>
              )}
            </section>
          </main>

          {/* Right Profile & PBJ Activity Rail */}
          <aside className="w-full xl:w-[320px] shrink-0">
            <div className="bg-white border border-[#ececef] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              <div
                className="h-20"
                style={{
                  background:
                    "linear-gradient(125deg, #e0f2fe 0%, #dbeafe 50%, #ede9fe 100%)",
                }}
              />

              <div className="px-5 pb-5">
                <div className="w-16 h-16 rounded-full bg-[#18181b] text-white text-lg font-semibold flex items-center justify-center -mt-8 border-4 border-white shadow-sm relative z-10">
                  {initials}
                </div>

                <div className="mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[16px] font-semibold text-[#111827] truncate">
                      {userName}
                    </h3>
                    <BadgeCheck
                      className="w-4 h-4 text-[#0284c7] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {userUsername && (
                      <span className="text-xs text-[#71717a]">
                        @{userUsername}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded-md bg-[#f0f9ff] text-[#0369a1] text-[10px] font-medium">
                      Reviewer PBJ
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717a] mt-1 truncate" title={positionName}>
                    {positionName}
                  </p>
                </div>

                {/* 2 summary tiles */}
                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <div className="bg-[#f8f9fb] rounded-xl p-3 min-w-0">
                    <div className="text-[11px] text-[#71717a]">Menunggu</div>
                    <div className="text-sm font-semibold text-[#0369a1] mt-0.5 tabular-nums">
                      {counts.pending} TOR
                    </div>
                  </div>
                  <div className="bg-[#f8f9fb] rounded-xl p-3 min-w-0">
                    <div className="text-[11px] text-[#71717a]">Tervalidasi</div>
                    <div className="text-sm font-semibold text-[#15803d] mt-0.5 tabular-nums">
                      {counts.reviewed} TOR
                    </div>
                  </div>
                </div>

                {/* Review completion progress */}
                <div className="mt-3 bg-[#f8f9fb] rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#71717a]">Progres validasi PBJ</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {reviewedPct}%
                    </span>
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden flex items-center"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(90deg, #e4e4e7 0 2px, transparent 2px 5px)",
                    }}
                  >
                    <div
                      className="h-full rounded-full transition-all bg-[#0284c7]"
                      style={{
                        width: `${Math.max(reviewedPct, reviewedPct > 0 ? 6 : 0)}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Recent PBJ Review / Revise actions */}
                <div className="mt-5 space-y-2.5">
                  <h4 className="text-xs font-semibold text-[#111827]">
                    Riwayat Review PBJ Terbaru
                  </h4>

                  {recentPbjActivity.length > 0 ? (
                    <div className="space-y-1.5">
                      {recentPbjActivity.map((entry) => {
                        const isRevise = entry.action === "REVISE";
                        return (
                          <Link
                            key={entry.id}
                            href={`/tor/${entry.torId}/pbj-review`}
                            className="p-2 -mx-2 rounded-xl flex items-center gap-2.5 hover:bg-[#f8f9fb] transition-colors"
                          >
                            <span
                              className={`w-8 h-8 rounded-lg border border-[#ececef] flex items-center justify-center shrink-0 ${
                                isRevise
                                  ? "bg-[#fffbeb] text-[#d97706]"
                                  : "bg-[#f0fdf4] text-[#16a34a]"
                              }`}
                            >
                              {isRevise ? (
                                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                              ) : (
                                <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-semibold text-[#111827] truncate">
                                {entry.tor?.title || `TOR #${entry.torId}`}
                              </p>
                              <p className="text-[11px] text-[#71717a] tabular-nums truncate">
                                {isRevise ? "Diminta revisi" : "Tervalidasi PBJ"} ·{" "}
                                {formatRelativeTime(entry.createdAt)}
                              </p>
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717a]">
                      Belum ada riwayat review PBJ yang tercatat.
                    </p>
                  )}
                </div>

                {/* Info note */}
                <div className="mt-5 rounded-xl p-3.5 bg-[#f8fafc] border border-[#ececef] space-y-1">
                  <div className="text-xs font-semibold text-[#111827]">
                    Kewenangan Reviewer PBJ
                  </div>
                  <p className="text-[11px] text-[#52525b] leading-relaxed">
                    Asman PBJ dapat memvalidasi dokumen maupun meminta revisi meskipun TOR sudah disetujui oleh approval terakhir. Total {allPbjTors.length} dokumen dalam pantauan.
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
