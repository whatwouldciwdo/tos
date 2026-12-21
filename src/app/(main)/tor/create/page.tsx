import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import TorFormLayout from "./TorFormLayout";
import { TorFormData } from "./types";
import Sidebar from "../../components/Sidebar";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams?: Promise<{
    id?: string;
  }>;
}

export default async function CreateTorPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();

  const [dbUser, bidangOptions] = await Promise.all([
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
  ]);

  if (!dbUser || !dbUser.position) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#262626] text-white">
        <p>User position not found. Please contact administrator.</p>
      </div>
    );
  }

  const bidangId = dbUser.position.bidangId ?? undefined;
  const bidangName = dbUser.position.bidang?.name || "Unknown";
  const creatorName = dbUser.name;

  const userRoles = dbUser.position.positionRoles.map(pr => pr.role.name);
  const isSuperAdmin = Boolean(dbUser.isSuperAdmin || userRoles.includes("SUPER_ADMIN"));
  const hasExportRole = isSuperAdmin || userRoles.includes("EXPORT");

  if (params?.id) {
    const torId = parseInt(params.id);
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

    // Serialize Prisma Decimal and Date fields for the client component
    const initialData = {
      ...tor,
      number: tor.number ?? undefined,
      description: tor.description ?? undefined,
      creationDate: tor.creationDate?.toISOString().split("T")[0],
      projectStartDate: tor.projectStartDate?.toISOString().split("T")[0],
      projectEndDate: tor.projectEndDate?.toISOString().split("T")[0],
      scope: tor.scope ?? undefined,
      warranty: (tor as any).warranty ?? undefined, // Cast to any to avoid stale type error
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
      <div className="min-h-screen flex neu-bg">
        <Sidebar
          userName={dbUser.name}
          isSuperAdmin={isSuperAdmin}
          canCreate={true}
        />
        <div className="flex-1 min-w-0">
          <TorFormLayout
            torId={torId}
            initialData={initialData}
            bidangId={tor.bidangId ?? bidangId}
            bidangName={tor.bidang?.name || bidangName}
            bidangOptions={bidangOptions}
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
    <div className="min-h-screen flex neu-bg">
      <Sidebar
        userName={dbUser.name}
        isSuperAdmin={isSuperAdmin}
        canCreate={true}
      />
      <div className="flex-1 min-w-0">
        <TorFormLayout
          bidangId={bidangId}
          bidangName={bidangName}
          bidangOptions={bidangOptions}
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
