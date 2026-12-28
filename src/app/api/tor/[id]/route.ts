import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { normalizeCustomWorkflowSteps } from "@/lib/workflow";
import { isPbjPosition } from "@/lib/pbj";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET!;

async function getCurrentUser(req: NextRequest) {
  const cookieStore = await cookies();
  const token = cookieStore.get("auth-token")?.value;

  if (!token) {
    throw new Error("Unauthorized");
  }

  const decoded = jwt.verify(token, JWT_SECRET) as any;
  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    include: {
      position: {
        include: {
          bidang: true,
        },
      },
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser(req);
    const { id } = await context.params;

    const tor = await prisma.tor.findUnique({
      where: { id: parseInt(id) },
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
        history: {
          include: {
            actedBy: {
              include: {
                position: true,
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!tor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    const hasAccess = Boolean(user);

    if (!hasAccess) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json(tor);
  } catch (error: any) {
    console.error("Error fetching ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to fetch ToR" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser(req);
    const { id } = await context.params;
    const body = await req.json();

    const existingTor = await prisma.tor.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existingTor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    if (existingTor.creatorUserId !== user.id && !user.isSuperAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (existingTor.statusStage !== "DRAFT" && existingTor.statusStage !== "REVISE" && !user.isSuperAdmin) {
      return NextResponse.json(
        { message: "Can only edit ToR in DRAFT or REVISE status" },
        { status: 400 }
      );
    }

    const {
      title,
      description,
      coverImage,
      // Tab 1: Informasi Umum
      creationDate,
      creationYear,
      budgetType,
      workType,
      program,
      rkaYear,
      projectStartDate,
      projectEndDate,
      executionYear,
      materialJasaValue,
      budgetCurrency,
      budgetAmount,
      // Tab 2: Pendahuluan
      introduction,
      background,
      objective,
      scope,
      warranty,
      acceptanceCriteria,
      // Tab 3: Tahapan Pekerjaan
      duration,
      durationUnit,
      technicalSpec,
      workStages,
      workStagesExplanation,
      deliveryRequirements,
      handoverPoint,
      handoverMechanism,
      generalProvisions,
      deliveryPoint,
      deliveryMechanism,
      // Tab 4: Usulan
      directorProposal,
      directorProposals,
      fieldDirectorProposal,
      fieldDirectorProposals,
      vendorRequirements,
      procurementMethod,
      paymentTerms,
      penaltyRules,
      otherRequirements,
      riskAssessment,
      revisionTermOfReference,
      subtotal,
      ppn,
      pph,
      grandTotal,
      ppnRate,
      ppnIncluded,
      // Tab 5: Lembar Pengesahan
      approvalSignatures,
      // Tab 6: Lampiran
      technicalParticulars,
      inspectionTestingPlans,
      documentRequestSheets,
      performanceGuarantees,
      attachments,
      budgetItems,
      workflowMode,
      customWorkflowSteps,
    } = body;

    const hasWorkflowUpdate = workflowMode !== undefined || customWorkflowSteps !== undefined;
    const normalizedCustomSteps = normalizeCustomWorkflowSteps(customWorkflowSteps);
    if (hasWorkflowUpdate && workflowMode === "CUSTOM" && normalizedCustomSteps.length > 0) {
      const selectedPosIds = normalizedCustomSteps.map((s) => s.positionId);
      const selectedPositions = await prisma.position.findMany({
        where: { id: { in: selectedPosIds } },
        include: { positionRoles: { include: { role: true } } },
      });
      const hasInvalidApprover = selectedPositions.some((p) => {
        const roles = p.positionRoles.map((pr) => pr.role.name.toUpperCase());
        return (
          roles.includes("CREATOR") ||
          roles.includes("SUPER_ADMIN") ||
          isPbjPosition(p.name) ||
          !roles.some((r) => r.startsWith("APPROVAL_"))
        );
      });
      if (hasInvalidApprover) {
        return NextResponse.json(
          { message: "Jabatan Creator atau PBJ tidak boleh dimasukkan sebagai Approver di Custom Workflow." },
          { status: 400 }
        );
      }
    }
    const effectiveWorkflowMode =
      workflowMode === "CUSTOM" && normalizedCustomSteps.length > 0
        ? "CUSTOM"
        : "TEMPLATE";

    const updatedTor = await prisma.tor.update({
      where: { id: parseInt(id) },
      data: {
        ...(hasWorkflowUpdate
          ? {
              workflowMode: effectiveWorkflowMode,
              customWorkflowSteps:
                effectiveWorkflowMode === "CUSTOM"
                  ? (normalizedCustomSteps as any)
                  : null,
            }
          : {}),
        title,
        description,
        coverImage,
        creationDate: creationDate ? new Date(creationDate) : undefined,
        creationYear,
        budgetType,
        workType,
        program,
        rkaYear,
        projectStartDate: projectStartDate ? new Date(projectStartDate) : null,
        projectEndDate: projectEndDate ? new Date(projectEndDate) : null,
        executionYear,
        materialJasaValue,
        budgetCurrency,
        budgetAmount,
        introduction,
        background,
        objective,
        scope,
        warranty,
        acceptanceCriteria,
        duration,
        durationUnit,
        technicalSpec,
        workStagesData: workStages,
        workStagesExplanation,
        deliveryRequirements,
        handoverPoint,
        handoverMechanism,
        generalProvisions,
        deliveryPoint,
        deliveryMechanism,
        directorProposal,
        directorProposals,
        fieldDirectorProposal,
        fieldDirectorProposals,
        vendorRequirements,
        procurementMethod,
        paymentTerms,
        penaltyRules,
        otherRequirements,
        riskAssessment,
        revisionTermOfReference,
        subtotal,
        ppn,
        pph,
        grandTotal,
        ppnRate,
        ppnIncluded,
        approvalSignatures,
        technicalParticulars,
        inspectionTestingPlans,
        documentRequestSheets,
        performanceGuarantees,
        attachments,
        budgetItems: budgetItems
          ? {
              deleteMany: {},
              create: budgetItems.map((item: any, index: number) => ({
                item: item.item,
                description: item.description,
                quantity: item.quantity,
                unit: item.unit,
                unitPrice: item.unitPrice,
                totalPrice: item.totalPrice,
                orderIndex: index,
              })),
            }
          : undefined,
      } as any,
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

    return NextResponse.json(updatedTor);
  } catch (error: any) {
    console.error("Error updating ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to update ToR" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser(req);
    const { id } = await context.params;

    const existingTor = await prisma.tor.findUnique({
      where: { id: parseInt(id) },
    });

    if (!existingTor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    if (existingTor.creatorUserId !== user.id && !user.isSuperAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (existingTor.statusStage !== "DRAFT") {
      return NextResponse.json(
        { message: "Can only delete ToR in DRAFT status" },
        { status: 400 }
      );
    }

    await prisma.tor.delete({
      where: { id: parseInt(id) },
    });

    return NextResponse.json({ message: "ToR deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to delete ToR" },
      { status: 500 }
    );
  }
}
