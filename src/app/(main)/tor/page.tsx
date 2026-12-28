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
  ArrowUpRight,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Send,
  Download,
  Clock,
  ClipboardCheck,
  Maximize2,
  FolderKanban,
  LayoutDashboard,
  Files,
  FileCheck2,
  FileEdit,
  BadgeCheck,
  FilePlus2,
} from "lucide-react";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import { formatDate, formatDateTime, formatDuration, formatRelativeTime } from "@/lib/format";
import { isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";

type PageProps = {
  searchParams?: Promise<{
    view?: string;
    q?: string;
  }>;
};

const ACTIVITY_LABELS: Record<
  string,
  {
    label: string;
    icon: typeof Send;
    pillClass: string;
    dotClass: string;
  }
> = {
  SUBMIT: {
    label: "Diajukan",
    icon: Send,
    pillClass: "bg-[#eff6ff] text-[#2563eb]",
    dotClass: "bg-[#2563eb]",
  },
  APPROVE: {
    label: "Disetujui",
    icon: CheckCircle2,
    pillClass: "bg-[#f0fdf4] text-[#15803d]",
    dotClass: "bg-[#16a34a]",
  },
  REVISE: {
    label: "Perlu Revisi",
    icon: RotateCcw,
    pillClass: "bg-[#fef2f2] text-[#dc2626]",
    dotClass: "bg-[#dc2626]",
  },
  REJECT: {
    label: "Ditolak",
    icon: XCircle,
    pillClass: "bg-[#fef2f2] text-[#dc2626]",
    dotClass: "bg-[#dc2626]",
  },
  EXPORT: {
    label: "Ekspor",
    icon: Download,
    pillClass: "bg-[#f4f4f5] text-[#3f3f46]",
    dotClass: "bg-[#71717a]",
  },
  REVIEW: {
    label: "Review PBJ",
    icon: ClipboardCheck,
    pillClass: "bg-[#f0f9ff] text-[#0369a1]",
    dotClass: "bg-[#0284c7]",
  },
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
    approveTorWhere = { statusStage: { not: "DRAFT" }, pbjReviewedAt: null };
  } else if (dbUser?.positionId) {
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
        tor: { select: { id: true, title: true, number: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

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

  // Real status breakdown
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
      barClass: "bg-[#2563eb]",
      dotClass: "bg-[#2563eb]",
    },
    {
      label: "Review",
      count: breakdownReview,
      pct: pct(breakdownReview),
      barClass: "bg-[#f97316]",
      dotClass: "bg-[#f97316]",
    },
    {
      label: "Revisi",
      count: breakdownRevise,
      pct: pct(breakdownRevise),
      barClass: "bg-[#ef4444]",
      dotClass: "bg-[#ef4444]",
    },
    {
      label: "Draft",
      count: breakdownDraft,
      pct: pct(breakdownDraft),
      barClass: "bg-[#d4d4d8]",
      dotClass: "bg-[#d4d4d8]",
    },
  ];

  // Real per-bidang distribution for hatched vertical bar chart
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
    .slice(0, 4);
  const maxBidangTotal = Math.max(1, ...bidangBars.map((b) => b.total));

  // Real actionable items for right rail ("Menunggu Aksi")
  const actionItemsMap = new Map<
    number,
    { id: number; title: string; kind: "approve" | "revise"; date: Date | string }
  >();
  pendingApprovalTors.forEach((t: any) => {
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

  const shortBidangName = bidangName.replace(/^Bidang\s+/i, "");

  const buildViewHref = (nextView: "mine" | "approve" | "drafts") => {
    const p = new URLSearchParams();
    if (nextView !== "mine") p.set("view", nextView);
    if (searchQuery) p.set("q", searchQuery);
    const qs = p.toString();
    return qs ? `/tor?${qs}` : "/tor";
  };

  const showSummaryDashboard = view === "mine" && !searchQuery;

  const barPalettes = [
    { bar: "bg-[#22c55e] text-white", chip: "bg-[#dcfce7] text-[#15803d]" },
    { bar: "bg-[#f59e0b] text-white", chip: "bg-[#fef3c7] text-[#b45309]" },
    { bar: "bg-[#2563eb] text-white", chip: "bg-[#dbeafe] text-[#1d4ed8]" },
    { bar: "bg-[#e4e4e7] text-[#18181b]", chip: "bg-[#f4f4f5] text-[#52525b]" },
  ];

  return (
    <div className="min-h-screen flex bg-white text-[#111827]">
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
          revise: stats.revise,
          done: stats.completed,
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        {/* Top bar aligned with sidebar header (h-16) */}
        <header className="hidden lg:flex h-16 px-6 bg-white border-b border-[#ececef] items-center justify-between gap-4 sticky top-0 z-20">
          <PageBreadcrumb
            items={[
              { label: "TOR System", href: "/tor", icon: FolderKanban },
              {
                label:
                  view === "approve"
                    ? "Perlu Persetujuan"
                    : view === "drafts"
                    ? "Draft Saya"
                    : "Dashboard",
                icon: LayoutDashboard,
              },
            ]}
          />

          <form action="/tor/list" method="get" className="w-full max-w-sm">
            <label htmlFor="topbar-search" className="sr-only">
              Cari TOR
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#a1a1aa] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="topbar-search"
                name="q"
                type="search"
                defaultValue={searchQuery}
                placeholder="Cari judul, ID dokumen, atau bidang..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#f9fafb] border border-[#ececef] rounded-xl text-[#111827] placeholder:text-[#a1a1aa] focus:bg-white focus:border-[#111827] focus:outline-none"
              />
            </div>
          </form>

          <Link
            href="/tor/create"
            className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-xl hover:bg-[#1f2937] inline-flex items-center gap-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Buat TOR</span>
          </Link>
        </header>

        {/* Main workspace + unified right profile panel */}
        <div className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col xl:flex-row gap-5 items-start">
          {/* Primary column */}
          <main className="flex-1 min-w-0 w-full space-y-4">
            {/* Sub-header + Tessera-style underline tabs with icons */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-[#111827]">
                  {view === "approve"
                    ? "Perlu Persetujuan"
                    : view === "drafts"
                    ? "Draft Saya"
                    : "Ringkasan TOR"}
                </h2>
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#71717a] tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {formatDateTime(new Date())} WIB
                  </span>
                  <Link
                    href="/tor/create"
                    className="lg:hidden h-8 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buat TOR</span>
                  </Link>
                </div>
              </div>

              <div className="border-b border-[#ececef] flex items-center gap-5 overflow-x-auto">
                {[
                  {
                    id: "mine" as const,
                    label: "Ringkasan",
                    href: buildViewHref("mine"),
                    icon: LayoutDashboard,
                    active: view === "mine",
                  },
                  {
                    id: "approve" as const,
                    label: "Perlu Persetujuan",
                    href: buildViewHref("approve"),
                    icon: FileCheck2,
                    active: view === "approve",
                    count: pendingApprovalTors.length,
                  },
                  {
                    id: "drafts" as const,
                    label: "Draft Saya",
                    href: buildViewHref("drafts"),
                    icon: FileEdit,
                    active: view === "drafts",
                    count: stats.drafts,
                  },
                  {
                    id: "list" as const,
                    label: "Semua TOR",
                    href: "/tor/list",
                    icon: Files,
                    active: false,
                    count: allMineTors.length,
                  },
                ].map((tab) => {
                  const Icon = tab.icon;
                  return (
                    <Link
                      key={tab.id}
                      href={tab.href}
                      className={`pb-2.5 text-[13px] whitespace-nowrap border-b-2 -mb-px flex items-center gap-1.5 transition-colors ${
                        tab.active
                          ? "border-[#111827] text-[#111827] font-semibold"
                          : "border-transparent text-[#71717a] hover:text-[#111827]"
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{tab.label}</span>
                      {typeof tab.count === "number" && tab.count > 0 && (
                        <span className="text-[11px] tabular-nums text-[#71717a]">
                          {tab.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            {showSummaryDashboard ? (
              <>
                {/* Overview KPI strip */}
                <section aria-label="Ringkasan Statistik" className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#18181b]">
                      Overview
                    </h3>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#ececef] text-[11px] font-medium text-[#52525b]">
                      {isSuperAdmin ? "Seluruh Bidang" : shortBidangName}
                    </span>
                  </div>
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

                {/* Unified Workload / Status Strip (1 rounded container with vertical dividers) */}
                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#18181b]">
                      Status Dokumen
                    </h3>
                    <span className="text-[11px] text-[#71717a] tabular-nums">
                      {breakdownTotal - breakdownApproved} dokumen aktif
                    </span>
                  </div>
                  <div className="bg-white border border-[#ececef] rounded-2xl grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#ececef] overflow-hidden">
                    {[
                      {
                        label: "Draft",
                        value: breakdownDraft,
                        href: "/tor/list?status=draft",
                        ringClass: "border-dashed border-[#a1a1aa] text-[#3f3f46]",
                      },
                      {
                        label: "Sedang Review",
                        value: breakdownReview,
                        href: "/tor/list",
                        ringClass: "border-dashed border-[#2563eb] text-[#1d4ed8]",
                      },
                      {
                        label: "Perlu Revisi",
                        value: breakdownRevise,
                        href: "/tor/list?status=revise",
                        ringClass: "border-dashed border-[#f97316] text-[#c2410c]",
                      },
                      {
                        label: "Disetujui",
                        value: breakdownApproved,
                        href: "/tor/list?status=done",
                        ringClass: "border-dashed border-[#16a34a] text-[#15803d]",
                      },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        className="px-4 py-3 flex items-center gap-3 hover:bg-[#fafafa] transition-colors min-w-0"
                      >
                        <span
                          className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-xs font-semibold tabular-nums shrink-0 ${item.ringClass}`}
                        >
                          {item.value}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#111827] truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-[#71717a] tabular-nums">
                            {pct(item.value)}% dari total
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>

                {/* Two side-by-side Tessera-style Analytics Cards */}
                <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {/* Left: Komposisi Status TOR (matching Cycle capacity with drop lines & hatched track) */}
                  <div className="bg-white border border-[#ececef] rounded-2xl p-4 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">
                          Komposisi Status TOR
                        </h3>
                        <p className="text-xs text-[#71717a]">
                          {isSuperAdmin ? "Distribusi seluruh bidang" : "Distribusi dokumen Anda"}
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#fafafa] border border-[#ececef] text-[11px] font-medium text-[#52525b] tabular-nums">
                        {breakdownTotal} dokumen
                      </span>
                    </div>

                    <div className="flex items-baseline gap-2">
                      <span className="text-[28px] leading-none font-semibold text-[#111827] tabular-nums">
                        {breakdownTotal}
                      </span>
                      <span className="text-xs text-[#71717a]">Total dokumen TOR</span>
                    </div>

                    <div className="space-y-2.5">
                      {/* Percentage labels with subtle vertical drop lines */}
                      <div className="grid grid-cols-4 gap-2">
                        {statusSegments.map((seg) => (
                          <div key={seg.label} className="space-y-1">
                            <div className="text-xs tabular-nums">
                              <span className="font-semibold text-[#111827]">
                                {seg.pct}%
                              </span>{" "}
                              <span className="text-[#a1a1aa] text-[11px]">
                                {seg.count}
                              </span>
                            </div>
                            <div className="h-9 border-l border-[#ececef] ml-0.5" />
                          </div>
                        ))}
                      </div>

                      {/* Segmented rounded bar over hatched track */}
                      <div
                        className="h-2.5 w-full rounded-full overflow-hidden flex gap-0.5 p-[1px]"
                        style={{
                          backgroundImage:
                            "repeating-linear-gradient(-45deg, #f4f4f5 0 4px, #e4e4e7 4px 6px)",
                        }}
                      >
                        {breakdownTotal > 0
                          ? statusSegments.map((seg) =>
                              seg.count > 0 ? (
                                <div
                                  key={seg.label}
                                  className={`h-full rounded-full ${seg.barClass}`}
                                  style={{
                                    width: `${(seg.count / breakdownTotal) * 100}%`,
                                  }}
                                  title={`${seg.label}: ${seg.count} (${seg.pct}%)`}
                                />
                              ) : null
                            )
                          : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#52525b]">
                        {statusSegments.map((seg) => (
                          <span
                            key={seg.label}
                            className="inline-flex items-center gap-1.5"
                          >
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

                  {/* Right: Distribusi TOR per Bidang (matching Team performance hatched columns) */}
                  <div className="bg-white border border-[#ececef] rounded-2xl p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold text-[#111827]">
                          Distribusi TOR per Bidang
                        </h3>
                        <p className="text-xs text-[#71717a]">
                          Proporsi dokumen berdasarkan bidang
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-[#fafafa] border border-[#ececef] text-[11px] font-medium text-[#52525b] tabular-nums">
                        {bidangBars.length} bidang
                      </span>
                    </div>

                    {bidangBars.length > 0 ? (
                      <div className="space-y-2.5">
                        <div className="grid grid-flow-col auto-cols-fr gap-3 h-[142px] pt-2">
                          {bidangBars.map((bar, idx) => {
                            const heightPct = Math.max(
                              22,
                              Math.round((bar.total / maxBidangTotal) * 100)
                            );
                            const sharePct =
                              breakdownTotal > 0
                                ? Math.round((bar.total / breakdownTotal) * 100)
                                : 0;
                            const palette = barPalettes[idx % barPalettes.length];
                            return (
                              <div
                                key={bar.name}
                                className="h-full rounded-xl p-1 flex flex-col justify-end relative overflow-hidden"
                                style={{
                                  backgroundImage:
                                    "repeating-linear-gradient(-45deg, #f8f9fa 0 5px, #eceef2 5px 7px)",
                                }}
                                title={`${bar.name}: ${bar.total} TOR (${bar.done} disetujui)`}
                              >
                                <div
                                  className={`w-full rounded-lg px-2 py-1.5 flex items-end justify-between transition-all ${palette.bar}`}
                                  style={{ height: `${heightPct}%` }}
                                >
                                  <span className="text-[11px] font-semibold tabular-nums leading-none">
                                    {sharePct}%
                                  </span>
                                  <span className="text-[10px] opacity-85 tabular-nums leading-none">
                                    {bar.total}
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        <div className="grid grid-flow-col auto-cols-fr gap-3">
                          {bidangBars.map((bar, idx) => {
                            const palette = barPalettes[idx % barPalettes.length];
                            const initial = bar.name.charAt(0).toUpperCase();
                            return (
                              <div
                                key={bar.name}
                                className="flex items-center justify-center gap-1.5 min-w-0"
                                title={bar.name}
                              >
                                <span
                                  className={`w-5 h-5 rounded-full text-[10px] font-semibold flex items-center justify-center shrink-0 ${palette.chip}`}
                                >
                                  {initial}
                                </span>
                                <span className="text-[11px] font-medium text-[#3f3f46] truncate">
                                  {bar.name}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="h-[142px] flex items-center justify-center text-xs text-[#71717a] bg-[#fafafa] rounded-xl">
                        Belum ada data TOR untuk ditampilkan.
                      </div>
                    )}
                  </div>
                </section>

                {/* Recent Activity (matching Tessera Recent activity with tinted dot pills) */}
                <section className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#18181b]">
                      Aktivitas Terbaru
                    </h3>
                    <Link
                      href="/tor/list"
                      className="text-xs font-medium text-[#52525b] hover:text-[#111827] inline-flex items-center gap-1"
                    >
                      <span>Lihat semua TOR</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="bg-white border border-[#ececef] rounded-2xl overflow-hidden">
                    {recentActivityRaw.length > 0 ? (
                      <div className="divide-y divide-[#f4f4f5]">
                        {recentActivityRaw.map((entry) => {
                          const meta =
                            ACTIVITY_LABELS[entry.action] || ACTIVITY_LABELS.SUBMIT;
                          const actorInitials = (entry.actedByNameSnapshot || "U")
                            .split(" ")
                            .filter(Boolean)
                            .map((w) => w[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase();

                          return (
                            <Link
                              key={entry.id}
                              href={`/tor/${entry.torId}`}
                              className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-[#fafafa] transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <span className="w-7 h-7 rounded-full bg-[#f4f4f5] text-[#3f3f46] text-[11px] font-semibold flex items-center justify-center shrink-0">
                                  {actorInitials}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs text-[#111827] truncate">
                                    <span className="font-semibold">
                                      {entry.actedByNameSnapshot}
                                    </span>{" "}
                                    <span className="text-[#71717a]">
                                      {meta.label.toLowerCase()}
                                    </span>{" "}
                                    <span className="font-medium">
                                      {entry.tor?.title || `TOR #${entry.torId}`}
                                    </span>
                                  </p>
                                  <p className="text-[11px] text-[#71717a] tabular-nums truncate">
                                    {formatRelativeTime(entry.createdAt)} ·{" "}
                                    {entry.actedByPositionSnapshot}
                                  </p>
                                </div>
                              </div>

                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 shrink-0 ${meta.pillClass}`}
                              >
                                <span
                                  className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}
                                  aria-hidden="true"
                                />
                                <span>{meta.label}</span>
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="px-4 py-6 text-center text-xs text-[#71717a]">
                        Belum ada aktivitas approval yang tercatat.
                      </div>
                    )}
                  </div>
                </section>
              </>
            ) : (
              /* Focused TOR list when viewing Perlu Persetujuan, Draft Saya, or search results */
              <section className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[#111827]">
                    Daftar TOR
                    <span className="font-normal text-[#71717a] ml-1.5 tabular-nums">
                      ({torListSafe.length})
                    </span>
                  </h3>
                  <Link
                    href={view === "drafts" ? "/tor/list?status=draft" : "/tor/list"}
                    className="h-7 px-2.5 bg-white border border-[#ececef] text-[#3f3f46] hover:bg-[#f4f4f5] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                  >
                    <Maximize2 className="w-3 h-3" aria-hidden="true" />
                    <span>Buka Halaman Penuh</span>
                  </Link>
                </div>

                <div className="bg-white border border-[#ececef] rounded-2xl overflow-hidden">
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
                    <div className="px-6 py-10 text-center space-y-2.5">
                      <FileText
                        className="w-7 h-7 text-[#a1a1aa] mx-auto"
                        aria-hidden="true"
                      />
                      <div className="space-y-0.5">
                        <h4 className="text-sm font-semibold text-[#111827]">
                          {view === "approve"
                            ? "Tidak ada TOR menunggu persetujuan"
                            : "Belum ada draft TOR"}
                        </h4>
                        <p className="text-xs text-[#71717a] max-w-sm mx-auto">
                          {view === "approve"
                            ? "Semua dokumen yang perlu persetujuan Anda sudah selesai diproses."
                            : "Mulai dengan membuat dokumen TOR baru."}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
          </main>

          {/* Unified Right Profile & Summary Panel (matching Image 3) */}
          <aside className="w-full xl:w-[320px] shrink-0">
            <div className="bg-white border border-[#ececef] rounded-2xl overflow-hidden shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
              {/* Soft pastel top cover */}
              <div
                className="h-24 relative"
                style={{
                  background:
                    "linear-gradient(125deg, #fde2e4 0%, #e0e7ff 45%, #fbcfe8 80%, #fef3c7 100%)",
                }}
              >
                <Link
                  href="/tor/create"
                  title="Buat TOR Baru"
                  aria-label="Buat TOR Baru"
                  className="absolute top-3 right-3 w-7 h-7 rounded-lg bg-white/85 backdrop-blur-sm border border-white flex items-center justify-center text-[#52525b] hover:text-[#111827] shadow-sm"
                >
                  <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="px-5 pb-5">
                {/* Overlapping avatar */}
                <div className="w-16 h-16 rounded-full bg-[#18181b] text-white text-lg font-semibold flex items-center justify-center -mt-8 border-4 border-white shadow-sm relative z-10">
                  {initials}
                </div>

                {/* Identity */}
                <div className="mt-2.5">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[16px] font-semibold text-[#111827] truncate">
                      {userName}
                    </h3>
                    <BadgeCheck
                      className="w-4 h-4 text-[#2563eb] shrink-0"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {dbUser?.username && (
                      <span className="text-xs text-[#71717a]">
                        @{dbUser.username}
                      </span>
                    )}
                    <span className="px-1.5 py-0.5 rounded-md bg-[#f0fdf4] text-[#15803d] text-[10px] font-medium">
                      Aktif
                    </span>
                  </div>
                  <p className="text-[11px] text-[#71717a] mt-1 truncate" title={positionName}>
                    {positionName}
                  </p>
                </div>

                {/* 3 compact quick buttons (matching Message | Assign | Share) */}
                <div className="grid grid-cols-3 gap-2 mt-4">
                  <Link
                    href="/tor/create"
                    className="h-8 px-2 rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#fafafa] text-[11px] font-medium text-[#18181b] inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Buat</span>
                  </Link>
                  <Link
                    href="/tor/list"
                    className="h-8 px-2 rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#fafafa] text-[11px] font-medium text-[#18181b] inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <Files className="w-3 h-3" aria-hidden="true" />
                    <span>Semua</span>
                  </Link>
                  <Link
                    href="/tor?view=approve"
                    className="h-8 px-2 rounded-lg border border-[#e4e4e7] bg-white hover:bg-[#fafafa] text-[11px] font-medium text-[#18181b] inline-flex items-center justify-center gap-1 transition-colors"
                  >
                    <FileCheck2 className="w-3 h-3" aria-hidden="true" />
                    <span>Approval</span>
                  </Link>
                </div>

                {/* 2 info tiles (matching Joined | Timezone) */}
                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <div className="bg-[#f8f9fb] rounded-xl p-3 min-w-0">
                    <div className="text-[11px] text-[#71717a]">Bidang</div>
                    <div
                      className="text-xs font-semibold text-[#111827] mt-0.5 truncate"
                      title={bidangName}
                    >
                      {shortBidangName}
                    </div>
                  </div>
                  <div className="bg-[#f8f9fb] rounded-xl p-3 min-w-0">
                    <div className="text-[11px] text-[#71717a]">Total TOR</div>
                    <div className="text-xs font-semibold text-[#111827] mt-0.5 tabular-nums">
                      {completionTotal} dokumen
                    </div>
                  </div>
                </div>

                {/* Ticked progress card (matching Image 3) */}
                <div className="mt-3 bg-[#f8f9fb] rounded-xl p-3 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[#71717a]">Progres selesai</span>
                    <span className="font-semibold text-[#111827] tabular-nums">
                      {completionPct}%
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
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(completionPct, completionPct > 0 ? 6 : 0)}%`,
                        background:
                          "linear-gradient(90deg, #f43f5e 0%, #a855f7 50%, #3b82f6 100%)",
                      }}
                    />
                  </div>
                </div>

                {/* Menunggu Aksi (matching Upcoming) */}
                <div className="mt-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-[#111827]">
                      Menunggu Aksi
                    </h4>
                    {actionItems.length > 0 && (
                      <span className="text-[11px] text-[#71717a] tabular-nums">
                        {actionItems.length}
                      </span>
                    )}
                  </div>

                  {actionItems.length > 0 ? (
                    <div className="space-y-1.5">
                      {actionItems.map((item) => (
                        <Link
                          key={item.id}
                          href={`/tor/${item.id}`}
                          className="p-2 -mx-2 rounded-xl flex items-center gap-2.5 hover:bg-[#f8f9fb] transition-colors"
                        >
                          <span
                            className={`w-8 h-8 rounded-lg border border-[#ececef] flex items-center justify-center shrink-0 ${
                              item.kind === "approve"
                                ? "bg-[#eff6ff] text-[#2563eb]"
                                : "bg-[#fffbeb] text-[#d97706]"
                            }`}
                          >
                            {item.kind === "approve" ? (
                              <Clock className="w-4 h-4" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="w-4 h-4" aria-hidden="true" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[#111827] truncate">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-[#71717a] tabular-nums truncate">
                              {item.kind === "approve"
                                ? "Perlu approval"
                                : "Perlu revisi"}{" "}
                              · {formatDate(item.date)}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717a]">
                      Tidak ada dokumen yang menunggu tindakan.
                    </p>
                  )}
                </div>

                {/* Bottom summary card (matching Your week, summarized — real counts only) */}
                <div
                  className="mt-5 rounded-xl p-4 border border-[#ececef] space-y-3"
                  style={{
                    background:
                      "linear-gradient(135deg, #f8fafc 0%, #f5f3ff 60%, #e0e7ff 100%)",
                  }}
                >
                  <div className="w-8 h-8 rounded-lg bg-white border border-[#ececef] shadow-xs flex items-center justify-center text-[#111827]">
                    <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <h4 className="text-sm font-semibold text-[#111827]">
                      Ringkasan Hari Ini
                    </h4>
                    <p className="text-xs text-[#52525b] leading-relaxed tabular-nums">
                      {pendingApprovalTors.length} menunggu persetujuan,{" "}
                      {breakdownRevise} perlu revisi, dan {breakdownDraft} masih
                      draft.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      href="/tor/list"
                      className="h-8 px-3 bg-[#111827] hover:bg-[#1f2937] text-white text-xs font-medium rounded-lg inline-flex items-center justify-center"
                    >
                      Lihat Semua TOR
                    </Link>
                    <Link
                      href="/tor/list?status=draft"
                      className="h-8 px-3 bg-white border border-[#e4e4e7] text-[#3f3f46] hover:bg-[#fafafa] text-xs font-medium rounded-lg inline-flex items-center justify-center"
                    >
                      Draft
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
