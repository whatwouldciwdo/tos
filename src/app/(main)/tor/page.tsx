import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import TorListItem from "./TorListItem";
import { cleanPrisma } from "@/lib/prisma-clean";
import DashboardStats from "./components/DashboardStats";
import OverallTorSummary, { OverallTorStats } from "./components/OverallTorSummary";
import Sidebar from "../components/Sidebar";
import {
  Plus,
  Search,
  FileText,
  SlidersHorizontal,
  ScrollText,
  ArrowUpRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Send,
  Download,
  Clock,
  ClipboardCheck,
  Maximize2,
} from "lucide-react";
import { formatDate, formatDateTime, formatDuration, formatRelativeTime } from "@/lib/format";
import { isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";

type PageProps = {
  searchParams?: Promise<{
    view?: string;
    q?: string;
  }>;
};

const ACTIVITY_LABELS: Record<string, { label: string; icon: typeof Send; className: string }> = {
  SUBMIT: { label: "Diajukan", icon: Send, className: "text-[#2563eb] bg-[#eff6ff]" },
  APPROVE: { label: "Disetujui", icon: CheckCircle2, className: "text-[#16a34a] bg-[#f0fdf4]" },
  REVISE: { label: "Revisi", icon: RotateCcw, className: "text-[#d97706] bg-[#fffbeb]" },
  REJECT: { label: "Ditolak", icon: XCircle, className: "text-[#dc2626] bg-[#fef2f2]" },
  EXPORT: { label: "Ekspor", icon: Download, className: "text-[#374151] bg-[#f3f4f6]" },
  REVIEW: { label: "Review PBJ", icon: ClipboardCheck, className: "text-[#0369a1] bg-[#f0f9ff]" },
};

export default async function TorListPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sessionUser = await getCurrentUser();
  const rawView = params?.view;
  const view: "mine" | "approve" | "drafts" =
    rawView === "approve" ? "approve" : rawView === "drafts" ? "drafts" : "mine";
  const searchQuery = (params?.q || "").trim();

  const dbUser = await prisma.user.findUnique({
    where: { id: sessionUser.id },
    select: {
      id: true,
      name: true,
      username: true,
      email: true,
      positionId: true,
      isSuperAdmin: true,
      position: {
        select: {
          name: true,
          bidangId: true,
          bidang: { select: { name: true } },
          positionRoles: { include: { role: true } },
        },
      },
    },
  });

  const hasSuperAdminRole = dbUser?.position?.positionRoles?.some(
    (pr) =>
      pr.role?.name?.toUpperCase() === "SUPER_ADMIN" ||
      pr.role?.name?.toUpperCase() === "ADMIN"
  );
  const isSuperAdmin = Boolean(dbUser?.isSuperAdmin || hasSuperAdminRole);
  const userName = dbUser?.name || "User";
  const positionName = dbUser?.position?.name || "-";
  const bidangName = dbUser?.position?.bidang?.name || "-";

  const mineWhere = isSuperAdmin ? {} : { creatorUserId: sessionUser.id };

  // Compute pending approval / PBJ review query condition
  const isPbjUser = isPbjPosition(dbUser?.position?.name);
  let approveTorWhere: any = null;
  let filterCustomAndTemplateByPosition = false;
  if (isSuperAdmin) {
    approveTorWhere = { statusStage: { not: "DRAFT" }, isFinalApproved: false };
  } else if (isPbjUser) {
    // Asman PBJ sees non-DRAFT TORs waiting for PBJ review (including final-approved TORs)
    approveTorWhere = { statusStage: { not: "DRAFT" }, pbjReviewedAt: null };
  } else if (dbUser?.positionId) {
    // Fetch active in-flight TORs and match accurately against each TOR's effective workflow (template or custom)
    approveTorWhere = {
      statusStage: { notIn: ["DRAFT", "REVISE"] },
      isFinalApproved: false,
    };
    filterCustomAndTemplateByPosition = true;
  }

  const [allMineTors, rawPendingApprovalTors, recentActivityRaw] = await Promise.all([
    prisma.tor.findMany({
      where: mineWhere,
      include: {
        bidang: true,
        creator: { include: { position: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    approveTorWhere
      ? prisma.tor.findMany({
          where: approveTorWhere,
          include: {
            bidang: true,
            creator: { include: { position: true } },
          },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([] as any[]),
    prisma.torApprovalHistory.findMany({
      where: isSuperAdmin
        ? {}
        : {
            OR: [
              { tor: { creatorUserId: sessionUser.id } },
              { actedByUserId: sessionUser.id },
            ],
          },
      include: {
        tor: { select: { id: true, title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
  ]);

  // Preload template workflows for all involved bidangs so both pending matching & list progress bars are exact.
  const involvedBidangIds = [
    ...new Set([
      ...allMineTors.map((t) => t.bidangId),
      ...rawPendingApprovalTors.map((t: any) => t.bidangId),
    ]),
  ];
  const workflows =
    involvedBidangIds.length > 0
      ? await prisma.workflow.findMany({
          where: { bidangId: { in: involvedBidangIds } },
          include: {
            steps: {
              orderBy: { stepNumber: "asc" },
              include: { position: true },
            },
          },
        })
      : [];

  const templateWorkflowStepsMap: Record<number, any[]> = {};
  workflows.forEach((wf) => {
    templateWorkflowStepsMap[wf.bidangId] = wf.steps;
  });

  const pendingApprovalTors = filterCustomAndTemplateByPosition
    ? rawPendingApprovalTors.filter((tor: any) => {
        const effectiveSteps = resolveEffectiveWorkflowSteps(
          tor,
          templateWorkflowStepsMap[tor.bidangId] || []
        );
        const currentStep = effectiveSteps.find(
          (s) => s.stepNumber === tor.currentStepNumber
        );
        if (!currentStep) return false;
        return (
          currentStep.positionId === dbUser?.positionId ||
          Boolean(
            dbUser?.position?.name &&
              currentStep.positionName === dbUser.position.name
          )
        );
      })
    : rawPendingApprovalTors;

  const stats = {
    total: allMineTors.length,
    drafts: allMineTors.filter((t) => t.statusStage === "DRAFT").length,
    pending: allMineTors.filter(
      (t) => t.statusStage !== "DRAFT" && !t.isFinalApproved && t.statusStage !== "REVISE"
    ).length,
    revise: allMineTors.filter((t) => t.statusStage === "REVISE" && !t.isFinalApproved).length,
    completed: allMineTors.filter((t) => t.isFinalApproved).length,
  };

  let displayedTors =
    view === "approve"
      ? pendingApprovalTors
      : view === "drafts"
      ? allMineTors.filter((t) => t.statusStage === "DRAFT")
      : allMineTors;

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    displayedTors = displayedTors.filter((t: any) => {
      const title = (t.title || "").toLowerCase();
      const number = (t.number || "").toLowerCase();
      const bidang = (t.bidang?.name || "").toLowerCase();
      const creator = (t.creator?.name || "").toLowerCase();
      const workType = (t.workType || "").toLowerCase();
      return (
        title.includes(q) ||
        number.includes(q) ||
        bidang.includes(q) ||
        creator.includes(q) ||
        workType.includes(q)
      );
    });
  }

  const torWorkflowStepsMap: Record<number, any[]> = {};
  displayedTors.forEach((tor: any) => {
    torWorkflowStepsMap[tor.id] = resolveEffectiveWorkflowSteps(
      tor,
      templateWorkflowStepsMap[tor.bidangId] || []
    );
  });

  const torListSafe = cleanPrisma(displayedTors);

  let overallStats: OverallTorStats | null = null;
  let analyticsSourceTors = allMineTors;
  if (isSuperAdmin) {
    const allTorsForStats = await prisma.tor.findMany({
      select: {
        id: true,
        statusStage: true,
        isFinalApproved: true,
        createdAt: true,
        updatedAt: true,
        bidang: { select: { name: true } },
        history: {
          select: { action: true, createdAt: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    analyticsSourceTors = allTorsForStats as any;

    const completedDurations: number[] = [];
    allTorsForStats.forEach((t) => {
      if (t.isFinalApproved) {
        const submitEvent = t.history.find((h) => h.action === "SUBMIT");
        const startTime = submitEvent
          ? new Date(submitEvent.createdAt).getTime()
          : new Date(t.createdAt).getTime();
        const finalApprove = t.history.filter((h) => h.action === "APPROVE").pop();
        const endTime = finalApprove
          ? new Date(finalApprove.createdAt).getTime()
          : new Date(t.updatedAt).getTime();
        if (endTime >= startTime) {
          completedDurations.push(endTime - startTime);
        }
      }
    });

    const avgMs =
      completedDurations.length > 0
        ? completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length
        : 0;

    overallStats = {
      total: allTorsForStats.length,
      completed: allTorsForStats.filter((t) => t.isFinalApproved).length,
      inProgress: allTorsForStats.filter(
        (t) => t.statusStage !== "DRAFT" && !t.isFinalApproved
      ).length,
      drafts: allTorsForStats.filter((t) => t.statusStage === "DRAFT").length,
      avgDurationFormatted: avgMs > 0 ? formatDuration(avgMs) : "-",
    };
  }

  // Real status breakdown for segmented horizontal bar
  const breakdownTotal = analyticsSourceTors.length;
  const breakdownApproved = analyticsSourceTors.filter((t) => t.isFinalApproved).length;
  const breakdownRevise = analyticsSourceTors.filter(
    (t) => !t.isFinalApproved && t.statusStage === "REVISE"
  ).length;
  const breakdownReview = analyticsSourceTors.filter(
    (t) =>
      !t.isFinalApproved &&
      t.statusStage !== "DRAFT" &&
      t.statusStage !== "REVISE"
  ).length;
  const breakdownDraft = analyticsSourceTors.filter((t) => t.statusStage === "DRAFT").length;

  const pct = (count: number) =>
    breakdownTotal > 0 ? Math.round((count / breakdownTotal) * 100) : 0;

  const statusSegments = [
    {
      label: "Disetujui",
      count: breakdownApproved,
      pct: pct(breakdownApproved),
      barClass: "bg-[#16a34a]",
      dotClass: "bg-[#16a34a]",
    },
    {
      label: "Sedang Review",
      count: breakdownReview,
      pct: pct(breakdownReview),
      barClass: "bg-[#2563eb]",
      dotClass: "bg-[#2563eb]",
    },
    {
      label: "Perlu Revisi",
      count: breakdownRevise,
      pct: pct(breakdownRevise),
      barClass: "bg-[#d97706]",
      dotClass: "bg-[#d97706]",
    },
    {
      label: "Draft",
      count: breakdownDraft,
      pct: pct(breakdownDraft),
      barClass: "bg-[#d1d5db]",
      dotClass: "bg-[#d1d5db]",
    },
  ];

  // Real per-bidang distribution for vertical bar chart
  const bidangCountsMap = new Map<string, { name: string; total: number; done: number }>();
  analyticsSourceTors.forEach((t) => {
    const rawName = (t.bidang?.name || "Lainnya").replace(/^Bidang\s+/i, "");
    const existing = bidangCountsMap.get(rawName) || { name: rawName, total: 0, done: 0 };
    existing.total += 1;
    if (t.isFinalApproved) existing.done += 1;
    bidangCountsMap.set(rawName, existing);
  });
  const bidangBars = Array.from(bidangCountsMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);
  const maxBidangTotal = Math.max(1, ...bidangBars.map((b) => b.total));

  // Real actionable items for right rail ("Menunggu Aksi")
  const actionItemsMap = new Map<
    number,
    { id: number; title: string; kind: "approve" | "revise"; date: Date | string }
  >();
  pendingApprovalTors.forEach((t) => {
    actionItemsMap.set(t.id, {
      id: t.id,
      title: t.title || "Tanpa Judul",
      kind: "approve",
      date: t.updatedAt || t.createdAt,
    });
  });
  allMineTors
    .filter((t) => !t.isFinalApproved && t.statusStage === "REVISE")
    .forEach((t) => {
      if (!actionItemsMap.has(t.id)) {
        actionItemsMap.set(t.id, {
          id: t.id,
          title: t.title || "Tanpa Judul",
          kind: "revise",
          date: t.updatedAt || t.createdAt,
        });
      }
    });
  const actionItems = Array.from(actionItemsMap.values()).slice(0, 3);

  const completionTotal = isSuperAdmin && overallStats ? overallStats.total : stats.total;
  const completionDone = isSuperAdmin && overallStats ? overallStats.completed : stats.completed;
  const completionPct =
    completionTotal > 0 ? Math.round((completionDone / completionTotal) * 100) : 0;

  const initials = userName
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const buildViewHref = (nextView: "mine" | "approve" | "drafts") => {
    const p = new URLSearchParams();
    if (nextView !== "mine") p.set("view", nextView);
    if (searchQuery) p.set("q", searchQuery);
    const qs = p.toString();
    return qs ? `/tor?${qs}` : "/tor";
  };

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] text-[#111827]">
      <Sidebar
        userName={userName}
        userEmail={dbUser?.email || ""}
        userUsername={dbUser?.username || ""}
        userPosition={positionName}
        userBidang={bidangName}
        isSuperAdmin={isSuperAdmin}
        canCreate={true}
        counts={{
          mine: allMineTors.length,
          approve: pendingApprovalTors.length,
          drafts: stats.drafts,
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        {/* Top bar */}
        <header className="hidden lg:flex h-14 px-6 bg-white border-b border-[#e5e7eb] items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#6b7280]">TOR System</span>
            <span className="text-[#d1d5db]">/</span>
            <h1 className="font-semibold text-[#111827] truncate">Dashboard</h1>
          </div>

          <form action="/tor" method="get" className="w-full max-w-sm">
            {view !== "mine" && <input type="hidden" name="view" value={view} />}
            <label htmlFor="topbar-search" className="sr-only">
              Cari TOR
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="topbar-search"
                name="q"
                type="search"
                defaultValue={searchQuery}
                placeholder="Cari judul, nomor, atau bidang..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:bg-white focus:border-[#111827] focus:outline-none"
              />
            </div>
          </form>

          <Link
            href="/tor/create"
            className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Buat TOR</span>
          </Link>
        </header>

        {/* Main workspace + right rail */}
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col xl:flex-row gap-4 items-start">
          {/* Primary column */}
          <main className="flex-1 min-w-0 w-full space-y-3.5">
            {/* Heading + mobile primary action */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-3">
                <h2 className="text-lg font-semibold text-[#111827]">
                  {view === "approve"
                    ? "Perlu Persetujuan"
                    : view === "drafts"
                    ? "Draft Saya"
                    : "Ringkasan TOR"}
                </h2>
                <span className="text-xs text-[#6b7280] tabular-nums">
                  {formatDateTime(new Date())} WIB
                </span>
              </div>
              <Link
                href="/tor/create"
                className="lg:hidden h-8 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Buat TOR</span>
              </Link>
            </div>

            {/* Underline view tabs */}
            <div className="border-b border-[#e5e7eb] flex items-center gap-5 overflow-x-auto">
              {[
                { id: "mine" as const, label: "Semua TOR", count: allMineTors.length },
                {
                  id: "approve" as const,
                  label: "Perlu Persetujuan",
                  count: pendingApprovalTors.length,
                },
                { id: "drafts" as const, label: "Draft Saya", count: stats.drafts },
              ].map((tab) => {
                const active = view === tab.id;
                return (
                  <Link
                    key={tab.id}
                    href={buildViewHref(tab.id)}
                    className={`pb-2 text-sm whitespace-nowrap border-b-2 -mb-px flex items-center gap-1.5 transition-colors ${
                      active
                        ? "border-[#111827] text-[#111827] font-medium"
                        : "border-transparent text-[#6b7280] hover:text-[#111827]"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="text-xs tabular-nums text-[#6b7280]">
                      {tab.count}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Overview KPI strip */}
            <section aria-label="Statistik TOR">
              {isSuperAdmin && overallStats ? (
                <OverallTorSummary stats={overallStats} />
              ) : (
                <DashboardStats
                  stats={{
                    total: stats.total,
                    pending: stats.pending + stats.revise,
                    drafts: stats.drafts,
                    completed: stats.completed,
                  }}
                />
              )}
            </section>

            {/* Workload status strip */}
            <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                {
                  label: "Draft",
                  value: breakdownDraft,
                  ring: "border-[#d1d5db] text-[#4b5563]",
                },
                {
                  label: "Sedang Review",
                  value: breakdownReview,
                  ring: "border-[#2563eb] text-[#1d4ed8]",
                },
                {
                  label: "Perlu Revisi",
                  value: breakdownRevise,
                  ring: "border-[#d97706] text-[#b45309]",
                },
                {
                  label: "Disetujui",
                  value: breakdownApproved,
                  ring: "border-[#16a34a] text-[#15803d]",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="bg-white border border-[#e5e7eb] rounded-xl px-3 py-2 flex items-center gap-2.5 min-w-0"
                >
                  <span
                    className={`w-7 h-7 rounded-full border-2 flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 ${item.ring}`}
                  >
                    {item.value}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#111827] truncate">
                      {item.label}
                    </div>
                    <div className="text-[11px] text-[#6b7280] tabular-nums">
                      {pct(item.value)}% total
                    </div>
                  </div>
                </div>
              ))}
            </section>

            {/* Collapsible TOR List */}
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Daftar TOR
                  {searchQuery ? (
                    <span className="font-normal text-[#6b7280] ml-2">
                      Hasil untuk &quot;{searchQuery}&quot; ({torListSafe.length})
                    </span>
                  ) : (
                    <span className="font-normal text-[#6b7280] ml-2 tabular-nums">
                      ({torListSafe.length})
                    </span>
                  )}
                </h3>
                <div className="flex items-center gap-3">
                  {searchQuery && (
                    <Link
                      href={view === "mine" ? "/tor" : `/tor?view=${view}`}
                      className="text-xs font-medium text-[#2563eb] hover:underline"
                    >
                      Reset pencarian
                    </Link>
                  )}
                  <Link
                    href={
                      view === "drafts"
                        ? "/tor/list?status=draft"
                        : "/tor/list"
                    }
                    className="h-7 px-2.5 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] hover:text-[#111827] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors"
                  >
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span>Perluas</span>
                  </Link>
                </div>
              </div>

              <div className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden xl:max-h-[210px] overflow-y-auto">
                {torListSafe.length > 0 ? (
                  torListSafe.map((tor: any) => (
                    <TorListItem
                      key={tor.id}
                      tor={tor}
                      isCreator={tor.creatorUserId === sessionUser.id}
                      canClone={tor.creatorUserId === sessionUser.id || isSuperAdmin}
                      isPbjReviewer={isPbjUser || isSuperAdmin}
                      view={view}
                      workflowSteps={torWorkflowStepsMap[tor.id] || []}
                    />
                  ))
                ) : (
                  <div className="px-6 py-6 text-center space-y-2">
                    <FileText
                      className="w-6 h-6 text-[#9ca3af] mx-auto"
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5">
                      <h4 className="text-sm font-semibold text-[#111827]">
                        {searchQuery
                          ? "Tidak ada TOR yang cocok"
                          : view === "approve"
                          ? "Tidak ada TOR menunggu persetujuan"
                          : view === "drafts"
                          ? "Belum ada draft TOR"
                          : "Belum ada TOR"}
                      </h4>
                      <p className="text-xs text-[#6b7280] max-w-sm mx-auto">
                        {searchQuery
                          ? "Coba kata kunci lain atau hapus filter pencarian."
                          : view === "approve"
                          ? "Semua dokumen yang perlu persetujuan Anda sudah selesai diproses."
                          : "Mulai dengan membuat dokumen TOR baru."}
                      </p>
                    </div>
                    {!searchQuery && view !== "approve" && (
                      <div className="pt-0.5">
                        <Link
                          href="/tor/create"
                          className="h-8 px-3.5 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Buat TOR Pertama</span>
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </section>

            {/* Recent real activity */}
            <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#e5e7eb] flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Aktivitas Terbaru
                </h3>
                {isSuperAdmin && (
                  <Link
                    href="/admin"
                    className="text-xs font-medium text-[#4b5563] hover:text-[#111827] inline-flex items-center gap-1"
                  >
                    <span>Lihat semua</span>
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>

              {recentActivityRaw.length > 0 ? (
                <div className="divide-y divide-[#e5e7eb] xl:max-h-[160px] overflow-y-auto">
                  {recentActivityRaw.map((entry) => {
                    const meta = ACTIVITY_LABELS[entry.action] || ACTIVITY_LABELS.SUBMIT;
                    const Icon = meta.icon;
                    return (
                      <Link
                        key={entry.id}
                        href={`/tor/${entry.torId}`}
                        className="px-4 py-2 flex items-center justify-between gap-3 hover:bg-[#f9fafb] transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${meta.className}`}
                          >
                            <Icon className="w-3 h-3" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs text-[#111827] truncate">
                              <span className="font-medium">
                                {entry.actedByNameSnapshot}
                              </span>{" "}
                              <span className="text-[#6b7280]">
                                ({meta.label.toLowerCase()})
                              </span>{" "}
                              <span className="font-medium">
                                {entry.tor?.title || `TOR #${entry.torId}`}
                              </span>
                            </p>
                            <p className="text-[11px] text-[#6b7280] tabular-nums">
                              {formatRelativeTime(entry.createdAt)} ·{" "}
                              {entry.actedByPositionSnapshot}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs text-[#6b7280] shrink-0 hidden sm:inline">
                          {meta.label}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="px-4 py-4 text-center text-xs text-[#6b7280]">
                  Belum ada aktivitas approval yang tercatat.
                </div>
              )}
            </section>

            {/* Real-data analytics cards placed at bottom below Aktivitas Terbaru */}
            <section className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {/* Segmented status composition */}
              <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex flex-col justify-between gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#111827]">
                      Komposisi Status TOR
                    </h3>
                    <p className="text-[11px] text-[#6b7280]">
                      {isSuperAdmin ? "Seluruh bidang" : "Dokumen Anda"}
                    </p>
                  </div>
                  <span className="text-[11px] text-[#6b7280] tabular-nums">
                    {breakdownTotal} dokumen
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <div className="text-xl font-semibold text-[#111827] tabular-nums">
                    {breakdownTotal}{" "}
                    <span className="text-xs font-normal text-[#6b7280]">total TOR</span>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] tabular-nums">
                    {statusSegments.map((seg) => (
                      <div key={seg.label} className="text-right">
                        <span className="font-semibold text-[#111827]">{seg.pct}%</span>{" "}
                        <span className="text-[#6b7280]">({seg.count})</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="h-2.5 w-full bg-[#f3f4f6] rounded-full overflow-hidden flex">
                    {breakdownTotal > 0
                      ? statusSegments.map((seg) =>
                          seg.count > 0 ? (
                            <div
                              key={seg.label}
                              className={`h-full ${seg.barClass}`}
                              style={{ width: `${(seg.count / breakdownTotal) * 100}%` }}
                              title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                            />
                          ) : null
                        )
                      : null}
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] text-[#4b5563]">
                    {statusSegments.map((seg) => (
                      <span key={seg.label} className="inline-flex items-center gap-1.5">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${seg.dotClass}`}
                          aria-hidden="true"
                        />
                        <span>{seg.label}</span>
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Per-bidang vertical bar chart */}
              <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex flex-col justify-between gap-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-[#111827]">
                      Distribusi TOR per Bidang
                    </h3>
                    <p className="text-[11px] text-[#6b7280]">
                      Jumlah dokumen berdasarkan bidang
                    </p>
                  </div>
                  <span className="text-[11px] text-[#6b7280] tabular-nums">
                    {bidangBars.length} bidang
                  </span>
                </div>

                {bidangBars.length > 0 ? (
                  <div className="grid grid-flow-col auto-cols-fr gap-2.5 items-end h-20 pt-3 border-b border-[#e5e7eb]">
                    {bidangBars.map((bar, idx) => {
                      const heightPct = Math.max(
                        14,
                        Math.round((bar.total / maxBidangTotal) * 100)
                      );
                      const barColors = [
                        "bg-[#2563eb]",
                        "bg-[#16a34a]",
                        "bg-[#d97706]",
                        "bg-[#4b5563]",
                        "bg-[#6b7280]",
                      ];
                      return (
                        <div
                          key={bar.name}
                          className="h-full flex flex-col items-center justify-end gap-1 min-w-0"
                          title={`${bar.name}: ${bar.total} TOR (${bar.done} disetujui)`}
                        >
                          <span className="text-[11px] font-semibold text-[#111827] tabular-nums leading-none">
                            {bar.total}
                          </span>
                          <div
                            className={`w-full max-w-[44px] rounded-t ${barColors[idx % barColors.length]}`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="h-20 flex items-center justify-center text-xs text-[#6b7280] bg-[#f9fafb] rounded-lg">
                    Belum ada data TOR untuk ditampilkan.
                  </div>
                )}

                {bidangBars.length > 0 && (
                  <div className="grid grid-flow-col auto-cols-fr gap-2.5">
                    {bidangBars.map((bar) => (
                      <div key={bar.name} className="text-center min-w-0">
                        <div
                          className="text-[11px] font-medium text-[#374151] truncate"
                          title={bar.name}
                        >
                          {bar.name}
                        </div>
                        <div className="text-[11px] text-[#6b7280] tabular-nums">
                          {bar.done} selesai
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </main>

          {/* Right profile & summary rail */}
          <aside className="w-full xl:w-80 shrink-0 space-y-3">
            <div className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
              <div className="h-10 bg-[#f3f4f6] border-b border-[#e5e7eb]" />
              <div className="px-4 pb-3.5">
                <div className="w-10 h-10 rounded-full bg-[#111827] text-white text-xs font-semibold flex items-center justify-center -mt-5 border-2 border-white">
                  {initials}
                </div>
                <div className="mt-2">
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {userName}
                  </h3>
                  {dbUser?.username && (
                    <p className="text-xs text-[#6b7280]">@{dbUser.username}</p>
                  )}
                  <p className="text-xs text-[#4b5563] mt-1">{positionName}</p>
                  <p className="text-[11px] text-[#6b7280]">{bidangName}</p>
                </div>

                <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[#e5e7eb]">
                  <div className="bg-[#f9fafb] rounded-lg px-2.5 py-2">
                    <div className="text-[11px] text-[#6b7280]">Total TOR</div>
                    <div className="text-sm font-semibold text-[#111827] tabular-nums">
                      {completionTotal}
                    </div>
                  </div>
                  <div className="bg-[#f9fafb] rounded-lg px-2.5 py-2">
                    <div className="text-[11px] text-[#6b7280]">Perlu Review</div>
                    <div className="text-sm font-semibold text-[#111827] tabular-nums">
                      {pendingApprovalTors.length}
                    </div>
                  </div>
                </div>

                <div className="mt-3 space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#6b7280]">Progres selesai</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {completionPct}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#f3f4f6] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#111827] rounded-full"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Menunggu Aksi (real DB items) */}
            <div className="bg-white border border-[#e5e7eb] rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2 px-1">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Menunggu Aksi
                </h3>
                {actionItems.length > 0 && (
                  <span className="text-[11px] text-[#6b7280] tabular-nums">
                    {actionItems.length}
                  </span>
                )}
              </div>

              {actionItems.length > 0 ? (
                <div className="space-y-0.5 max-h-[140px] overflow-y-auto">
                  {actionItems.map((item) => (
                    <Link
                      key={item.id}
                      href={`/tor/${item.id}`}
                      className="p-1.5 rounded-lg flex items-start gap-2 hover:bg-[#f3f4f6] transition-colors"
                    >
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                          item.kind === "approve"
                            ? "bg-[#eff6ff] text-[#2563eb]"
                            : "bg-[#fffbeb] text-[#d97706]"
                        }`}
                      >
                        {item.kind === "approve" ? (
                          <Clock className="w-3 h-3" aria-hidden="true" />
                        ) : (
                          <RotateCcw className="w-3 h-3" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-medium text-[#111827] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#6b7280] tabular-nums">
                          {item.kind === "approve" ? "Perlu approval" : "Perlu revisi"} ·{" "}
                          {formatDate(item.date)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="px-1 text-xs text-[#6b7280]">
                  Tidak ada dokumen yang menunggu tindakan.
                </p>
              )}
            </div>

            {/* Ringkasan singkat (real counts, no gradient, no sparkles) */}
            <div className="bg-white border border-[#e5e7eb] rounded-xl p-3.5 space-y-2.5">
              <div className="space-y-0.5">
                <h3 className="text-xs font-semibold text-[#111827]">
                  Ringkasan Hari Ini
                </h3>
                <p className="text-[11px] text-[#4b5563] leading-relaxed tabular-nums">
                  {pendingApprovalTors.length} menunggu persetujuan, {breakdownRevise} perlu
                  revisi, dan {breakdownDraft} masih draft.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Link
                  href="/tor?view=approve"
                  className="h-7 px-2.5 bg-white border border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6] text-[11px] font-medium rounded-lg inline-flex items-center"
                >
                  Lihat Persetujuan
                </Link>
                <Link
                  href="/tor?view=drafts"
                  className="h-7 px-2.5 bg-white border border-[#e5e7eb] text-[#4b5563] hover:bg-[#f3f4f6] text-[11px] font-medium rounded-lg inline-flex items-center"
                >
                  Lihat Draft
                </Link>
              </div>
            </div>

            <div className="bg-white border border-[#e5e7eb] rounded-xl p-3.5 space-y-1.5">
              <h3 className="text-xs font-semibold text-[#111827] px-1">
                Akses Cepat
              </h3>
              <div className="space-y-0.5">
                <Link
                  href="/tor/create"
                  className="h-8 px-2 rounded-lg flex items-center justify-between text-xs text-[#374151] hover:bg-[#f3f4f6] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="w-3.5 h-3.5 text-[#6b7280]" aria-hidden="true" />
                    Buat TOR Baru
                  </span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#9ca3af]" aria-hidden="true" />
                </Link>
                {isSuperAdmin && (
                  <>
                    <Link
                      href="/admin/ai-settings"
                      className="h-8 px-2 rounded-lg flex items-center justify-between text-xs text-[#374151] hover:bg-[#f3f4f6] transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <SlidersHorizontal
                          className="w-3.5 h-3.5 text-[#6b7280]"
                          aria-hidden="true"
                        />
                        Pengaturan AI
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#9ca3af]" aria-hidden="true" />
                    </Link>
                    <Link
                      href="/admin/logs"
                      className="h-8 px-2 rounded-lg flex items-center justify-between text-xs text-[#374151] hover:bg-[#f3f4f6] transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <ScrollText
                          className="w-3.5 h-3.5 text-[#6b7280]"
                          aria-hidden="true"
                        />
                        Log Login
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#9ca3af]" aria-hidden="true" />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
