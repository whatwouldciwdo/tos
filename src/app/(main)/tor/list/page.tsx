import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cleanPrisma } from "@/lib/prisma-clean";
import Sidebar from "../../components/Sidebar";
import TorListItem from "../TorListItem";
import { FileText, Files, FolderKanban, Plus, Search } from "lucide-react";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import { buildPbjTorWhere, classifyPbjTorBucket, isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";
import { getTorCreatorName } from "@/lib/tor-creator";

type StatusFilter = "all" | "revise" | "done" | "draft" | "pending" | "reviewed" | "revised";

type PageProps = {
  searchParams?: Promise<{
    status?: string;
    q?: string;
  }>;
};

export default async function TorFullListPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const sessionUser = await getCurrentUser();

  const rawStatus = (params?.status || "all").toLowerCase();
  const statusFilter: StatusFilter =
    rawStatus === "revise" ||
    rawStatus === "done" ||
    rawStatus === "draft" ||
    rawStatus === "pending" ||
    rawStatus === "reviewed" ||
    rawStatus === "revised"
      ? rawStatus
      : "all";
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

  const userRoles =
    dbUser?.position?.positionRoles?.map((pr) => pr.role?.name?.toUpperCase()) || [];
  const hasSuperAdminRole =
    userRoles.includes("SUPER_ADMIN") || userRoles.includes("ADMIN");
  const isSuperAdmin = Boolean(dbUser?.isSuperAdmin || hasSuperAdminRole);
  const canCreateTor = isSuperAdmin || userRoles.includes("CREATOR");
  const isPbjUser = isPbjPosition(dbUser?.position?.name);

  const userName = dbUser?.name || "User";
  const positionName = dbUser?.position?.name || "-";
  const bidangName = dbUser?.position?.bidang?.name || "-";

  const isPbjMode = isPbjUser && !isSuperAdmin;
  const mineWhere = isSuperAdmin
    ? {}
    : isPbjMode
    ? buildPbjTorWhere(sessionUser.id)
    : { creatorUserId: sessionUser.id };

  // Also count pending approvals for the sidebar badge
  let approveTorWhere: any = null;
  let filterCustomAndTemplateByPosition = false;
  if (isSuperAdmin) {
    approveTorWhere = { statusStage: { not: "DRAFT" }, isFinalApproved: false };
  } else if (isPbjMode) {
    approveTorWhere = { isFinalApproved: true, pbjReviewedAt: null };
  } else if (dbUser?.positionId) {
    approveTorWhere = {
      statusStage: { notIn: ["DRAFT", "REVISE"] },
      isFinalApproved: false,
    };
    filterCustomAndTemplateByPosition = true;
  }

  const [allTors, rawPendingApprovalTors] = await Promise.all([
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
        })
      : Promise.resolve([] as any[]),
  ]);

  const involvedBidangIds = [
    ...new Set([
      ...allTors.map((t) => t.bidangId),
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

  const pendingApproveCount = filterCustomAndTemplateByPosition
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
      }).length
    : rawPendingApprovalTors.length;

  const countsByStatus = isPbjMode
    ? {
        all: allTors.length,
        pending: allTors.filter((t: any) => classifyPbjTorBucket(t) === "pending").length,
        reviewed: allTors.filter((t: any) => classifyPbjTorBucket(t) === "reviewed").length,
        revised: allTors.filter((t: any) => classifyPbjTorBucket(t) === "revised").length,
        revise: allTors.filter((t: any) => classifyPbjTorBucket(t) === "revised").length,
        done: allTors.filter((t: any) => classifyPbjTorBucket(t) === "reviewed").length,
        draft: 0,
      }
    : {
        all: allTors.length,
        pending: 0,
        reviewed: 0,
        revised: 0,
        revise: allTors.filter(
          (t) => !t.isFinalApproved && t.statusStage === "REVISE"
        ).length,
        done: allTors.filter((t) => t.isFinalApproved).length,
        draft: allTors.filter((t) => t.statusStage === "DRAFT").length,
      };

  let filteredTors = allTors;
  if (isPbjMode) {
    if (statusFilter === "pending") {
      filteredTors = allTors.filter((t: any) => classifyPbjTorBucket(t) === "pending");
    } else if (statusFilter === "reviewed" || statusFilter === "done") {
      filteredTors = allTors.filter((t: any) => classifyPbjTorBucket(t) === "reviewed");
    } else if (statusFilter === "revised" || statusFilter === "revise") {
      filteredTors = allTors.filter((t: any) => classifyPbjTorBucket(t) === "revised");
    }
  } else if (statusFilter === "revise") {
    filteredTors = allTors.filter(
      (t) => !t.isFinalApproved && t.statusStage === "REVISE"
    );
  } else if (statusFilter === "done") {
    filteredTors = allTors.filter((t) => t.isFinalApproved);
  } else if (statusFilter === "draft") {
    filteredTors = allTors.filter((t) => t.statusStage === "DRAFT");
  }

  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filteredTors = filteredTors.filter((t: any) => {
      const title = (t.title || "").toLowerCase();
      const number = (t.number || "").toLowerCase();
      const bidang = (t.bidang?.name || "").toLowerCase();
      const creator = getTorCreatorName(t, "").toLowerCase();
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
  filteredTors.forEach((tor: any) => {
    torWorkflowStepsMap[tor.id] = resolveEffectiveWorkflowSteps(
      tor,
      templateWorkflowStepsMap[tor.bidangId] || []
    );
  });

  const torListSafe = cleanPrisma(filteredTors);

  const buildFilterHref = (nextStatus: StatusFilter) => {
    const p = new URLSearchParams();
    if (nextStatus !== "all") p.set("status", nextStatus);
    if (searchQuery) p.set("q", searchQuery);
    const qs = p.toString();
    return qs ? `/tor/list?${qs}` : "/tor/list";
  };

  const filterTabs: { id: StatusFilter; label: string; count: number }[] = isPbjMode
    ? [
        { id: "all", label: "Semua Masuk PBJ", count: countsByStatus.all },
        { id: "pending", label: "Menunggu Review", count: countsByStatus.pending },
        { id: "reviewed", label: "Tervalidasi PBJ", count: countsByStatus.reviewed },
        { id: "revised", label: "Direvisi PBJ", count: countsByStatus.revised },
      ]
    : [
        { id: "all", label: "Semua TOR", count: countsByStatus.all },
        { id: "revise", label: "Revisi", count: countsByStatus.revise },
        { id: "done", label: "TOR Selesai", count: countsByStatus.done },
        { id: "draft", label: "Draft", count: countsByStatus.draft },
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
        isPbjReviewer={isPbjUser}
        canCreate={canCreateTor && !isPbjMode}
        counts={{
          mine: allTors.length,
          approve: isPbjMode ? countsByStatus.pending : pendingApproveCount,
          drafts: countsByStatus.draft,
          revise: countsByStatus.revise,
          done: countsByStatus.done,
        }}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        {/* Top bar */}
        <header className="hidden lg:flex h-16 px-6 bg-white border-b border-[#ececef] items-center justify-between gap-4 sticky top-0 z-20">
          <PageBreadcrumb
            items={[
              { label: "TOR System", href: "/tor", icon: FolderKanban },
              ...(statusFilter === "all"
                ? [{ label: isPbjMode ? "Semua Masuk PBJ" : "Semua TOR", icon: Files }]
                : [
                    {
                      label: isPbjMode ? "Semua Masuk PBJ" : "Semua TOR",
                      href: "/tor/list",
                      icon: Files,
                    },
                    {
                      label:
                        statusFilter === "pending"
                          ? "Menunggu Review"
                          : statusFilter === "reviewed"
                          ? "Tervalidasi PBJ"
                          : statusFilter === "revised"
                          ? "Direvisi PBJ"
                          : statusFilter === "revise"
                          ? "Revisi"
                          : statusFilter === "done"
                          ? "TOR Selesai"
                          : "Draft",
                    },
                  ]),
            ]}
          />

          <form action="/tor/list" method="get" className="w-full max-w-md">
            {statusFilter !== "all" && (
              <input type="hidden" name="status" value={statusFilter} />
            )}
            <label htmlFor="tor-list-search" className="sr-only">
              Cari TOR
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="tor-list-search"
                name="q"
                type="search"
                defaultValue={searchQuery}
                placeholder="Cari judul, ID dokumen, bidang, atau jenis..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:bg-white focus:border-[#111827] focus:outline-none"
              />
            </div>
          </form>

          {isPbjMode ? (
            <span className="px-3 py-1 rounded-full bg-[#f0f9ff] border border-[#bae6fd] text-[#0369a1] text-xs font-medium shrink-0">
              Mode Reviewer PBJ
            </span>
          ) : canCreateTor ? (
            <Link
              href="/tor/create"
              className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Buat TOR</span>
            </Link>
          ) : (
            <button
              type="button"
              disabled
              title="Hanya akun dengan role Creator yang dapat membuat TOR"
              className="h-9 px-3.5 bg-[#f4f4f5] text-[#a1a1aa] border border-[#e4e4e7] text-sm font-medium rounded-lg inline-flex items-center gap-1.5 shrink-0 cursor-not-allowed"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Buat TOR</span>
            </button>
          )}
        </header>

        {/* Focused full-width TOR list */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#111827]">
                Daftar Dokumen TOR
              </h2>
              <p className="text-xs text-[#6b7280] mt-0.5 tabular-nums">
                Menampilkan {torListSafe.length} dari {allTors.length} dokumen TOR
                {searchQuery ? ` untuk pencarian "${searchQuery}"` : ""}
              </p>
            </div>

            <div className="flex items-center gap-2">
              {searchQuery && (
                <Link
                  href={
                    statusFilter === "all"
                      ? "/tor/list"
                      : `/tor/list?status=${statusFilter}`
                  }
                  className="h-8 px-3 bg-white border border-[#e5e7eb] text-xs font-medium text-[#2563eb] rounded-lg hover:bg-[#f9fafb] inline-flex items-center"
                >
                  Reset pencarian
                </Link>
              )}
              {!isPbjMode &&
                (canCreateTor ? (
                  <Link
                    href="/tor/create"
                    className="lg:hidden h-8 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buat TOR</span>
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Hanya akun dengan role Creator yang dapat membuat TOR"
                    className="lg:hidden h-8 px-3 bg-[#f4f4f5] text-[#a1a1aa] border border-[#e4e4e7] text-xs font-medium rounded-lg inline-flex items-center gap-1.5 cursor-not-allowed"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Buat TOR</span>
                  </button>
                ))}
            </div>
          </div>

          {/* Filter tabs: SEMUA TOR | REVISI | TOR SELESAI | DRAFT */}
          <div className="border-b border-[#e5e7eb] flex items-center gap-6 overflow-x-auto">
            {filterTabs.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <Link
                  key={tab.id}
                  href={buildFilterHref(tab.id)}
                  className={`pb-2.5 text-sm whitespace-nowrap border-b-2 -mb-px flex items-center gap-2 transition-colors ${
                    active
                      ? "border-[#111827] text-[#111827] font-semibold"
                      : "border-transparent text-[#6b7280] hover:text-[#111827]"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded text-xs tabular-nums ${
                      active
                        ? "bg-[#111827] text-white"
                        : "bg-[#f3f4f6] text-[#6b7280]"
                    }`}
                  >
                    {tab.count}
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Mobile search bar */}
          <form action="/tor/list" method="get" className="lg:hidden">
            {statusFilter !== "all" && (
              <input type="hidden" name="status" value={statusFilter} />
            )}
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                name="q"
                type="search"
                defaultValue={searchQuery}
                placeholder="Cari judul, ID dokumen, bidang, atau jenis..."
                className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
              />
            </div>
          </form>

          {/* Full-height TOR list without inner height clamp */}
          <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
            {torListSafe.length > 0 ? (
              torListSafe.map((tor: any) => (
                <TorListItem
                  key={tor.id}
                  tor={tor}
                  isCreator={tor.creatorUserId === sessionUser.id}
                  canClone={tor.creatorUserId === sessionUser.id || isSuperAdmin}
                  isPbjReviewer={isPbjUser || isSuperAdmin}
                  view={statusFilter === "draft" ? "drafts" : "mine"}
                  workflowSteps={torWorkflowStepsMap[tor.id] || []}
                />
              ))
            ) : (
              <div className="px-6 py-14 text-center space-y-3">
                <FileText
                  className="w-8 h-8 text-[#9ca3af] mx-auto"
                  aria-hidden="true"
                />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-[#111827]">
                    {searchQuery
                      ? "Tidak ada TOR yang cocok"
                      : statusFilter === "revise"
                      ? "Tidak ada TOR yang perlu revisi"
                      : statusFilter === "done"
                      ? "Belum ada TOR yang selesai disetujui"
                      : statusFilter === "draft"
                      ? "Belum ada draft TOR"
                      : "Belum ada dokumen TOR"}
                  </h3>
                  <p className="text-xs text-[#6b7280] max-w-sm mx-auto">
                    {searchQuery
                      ? "Coba kata kunci lain atau hapus filter pencarian."
                      : "Dokumen TOR yang sesuai kategori ini akan tampil di sini."}
                  </p>
                </div>
                {!searchQuery &&
                  canCreateTor &&
                  !isPbjMode &&
                  statusFilter !== "revise" &&
                  statusFilter !== "done" && (
                  <div className="pt-1">
                    <Link
                      href="/tor/create"
                      className="h-9 px-4 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Buat TOR Baru</span>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
