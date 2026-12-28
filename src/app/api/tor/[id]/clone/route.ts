import { NextRequest, NextResponse } from "next/server";
import { prisma, withRetry } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateStructuredTorNumber } from "@/lib/tor-number";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    const { id } = await context.params;
    const torId = parseInt(id, 10);

    if (Number.isNaN(torId)) {
      return NextResponse.json({ message: "ID TOR tidak valid" }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));

    const sourceTor = (await prisma.tor.findUnique({
      where: { id: torId },
      include: {
        budgetItems: {
          orderBy: { orderIndex: "asc" },
        },
      },
    })) as any;

    if (!sourceTor) {
      return NextResponse.json({ message: "TOR sumber tidak ditemukan" }, { status: 404 });
    }

    if (sourceTor.creatorUserId !== user.id && !user.isSuperAdmin) {
      return NextResponse.json(
        { message: "Hanya pembuat TOR atau Super Admin yang dapat menduplikasi TOR ini" },
        { status: 403 }
      );
    }

    const now = new Date();
    const newTitle =
      typeof body?.title === "string" && body.title.trim()
        ? body.title.trim()
        : `${sourceTor.title || "TOR"} (Salinan)`;
    const newWorkType =
      typeof body?.workType === "string" && body.workType.trim()
        ? body.workType.trim()
        : sourceTor.workType;
    const newExecutionYear =
      body?.executionYear && Number.isFinite(Number(body.executionYear))
        ? Number(body.executionYear)
        : sourceTor.executionYear || now.getFullYear();
    const newRkaYear =
      body?.rkaYear && Number.isFinite(Number(body.rkaYear))
        ? Number(body.rkaYear)
        : newExecutionYear;

    // Clear old approval dates on signatures while keeping names/positions as a starting point.
    const clonedSignatures = Array.isArray(sourceTor.approvalSignatures)
      ? (sourceTor.approvalSignatures as any[]).map((sig) =>
          sig && typeof sig === "object" ? { ...sig, date: "" } : sig
        )
      : null;

    const clonedTor = await withRetry(async () => {
      const newNumber = await generateStructuredTorNumber({
        bidangId: sourceTor.bidangId,
        workType: newWorkType,
        year: newExecutionYear,
      });

      return await prisma.tor.create({
        data: {
          number: newNumber,
          title: newTitle,
          description: sourceTor.description,
          bidangId: sourceTor.bidangId,
          creatorUserId: user.id,
          creatorNameSnapshot: null,
          creatorPositionSnapshot: null,
          currentStepNumber: 0,
          statusStage: "DRAFT",
          isFinalApproved: false,
          isExported: false,
          exportedAt: null,
          workflowMode: sourceTor.workflowMode || "TEMPLATE",
          customWorkflowSteps: sourceTor.customWorkflowSteps ?? null,
          pbjReviewedAt: null,
          pbjReviewedByUserId: null,
          pbjReviewedByName: null,
          pbjReviewNote: null,
          // Tab 1
          creationDate: now,
          creationYear: now.getFullYear(),
          budgetType: sourceTor.budgetType,
          workType: newWorkType,
          program: sourceTor.program,
          rkaYear: newRkaYear,
          projectStartDate: sourceTor.projectStartDate,
          projectEndDate: sourceTor.projectEndDate,
          executionYear: newExecutionYear,
          materialJasaValue: sourceTor.materialJasaValue,
          budgetCurrency: sourceTor.budgetCurrency,
          budgetAmount: sourceTor.budgetAmount,
          coverImage: sourceTor.coverImage,
          // Tab 2
          introduction: sourceTor.introduction,
          background: sourceTor.background,
          objective: sourceTor.objective,
          scope: sourceTor.scope,
          warranty: sourceTor.warranty,
          acceptanceCriteria: sourceTor.acceptanceCriteria,
          // Tab 3
          duration: sourceTor.duration,
          durationUnit: sourceTor.durationUnit,
          technicalSpec: sourceTor.technicalSpec,
          workStagesData: sourceTor.workStagesData ?? null,
          workStagesExplanation: sourceTor.workStagesExplanation,
          deliveryRequirements: sourceTor.deliveryRequirements,
          handoverPoint: sourceTor.handoverPoint,
          handoverMechanism: sourceTor.handoverMechanism,
          generalProvisions: sourceTor.generalProvisions,
          deliveryPoint: sourceTor.deliveryPoint,
          deliveryMechanism: sourceTor.deliveryMechanism,
          // Tab 4
          directorProposal: sourceTor.directorProposal,
          fieldDirectorProposal: sourceTor.fieldDirectorProposal ?? null,
          directorProposals: sourceTor.directorProposals ?? null,
          fieldDirectorProposals: sourceTor.fieldDirectorProposals ?? null,
          vendorRequirements: sourceTor.vendorRequirements,
          procurementMethod: sourceTor.procurementMethod,
          paymentTerms: sourceTor.paymentTerms,
          penaltyRules: sourceTor.penaltyRules,
          otherRequirements: sourceTor.otherRequirements,
          riskAssessment: sourceTor.riskAssessment,
          revisionTermOfReference: sourceTor.revisionTermOfReference,
          subtotal: sourceTor.subtotal,
          ppn: sourceTor.ppn,
          pph: sourceTor.pph,
          grandTotal: sourceTor.grandTotal,
          ppnRate: sourceTor.ppnRate,
          ppnIncluded: sourceTor.ppnIncluded,
          // Tab 5
          approvalSignatures: clonedSignatures as any,
          // Tab 6
          technicalParticulars: sourceTor.technicalParticulars ?? null,
          inspectionTestingPlans: sourceTor.inspectionTestingPlans ?? null,
          documentRequestSheets: sourceTor.documentRequestSheets ?? null,
          performanceGuarantees: sourceTor.performanceGuarantees ?? null,
          attachments: sourceTor.attachments ?? null,
          fieldComments: [],
          // Budget items
          budgetItems:
            sourceTor.budgetItems && sourceTor.budgetItems.length > 0
              ? {
                  create: sourceTor.budgetItems.map((item: any, idx: number) => ({
                    item: item.item,
                    description: item.description,
                    quantity: item.quantity,
                    unit: item.unit,
                    unitPrice: item.unitPrice,
                    totalPrice: item.totalPrice,
                    orderIndex: idx,
                  })),
                }
              : undefined,
        } as any,
        select: {
          id: true,
          number: true,
          title: true,
        },
      });
    });

    return NextResponse.json(
      {
        message: "TOR berhasil diduplikasi sebagai draft baru.",
        tor: clonedTor,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error("Error cloning ToR:", error);
    return NextResponse.json(
      { message: error.message || "Gagal menduplikasi TOR" },
      { status: 500 }
    );
  }
}
