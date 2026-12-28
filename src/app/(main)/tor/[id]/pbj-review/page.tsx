import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { cleanPrisma } from "@/lib/prisma-clean";
import {
  ArrowLeft,
  Building2,
  Calendar,
  ClipboardCheck,
  Hash,
  Home,
  ShieldAlert,
  User,
  Wallet,
} from "lucide-react";
import Sidebar from "../../../components/Sidebar";
import TorStatusBadge from "../../components/TorStatusBadge";
import ApprovalProgressBar from "../../components/ApprovalProgressBar";
import ApprovalHistoryTimeline from "../../components/ApprovalHistoryTimeline";
import TorFormLayout from "../../create/TorFormLayout";
import TorDetailClient from "../TorDetailClient";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import { isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PbjReviewPage({ params }: PageProps) {
  const { id } = await params;
  const torId = parseInt(id, 10);
  const sessionUser = await getCurrentUser();

  const [torRaw, dbUser] = await Promise.all([
    Number.isNaN(torId)
      ? Promise.resolve(null)
      : prisma.tor.findUnique({
          where: { id: torId },
          include: {
            bidang: {
              include: {
                workflows: {
                  include: {
                    steps: {
                      orderBy: { stepNumber: "asc" },
                      include: { position: true },
                    },
                  },
                },
              },
            },
            creator: {
              include: { position: true },
            },
            budgetItems: {
              orderBy: { orderIndex: "asc" },
            },
            history: {
              include: {
                actedBy: {
                  include: { position: true },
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
              include: { role: true },
            },
          },
        },
      },
    }),
  ]);

  const hasSuperAdminRole = !!dbUser?.position?.positionRoles?.some(
    (pr: any) => pr.role?.name === "SUPER_ADMIN"
  );
  const isSuperAdmin = Boolean(dbUser?.isSuperAdmin || hasSuperAdminRole);
  const isPbjUser = Boolean(dbUser && isPbjPosition(dbUser.position?.name));
  const canAccessPbjReview = isPbjUser || isSuperAdmin;

  if (!torRaw) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-[#111827] flex items-center justify-center p-6">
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

  if (!canAccessPbjReview) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-[#111827] flex items-center justify-center p-6">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-8 text-center max-w-md w-full space-y-4">
          <ShieldAlert className="w-8 h-8 text-[#d97706] mx-auto" />
          <h2 className="text-lg font-semibold">Khusus Reviewer PBJ</h2>
          <p className="text-sm text-[#6b7280]">
            Halaman review dan validasi pengadaan ini hanya dapat diakses oleh Asman Pengadaan (PBJ) atau Administrator.
          </p>
          <div className="flex justify-center gap-2">
            <Link
              href={`/tor/${id}`}
              className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-2"
            >
              <span>Buka Detail TOR</span>
            </Link>
            <Link
              href="/tor"
              className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] inline-flex items-center gap-2"
            >
              <span>Dashboard</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const tor = cleanPrisma(torRaw);
  const templateWorkflow = tor.bidang?.workflows?.[0];
  const workflowSteps = resolveEffectiveWorkflowSteps(
    tor,
    templateWorkflow?.steps || []
  );

  const approvalDates: Record<number, string> = {};
  (tor.history || []).forEach((h: any) => {
    if (h.action === "APPROVE" && h.stepNumber > 0) {
      approvalDates[h.stepNumber] = h.createdAt;
    }
  });

  const canExport =
    isSuperAdmin ||
    !!dbUser?.position?.positionRoles?.some((pr: any) => pr.role?.name === "EXPORT");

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

  const canValidateOrRevise = tor.statusStage !== "DRAFT";
  const canReviseAsPbj =
    tor.statusStage !== "DRAFT" && tor.statusStage !== "REVISE";

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] text-[#111827]">
      <Sidebar
        userName={dbUser?.name || sessionUser.name}
        userEmail={dbUser?.email || ""}
        userUsername={dbUser?.username || ""}
        userPosition={dbUser?.position?.name || "-"}
        userBidang={dbUser?.position?.bidang?.name || "-"}
        isSuperAdmin={isSuperAdmin}
        canCreate={true}
      />

      <div className="flex-1 min-w-0 flex flex-col pt-14 lg:pt-0">
        <header className="hidden lg:flex h-14 px-6 bg-white border-b border-[#e5e7eb] items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <Link href="/tor" className="text-[#6b7280] hover:text-[#111827]">
              TOR System
            </Link>
            <span className="text-[#d1d5db]">/</span>
            <Link href={`/tor/${id}`} className="text-[#6b7280] hover:text-[#111827] truncate">
              {tor.number || `TOR #${id}`}
            </Link>
            <span className="text-[#d1d5db]">/</span>
            <span className="font-semibold text-[#0369a1]">Review PBJ</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <TorStatusBadge
              status={tor.statusStage}
              isFinalApproved={tor.isFinalApproved}
            />
          </div>
        </header>

        <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
          {/* Dedicated PBJ Review Banner */}
          <div className="bg-white border border-[#bae6fd] rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-5 border-b border-[#e5e7eb]">
              <div className="flex items-start gap-3 min-w-0">
                <Link
                  href={`/tor/${id}`}
                  aria-label="Kembali ke Detail TOR"
                  className="mt-0.5 w-9 h-9 rounded-lg border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f3f4f6] hover:text-[#111827] flex items-center justify-center shrink-0"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Link>

                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#f0f9ff] border border-[#bae6fd] text-[#0369a1] text-xs font-medium">
                      <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Ruang Review &amp; Validasi PBJ</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-[#6b7280] font-mono">
                      <Hash className="w-3 h-3" aria-hidden="true" />
                      {tor.number || "DRAFT"}
                    </span>
                    {tor.bidang?.name && (
                      <span className="inline-flex items-center gap-1 text-xs text-[#6b7280]">
                        <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {tor.bidang.name}
                      </span>
                    )}
                  </div>

                  <h1 className="text-xl font-semibold text-[#111827] break-words">
                    {tor.title || "Tanpa Judul"}
                  </h1>

                  <p className="text-xs text-[#4b5563]">
                    PBJ dapat memberi komentar per-field, menandai validasi review, atau meminta revisi kepada pembuat bahkan setelah dokumen mendapat Final Approval.
                  </p>
                </div>
              </div>

              <div className="shrink-0">
                <TorDetailClient
                  torId={id}
                  status={tor.statusStage}
                  isFinalApproved={Boolean(tor.isFinalApproved)}
                  canSubmit={false}
                  canApprove={false}
                  canReviewPbj={canValidateOrRevise}
                  canReviseAsPbj={canReviseAsPbj}
                  pbjReviewedAt={tor.pbjReviewedAt || null}
                  showPbjLink={true}
                  isPbjDedicatedPage={true}
                  canExport={canExport}
                  initialFieldComments={tor.fieldComments || []}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Status Review PBJ</span>
                </div>
                {tor.pbjReviewedAt ? (
                  <>
                    <div className="text-sm font-semibold text-[#15803d]">
                      Sudah Direview
                    </div>
                    <div className="text-xs text-[#6b7280] tabular-nums">
                      {tor.pbjReviewedByName || "PBJ"} · {formatDateTime(tor.pbjReviewedAt)} WIB
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-sm font-semibold text-[#0369a1]">
                      Menunggu Review PBJ
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      {tor.statusStage === "DRAFT"
                        ? "Dokumen masih Draft"
                        : "Siap divalidasi atau direvisi"}
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <User className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Pembuat TOR</span>
                </div>
                <div className="text-sm font-medium text-[#111827] truncate">
                  {tor.creator?.name || "-"}
                </div>
                <div className="text-xs text-[#6b7280] truncate">
                  {tor.creator?.position?.name || "-"}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-xs text-[#6b7280]">
                  <Calendar className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Jenis &amp; Tahun</span>
                </div>
                <div className="text-sm font-medium text-[#111827]">
                  {tor.workType || "-"}
                </div>
                <div className="text-xs text-[#6b7280] tabular-nums">
                  Pelaksanaan {tor.executionYear || "-"} · Dibuat {formatDate(tor.creationDate || tor.createdAt)}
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
                  Alur: {tor.workflowMode === "CUSTOM" ? "Custom Workflow" : "Template Bidang"}
                </div>
              </div>
            </div>
          </div>

          <TorFormLayout
            torId={torId}
            initialData={torFormData}
            bidangId={tor.bidangId}
            bidangName={tor.bidang?.name}
            creatorName={tor.creator?.name}
            creatorPosition={tor.creator?.position?.name}
            isViewOnly={true}
            currentUserName={dbUser?.name || sessionUser.name}
            canComment={canValidateOrRevise}
            currentUserId={sessionUser.id}
            isCreator={tor.creatorUserId === sessionUser.id}
            isSuperAdmin={isSuperAdmin}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {workflowSteps.length > 0 && (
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

            {tor.history && tor.history.length > 0 && (
              <div className="bg-white border border-[#e5e7eb] rounded-xl p-5">
                <ApprovalHistoryTimeline history={tor.history} />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
