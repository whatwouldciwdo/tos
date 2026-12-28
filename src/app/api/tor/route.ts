import { NextRequest, NextResponse } from "next/server";
import { prisma, withRetry } from "@/lib/prisma";
import { handlePrismaError, errorResponse, successResponse } from "@/lib/api-response";
import { generateStructuredTorNumber } from "@/lib/tor-number";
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
          positionRoles: {
            include: { role: true },
          },
        },
      },
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return user;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const userRoles =
      user.position?.positionRoles?.map((pr: any) =>
        String(pr.role?.name || "").toUpperCase()
      ) || [];
    const isSuperAdmin = Boolean(
      user.isSuperAdmin ||
        userRoles.includes("SUPER_ADMIN") ||
        userRoles.includes("ADMIN")
    );
    if (!isSuperAdmin && !userRoles.includes("CREATOR")) {
      return errorResponse(
        "Hanya akun dengan role Creator yang dapat membuat TOR baru.",
        403,
        "FORBIDDEN_CREATE"
      );
    }

    const body = await req.json();

    const {
      title,
      description,
      bidangId,
      coverImage,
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
      introduction,
      background,
      objective,
      scope,
      warranty,
      acceptanceCriteria,
      duration,
      durationUnit,
      technicalSpec,
      generalProvisions,
      deliveryPoint,
      deliveryMechanism,
      workStages,
      workStagesExplanation,
      deliveryRequirements,
      handoverPoint,
      handoverMechanism,
      directorProposal, // Deprecated legacy field.
      fieldDirectorProposal, // Deprecated legacy field.
      directorProposals,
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
      technicalParticulars,
      inspectionTestingPlans,
      documentRequestSheets,
      performanceGuarantees,
      attachments,
      budgetItems,
      approvalSignatures,
      workflowMode,
      customWorkflowSteps,
    } = body;

    const normalizedCustomSteps = normalizeCustomWorkflowSteps(customWorkflowSteps);
    if (workflowMode === "CUSTOM" && normalizedCustomSteps.length > 0) {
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
        return errorResponse(
          "Jabatan Creator atau PBJ tidak boleh dimasukkan sebagai Approver di Custom Workflow.",
          400,
          "INVALID_CUSTOM_APPROVER"
        );
      }
    }
    const effectiveWorkflowMode =
      workflowMode === "CUSTOM" && normalizedCustomSteps.length > 0
        ? "CUSTOM"
        : "TEMPLATE";

    const rawBidangId = bidangId ?? user.position?.bidangId;
    const finalBidangId = rawBidangId !== undefined && rawBidangId !== null && rawBidangId !== ""
      ? Number(rawBidangId)
      : NaN;

    if (!Number.isFinite(finalBidangId) || finalBidangId <= 0) {
      return errorResponse(
        "Bidang wajib dipilih sebelum menyimpan TOR.",
        400,
        "MISSING_BIDANG",
        "bidangId"
      );
    }

    const now = new Date();
    
    // Retry on unique constraint conflicts from concurrent ToR number generation.
    const tor = await withRetry(async () => {
      const torNumber = await generateStructuredTorNumber({
        bidangId: finalBidangId,
        workType,
        year: executionYear || creationYear || now.getFullYear(),
      });
      
      return await prisma.tor.create({
        data: {
          number: torNumber,
          title,
          description,
          bidangId: finalBidangId,
          creatorUserId: user.id,
          workflowMode: effectiveWorkflowMode,
          customWorkflowSteps:
            effectiveWorkflowMode === "CUSTOM" ? (normalizedCustomSteps as any) : null,
          approvalSignatures: approvalSignatures || null,
          coverImage,
          creationDate: creationDate ? new Date(creationDate) : now,
          creationYear: creationYear || now.getFullYear(),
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
          generalProvisions,
          deliveryPoint,
          deliveryMechanism,
          workStagesData: workStages || null,
          workStagesExplanation,
          deliveryRequirements,
          handoverPoint,
          handoverMechanism,
          directorProposal,
          fieldDirectorProposal,
          directorProposals: directorProposals || null,
          fieldDirectorProposals: fieldDirectorProposals || null,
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
          ppnIncluded: ppnIncluded ?? true,
          technicalParticulars,
          inspectionTestingPlans,
          documentRequestSheets,
          performanceGuarantees,
          attachments: attachments || null,
          budgetItems: budgetItems
            ? {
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
    });

    return NextResponse.json(tor, { status: 201 });
  } catch (error: any) {
    if (error.code && error.code.startsWith('P')) {
      return handlePrismaError(error);
    }

    console.error('TOR creation error:', error.message);
    return errorResponse(
      "Gagal membuat TOR. Silakan coba lagi.",
      500,
      "CREATION_FAILED"
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);

    const { searchParams } = new URL(req.url);
    const view = searchParams.get("view") || "mine";

    let tors;

    if (view === "mine") {
      tors = await prisma.tor.findMany({
        where: user.isSuperAdmin ? {} : { creatorUserId: user.id },
        include: {
          bidang: true,
          creator: {
            include: {
              position: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      });
    } else {
      tors = [];
    }

    return NextResponse.json(tors);
  } catch (error: any) {
    console.error("Error fetching ToRs:", error);
    return NextResponse.json(
      { message: error.message || "Failed to fetch ToRs" },
      { status: 500 }
    );
  }
}