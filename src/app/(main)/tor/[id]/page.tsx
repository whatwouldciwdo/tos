import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cleanPrisma } from "@/lib/prisma-clean";
import { Home, Edit, User, Calendar, Wallet, Activity, Building2, Hash, FolderKanban, Files, FileText } from "lucide-react";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import ApprovalProgressBar from "../components/ApprovalProgressBar";
import TorStatusBadge from "../components/TorStatusBadge";
import ApprovalHistoryTimeline from "../components/ApprovalHistoryTimeline";
import TorFormLayout from "../create/TorFormLayout";
import TorDetailClient from "./TorDetailClient";
import Sidebar from "../../components/Sidebar";
import { formatCurrency, formatDate } from "@/lib/format";
import { isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";
import { getTorCreatorName, getTorCreatorPosition } from "@/lib/tor-creator";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function TorDetailPage({ params }: PageProps) {
  const { id } = await params;

  const sessionUser = await getCurrentUser();

  const [torRaw, dbUser] = await Promise.all([
    prisma.tor.findUnique({
      where: { id: parseInt(id) },
      include: {
        bidang: {
          include: {
            workflows: {
              include: {
                steps: {
                  orderBy: { stepNumber: "asc" },
                  include: {
                    position: true,
                  },
                },
              },
            },
          },
        },
        creator: {
          include: {
            position: true,
          },
        },
        budgetItems: {
          orderBy: { orderIndex: "asc" },
        },
        history: {
          include: {
            actedBy: {
              include: {
                position: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    }),
    prisma.user.findUnique({
      where: { id: sessionUser.id },
      select: {
        id: true,
        name: true,
        username: true,
        email: true,
        positionId: true,
        isSuperAdmin: true,
        position: {
          include: {
            bidang: true,
            positionRoles: {
              include: {
                role: true,
              },
            },
          },
        },
      },
    }),
  ]);

  if (!torRaw) {
    return (
      <div className="min-h-screen bg-white text-[#111827] flex items-center justify-center p-6">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-8 text-center max-w-md w-full space-y-4">
          <h2 className="text-lg font-semibold">TOR tidak ditemukan</h2>
          <p className="text-sm text-[#6b7280]">
            Dokumen TOR yang Anda cari tidak tersedia atau telah dihapus.
          </p>
          <Link
            href="/tor"
            className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  // Convert Prisma objects to plain JSON-safe values for client components.
  const tor = cleanPrisma(torRaw);

  const workflow = tor.bidang?.workflows?.[0];
  const workflowSteps = resolveEffectiveWorkflowSteps(tor, workflow?.steps || []);

  const currentStep = workflowSteps.find(
    (step) => step.stepNumber === tor.currentStepNumber
  );

  const isCreator = tor.creatorUserId === sessionUser.id;
  const hasSuperAdminRole = !!dbUser?.position?.positionRoles?.some(
    (pr: any) => pr.role?.name === "SUPER_ADMIN"
  );
  const isSuperAdmin = Boolean(dbUser?.isSuperAdmin || hasSuperAdminRole);
  const canEdit = (isCreator || isSuperAdmin) && (tor.statusStage === "DRAFT" || tor.statusStage === "REVISE");
  const canSubmit = isCreator && tor.statusStage === "DRAFT";

  const canApprove =
    tor.statusStage !== "DRAFT" &&
    tor.statusStage !== "REVISE" &&
    !tor.isFinalApproved &&
    !!dbUser &&
    (isSuperAdmin ||
      (!isCreator &&
        currentStep &&
        (dbUser.positionId === currentStep.positionId ||
          (dbUser.position?.name &&
            currentStep.positionName &&
            dbUser.position.name === currentStep.positionName))));

  const canReviewPbj =
    tor.statusStage !== "DRAFT" &&
    !!dbUser &&
    (isPbjPosition(dbUser.position?.name) || isSuperAdmin);

  const canReviseAsPbj =
    canReviewPbj &&
    tor.statusStage !== "DRAFT" &&
    tor.statusStage !== "REVISE";

  const approvalDates: Record<number, string> = {};
  (tor.history || []).forEach((h: any) => {
    if (h.action === "APPROVE" && h.stepNumber > 0) {
      approvalDates[h.stepNumber] = h.createdAt;
    }
  });

  const canExport =
    isSuperAdmin ||
    !!dbUser?.position?.positionRoles?.some(
      (pr: any) => pr.role?.name === 'EXPORT'
    );

  const formatDateForInput = (date: Date | string | null | undefined): string => {
    if (!date) return "";
    try {
      const d = typeof date === "string" ? new Date(date) : date;
      if (isNaN(d.getTime())) return "";
      return d.toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const torFormData = {
    ...tor,
    number: tor.number || undefined,
    creationDate: formatDateForInput(tor.creationDate),
    projectStartDate: formatDateForInput(tor.projectStartDate),
    projectEndDate: formatDateForInput(tor.projectEndDate),
    workStages: tor.workStagesData,
    directorProposals: tor.directorProposals || [],
    fieldDirectorProposals: tor.fieldDirectorProposals || [],
    fieldComments: tor.fieldComments || [],
    statusStage: tor.statusStage,
  };

  const showApprovalProgress =
    tor.statusStage !== "DRAFT" && workflowSteps.length > 0;
  const showApprovalHistory = Boolean(tor.history && tor.history.length > 0);

  return (
    <div className="min-h-screen flex bg-white text-[#111827]">
      <Sidebar
        userName={dbUser?.name || sessionUser.name}
        userEmail={dbUser?.email || ""}
        userUsername={dbUser?.username || ""}
        userPosition={dbUser?.position?.name || "-"}
        userBidang={dbUser?.position?.bidang?.name || "-"}
        isSuperAdmin={isSuperAdmin}
        isPbjReviewer={Boolean(dbUser && isPbjPosition(dbUser.position?.name))}
        canCreate={!(dbUser && isPbjPosition(dbUser.position?.name) && !isSuperAdmin)}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        <header className="hidden lg:flex h-16 px-6 bg-white border-b border-[#ececef] items-center justify-between gap-4 sticky top-0 z-20">
          <PageBreadcrumb
            items={[
              { label: "TOR System", href: "/tor", icon: FolderKanban },
              { label: "Semua TOR", href: "/tor/list", icon: Files },
              { label: tor.number || `TOR #${id}`, icon: FileText },
            ]}
          />
          <div className="flex items-center gap-2 shrink-0">
            <TorStatusBadge
              status={tor.statusStage}
              isFinalApproved={tor.isFinalApproved}
            />
          </div>
        </header>

        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-5 border-b border-[#e5e7eb]">
              <div className="flex items-start gap-3 min-w-0">
                <Link
                  href="/tor"
                  aria-label="Kembali ke Dashboard"
                  title="Kembali ke Dashboard"
                  className="mt-0.5 w-9 h-9 rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f3f4f6] hover:text-[#111827] flex items-center justify-center shrink-0"
                >
                  <Home className="w-4 h-4" />
                </Link>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b7280]">
                    {tor.bidang?.name && (
                      <span className="inline-flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {tor.bidang.name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Hash className="w-3 h-3" aria-hidden="true" />
                      {tor.number || "DRAFT"}
                    </span>
                  </div>

                  <h1 className="text-xl font-semibold text-[#111827] break-words">
                    {tor.title || "Tanpa Judul"}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canEdit && (
                  <Link
                    href={`/tor/edit/${id}`}
                    className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
                  >
                    <Edit className="w-4 h-4" aria-hidden="true" />
                    <span>Edit TOR</span>
                  </Link>
                )}

                <TorDetailClient
                  torId={id}
                  status={tor.statusStage}
                  isFinalApproved={Boolean(tor.isFinalApproved)}
                  canSubmit={canSubmit}
                  canApprove={canApprove}
                  canReviewPbj={canReviewPbj}
                  canReviseAsPbj={canReviseAsPbj}
                  pbjReviewedAt={tor.pbjReviewedAt || null}
                  showPbjLink={true}
                  canExport={canExport}
                  initialFieldComments={tor.fieldComments || []}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <Activity className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Status Dokumen</span>
                </div>
                <div className="flex items-center gap-2">
                  <TorStatusBadge
                    status={tor.statusStage}
                    isFinalApproved={tor.isFinalApproved}
                  />
                  {showApprovalProgress && (
                    <span className="text-xs text-[#6b7280] tabular-nums">
                      {tor.isFinalApproved
                        ? "Selesai"
                        : `Tahap ${tor.currentStepNumber || 0}/${workflowSteps.length}`}
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pembuat</span>
                </div>
                <div className="text-sm font-medium text-[#111827] truncate">
                  {getTorCreatorName(tor)}
                </div>
                <div
                  className="text-xs text-[#6b7280] truncate"
                  title={getTorCreatorPosition(tor, "")}
                >
                  {getTorCreatorPosition(tor)}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tanggal Dibuat</span>
                </div>
                <div className="text-sm font-medium text-[#111827] tabular-nums">
                  {formatDate(tor.creationDate || tor.createdAt)}
                </div>
                <div className="text-xs text-[#6b7280] truncate">
                  {tor.bidang?.name || "-"}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Nilai Anggaran</span>
                </div>
                <div className="text-sm font-semibold text-[#111827] tabular-nums">
                  {formatCurrency(tor.budgetAmount, tor.budgetCurrency || "IDR")}
                </div>
                <div className="text-xs text-[#6b7280]">
                  Mata uang: {tor.budgetCurrency || "IDR"}
                </div>
              </div>
            </div>
          </div>

          <TorFormLayout
            torId={parseInt(id)}
            initialData={torFormData}
            bidangId={tor.bidangId}
            bidangName={tor.bidang?.name}
            creatorName={getTorCreatorName(tor, "")}
            creatorPosition={getTorCreatorPosition(tor, "")}
            isViewOnly={true}
            currentUserName={dbUser?.name || sessionUser.name}
            canComment={Boolean(canApprove || canReviewPbj)}
            currentUserId={sessionUser.id}
            isCreator={isCreator}
            isSuperAdmin={isSuperAdmin}
          />

          {(showApprovalProgress || showApprovalHistory) && (
            <div
              className={`grid grid-cols-1 ${
                showApprovalProgress && showApprovalHistory ? "lg:grid-cols-2" : ""
              } gap-6 items-start`}
            >
              {showApprovalProgress && (
                <div className="bg-white border border-[#e5e7eb] rounded-xl p-5">
                  <ApprovalProgressBar
                    workflowSteps={workflowSteps}
                    currentStepNumber={tor.currentStepNumber || 0}
                    isFinalApproved={tor.isFinalApproved || false}
                    variant="detailed"
                    approvalDates={approvalDates}
                    workflowMode={tor.workflowMode || "TEMPLATE"}
                    pbjReview={{
                      reviewedAt: tor.pbjReviewedAt || null,
                      reviewedByName: tor.pbjReviewedByName || null,
                      note: tor.pbjReviewNote || null,
                    }}
                  />
                </div>
              )}

              {showApprovalHistory && (
                <div className="bg-white border border-[#e5e7eb] rounded-xl p-5">
                  <ApprovalHistoryTimeline history={tor.history} />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
