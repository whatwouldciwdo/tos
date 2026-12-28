import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import jwt from "jsonwebtoken";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";
import { generateStructuredTorNumber, isStructuredTorNumber } from "@/lib/tor-number";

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

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser(req);
    const { id } = await context.params;
    const torId = parseInt(id, 10);

    const tor = (await prisma.tor.findUnique({
      where: { id: torId },
      include: {
        bidang: true,
        creator: {
          include: {
            position: true,
          },
        },
      },
    })) as any;

    if (!tor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    if (tor.creatorUserId !== user.id && !user.isSuperAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    if (tor.statusStage !== "DRAFT" && tor.statusStage !== "REVISE") {
      return NextResponse.json(
        { message: "ToR is not in DRAFT or REVISE status" },
        { status: 400 }
      );
    }

    if (!tor.title || !tor.background || !tor.objective) {
      return NextResponse.json(
        { message: "Please fill in all required fields (Title, Background, Objective)" },
        { status: 400 }
      );
    }

    const templateWorkflow = await prisma.workflow.findUnique({
      where: { bidangId: tor.bidangId },
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
          include: { position: true },
        },
      },
    });

    const effectiveSteps = resolveEffectiveWorkflowSteps(
      tor,
      templateWorkflow?.steps || []
    );

    if (effectiveSteps.length === 0) {
      return NextResponse.json(
        { message: "Belum ada alur approval yang diatur untuk TOR ini" },
        { status: 400 }
      );
    }

    const firstStep = effectiveSteps[0];

    const finalTorNumber = isStructuredTorNumber(tor.number)
      ? tor.number
      : await generateStructuredTorNumber({
          bidangId: tor.bidangId,
          workType: tor.workType,
          year: tor.executionYear || tor.creationYear || new Date().getFullYear(),
        });

    // Freeze creator name & position snapshot on first submit (preserve existing snapshot on re-submit)
    const frozenCreatorName =
      tor.creatorNameSnapshot || tor.creator?.name || user.name;
    const frozenCreatorPosition =
      tor.creatorPositionSnapshot ||
      tor.creator?.position?.name ||
      user.position?.name ||
      null;

    // Also ensure Lembar Pengesahan "Dibuat oleh" has the frozen creator name/position
    let updatedSignatures = tor.approvalSignatures;
    if (Array.isArray(tor.approvalSignatures)) {
      updatedSignatures = (tor.approvalSignatures as any[]).map((sig) => {
        if (sig && typeof sig === "object" && sig.role === "Dibuat oleh") {
          return {
            ...sig,
            name: sig.name?.trim() ? sig.name : frozenCreatorName,
            position: sig.position?.trim()
              ? sig.position
              : frozenCreatorPosition || "",
          };
        }
        return sig;
      });
    }

    const updatedTor = await prisma.tor.update({
      where: { id: torId },
      data: {
        number: finalTorNumber,
        statusStage: firstStep.statusStage,
        currentStepNumber: firstStep.stepNumber,
        isFinalApproved: false,
        creatorNameSnapshot: frozenCreatorName,
        creatorPositionSnapshot: frozenCreatorPosition,
        ...(updatedSignatures !== tor.approvalSignatures
          ? { approvalSignatures: updatedSignatures as any }
          : {}),
      } as any,
      include: {
        bidang: true,
        creator: {
          include: {
            position: true,
          },
        },
      },
    });

    await prisma.torApprovalHistory.create({
      data: {
        torId: updatedTor.id,
        stepNumber: 0,
        action: "SUBMIT",
        fromStatusStage: tor.statusStage,
        toStatusStage: firstStep.statusStage,
        actedByUserId: user.id,
        actedByNameSnapshot: user.name,
        actedByPositionSnapshot: user.position?.name || "Unknown",
        note:
          tor.statusStage === "REVISE"
            ? "TOR diajukan ulang setelah revisi."
            : tor.workflowMode === "CUSTOM"
            ? `TOR diajukan dengan alur approval custom (${effectiveSteps.length} tahap).`
            : "TOR diajukan untuk proses persetujuan.",
      },
    });

    try {
      const { sendSubmitNotification } = await import("@/lib/email");

      const firstApprover = await prisma.user.findFirst({
        where: {
          positionId: firstStep.positionId,
          isActive: true,
        },
      });

      if (firstApprover?.email) {
        await sendSubmitNotification({
          to: firstApprover.email,
          torNumber: updatedTor.number || "N/A",
          torTitle: updatedTor.title,
          creatorName: frozenCreatorName,
          approvalLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/tor/${updatedTor.id}`,
        });
      }
    } catch (emailError) {
      console.error("Failed to send submit notification email:", emailError);
    }

    return NextResponse.json({
      message: "ToR submitted successfully",
      tor: updatedTor,
    });
  } catch (error: any) {
    console.error("Error submitting ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to submit ToR" },
      { status: 500 }
    );
  }
}
