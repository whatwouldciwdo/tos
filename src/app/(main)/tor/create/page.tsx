import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import TorFormLayout from "./TorFormLayout";
import {
  BidangWorkflowTemplate,
  PositionOption,
  TorFormData,
} from "./types";
import Sidebar from "../../components/Sidebar";
import { isPbjPosition } from "@/lib/pbj";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{
    id?: string;
  }>;
}

export default async function CreateTorPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();

  const [dbUser, bidangOptions, positionsRaw, workflowsRaw] = await Promise.all([
    prisma.user.findUnique({
      where: { id: user.id },
      include: {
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
    prisma.bidang.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    }),
    prisma.position.findMany({
      where: { isActive: true },
      orderBy: [{ levelOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        bidangId: true,
        isGlobal: true,
        bidang: { select: { name: true } },
        positionRoles: {
          select: {
            role: { select: { name: true } },
          },
        },
        users: {
          where: { isActive: true },
          select: { name: true },
          take: 1,
        },
      },
    }),
    prisma.workflow.findMany({
      where: { isActive: true },
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
          include: {
            position: {
              select: {
                name: true,
                users: {
                  where: { isActive: true },
                  select: { name: true },
                  take: 1,
                },
              },
            },
          },
        },
      },
    }),
  ]);

  if (!dbUser || !dbUser.position) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white text-[#111827]">
        <p>User position not found. Please contact administrator.</p>
      </div>
    );
  }

  // Only allow approver positions (must have APPROVAL_* role, never CREATOR / SUPER_ADMIN / PBJ)
  const positionOptions: PositionOption[] = positionsRaw
    .filter((p) => {
      const roleNames = (p.positionRoles || []).map((pr) =>
        pr.role.name.toUpperCase()
      );
      const isCreatorPosition = roleNames.includes("CREATOR");
      const isAdminPosition =
        roleNames.includes("SUPER_ADMIN") ||
        p.name.toUpperCase() === "SUPER ADMIN";
      const hasApprovalRole = roleNames.some((r) => r.startsWith("APPROVAL_"));
      if (isCreatorPosition || isAdminPosition || isPbjPosition(p.name)) {
        return false;
      }
      return hasApprovalRole;
    })
    .map((p) => ({
      id: p.id,
      name: p.name,
      userName: p.users?.[0]?.name || null,
      bidangId: p.bidangId,
      bidangName: p.bidang?.name || null,
      isGlobal: p.isGlobal,
    }));

  const workflowTemplates: BidangWorkflowTemplate[] = workflowsRaw.map((wf) => ({
    bidangId: wf.bidangId,
    workflowName: wf.name,
    steps: wf.steps.map((s, idx) => ({
      stepNumber: s.stepNumber,
      positionId: s.positionId,
      positionName: s.position?.name || s.label,
      userName: s.position?.users?.[0]?.name || null,
      label: s.label,
      statusStage: s.statusStage,
      isLastStep: s.isLastStep ?? idx === wf.steps.length - 1,
    })),
  }));

  const bidangId = dbUser.position.bidangId ?? undefined;
  const bidangName = dbUser.position.bidang?.name || "Unknown";
  const creatorName = dbUser.name;

  const userRoles = dbUser.position.positionRoles.map((pr) =>
    pr.role.name.toUpperCase()
  );
  const isSuperAdmin = Boolean(
    dbUser.isSuperAdmin ||
      userRoles.includes("SUPER_ADMIN") ||
      userRoles.includes("ADMIN")
  );
  const canCreateTor = isSuperAdmin || userRoles.includes("CREATOR");
  const hasExportRole = isSuperAdmin || userRoles.includes("EXPORT");

  // Block non-Creator users from accessing /tor/create for creating a new TOR
  if (!params?.id && !canCreateTor) {
    redirect("/tor");
  }

  if (params?.id) {
    const torId = parseInt(params.id, 10);
    const tor = await prisma.tor.findUnique({
      where: { id: torId },
      include: {
        bidang: true,
        creator: {
          include: {
            position: true,
          },
        },
        budgetItems: {
          orderBy: { orderIndex: "asc" },
        },
      },
    });

    if (!tor) {
      redirect("/tor");
    }

    if (tor.creatorUserId !== user.id && !isSuperAdmin) {
      redirect("/tor");
    }

    const canEdit = tor.statusStage === "DRAFT" || tor.statusStage === "REVISE";
    if (!canEdit && !isSuperAdmin) {
      redirect(`/tor/${torId}`);
    }

    const initialData = {
      ...tor,
      number: tor.number ?? undefined,
      description: tor.description ?? undefined,
      workflowMode: (tor as any).workflowMode || "TEMPLATE",
      customWorkflowSteps: Array.isArray((tor as any).customWorkflowSteps)
        ? (tor as any).customWorkflowSteps
        : [],
      creationDate: tor.creationDate?.toISOString().split("T")[0],
      projectStartDate: tor.projectStartDate?.toISOString().split("T")[0],
      projectEndDate: tor.projectEndDate?.toISOString().split("T")[0],
      scope: tor.scope ?? undefined,
      warranty: (tor as any).warranty ?? undefined,
      acceptanceCriteria: (tor as any).acceptanceCriteria ?? undefined,
      workStages: (tor as any).workStagesData ?? undefined,
      workStagesExplanation: (tor as any).workStagesExplanation ?? undefined,
      deliveryRequirements: (tor as any).deliveryRequirements ?? undefined,
      handoverPoint: (tor as any).handoverPoint ?? undefined,
      handoverMechanism: (tor as any).handoverMechanism ?? undefined,
      materialJasaValue: tor.materialJasaValue ? Number(tor.materialJasaValue) : undefined,
      budgetAmount: tor.budgetAmount ? Number(tor.budgetAmount) : null,
      subtotal: tor.subtotal ? Number(tor.subtotal) : undefined,
      ppn: tor.ppn ? Number(tor.ppn) : undefined,
      pph: tor.pph ? Number(tor.pph) : undefined,
      grandTotal: tor.grandTotal ? Number(tor.grandTotal) : undefined,
      createdAt: tor.createdAt.toISOString(),
      updatedAt: tor.updatedAt.toISOString(),
      exportedAt: tor.exportedAt?.toISOString(),
      duration: tor.duration ?? undefined,
      budgetItems: tor.budgetItems.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        totalPrice: Number(item.totalPrice),
      })),
      fieldComments: (tor as any).fieldComments || [],
    } as any as TorFormData;

    return (
      <div className="min-h-screen flex bg-white text-[#111827]">
        <Sidebar
          userName={dbUser.name}
          userEmail={dbUser.email}
          userUsername={dbUser.username || ""}
          userPosition={dbUser.position.name}
          userBidang={bidangName}
          isSuperAdmin={isSuperAdmin}
          canCreate={true}
        />
        <div className="flex-1 min-w-0 pt-14 lg:pt-0">
          <TorFormLayout
            torId={torId}
            initialData={initialData}
            bidangId={tor.bidangId ?? bidangId}
            bidangName={tor.bidang?.name || bidangName}
            bidangOptions={bidangOptions}
            positionOptions={positionOptions}
            workflowTemplates={workflowTemplates}
            creatorName={tor.creator?.name || creatorName}
            creatorPosition={tor.creator?.position?.name || dbUser.position.name}
            hasExportRole={hasExportRole}
            currentUserName={dbUser.name}
            currentUserId={dbUser.id}
            isCreator={tor.creatorUserId === user.id}
            isSuperAdmin={isSuperAdmin}
            canComment={false}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-white text-[#111827]">
      <Sidebar
        userName={dbUser.name}
        userEmail={dbUser.email}
        userUsername={dbUser.username || ""}
        userPosition={dbUser.position.name}
        userBidang={bidangName}
        isSuperAdmin={isSuperAdmin}
        canCreate={true}
      />
      <div className="flex-1 min-w-0 pt-14 lg:pt-0">
        <TorFormLayout
          bidangId={bidangId}
          bidangName={bidangName}
          bidangOptions={bidangOptions}
          positionOptions={positionOptions}
          workflowTemplates={workflowTemplates}
          creatorName={creatorName}
          creatorPosition={dbUser.position.name}
          hasExportRole={hasExportRole}
          currentUserName={creatorName}
          currentUserId={dbUser.id}
          isCreator={true}
          isSuperAdmin={isSuperAdmin}
          canComment={false}
        />
      </div>
    </div>
  );
}
