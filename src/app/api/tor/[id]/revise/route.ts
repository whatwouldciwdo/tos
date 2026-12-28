import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isPbjPosition } from "@/lib/pbj";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    const { id } = await context.params;
    const torId = parseInt(id, 10);
    const body = await req.json();
    const { note } = body;

    if (!note || typeof note !== "string" || !note.trim()) {
      return NextResponse.json(
        { message: "Catatan revisi wajib diisi" },
        { status: 400 }
      );
    }

    const tor = (await prisma.tor.findUnique({
      where: { id: torId },
    })) as any;

    if (!tor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    if (tor.statusStage === "DRAFT" || tor.statusStage === "REVISE") {
      return NextResponse.json(
        { message: "TOR belum diajukan atau sedang dalam status revisi" },
        { status: 400 }
      );
    }

    const isPbjReviewer = isPbjPosition(user.position?.name);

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
    const currentStep = effectiveSteps.find(
      (s) => s.stepNumber === tor.currentStepNumber
    );

    // PBJ can request revision at any non-DRAFT stage, including AFTER final approval.
    const isAuthorizedStepApprover =
      !tor.isFinalApproved &&
      Boolean(currentStep && user.positionId === currentStep.positionId);

    if (!isAuthorizedStepApprover && !isPbjReviewer && !user.isSuperAdmin) {
      return NextResponse.json(
        { message: "Anda tidak memiliki kewenangan untuk meminta revisi pada tahap ini" },
        { status: 403 }
      );
    }

    const isPbjPostApprovalRevise = Boolean(tor.isFinalApproved) && (isPbjReviewer || user.isSuperAdmin);

    // Reset approval state so creator can edit and re-submit.
    const updatedTor = await prisma.tor.update({
      where: { id: torId },
      data: {
        statusStage: "REVISE",
        currentStepNumber: 0,
        isFinalApproved: false,
        ...(isPbjReviewer || isPbjPostApprovalRevise
          ? {
              pbjReviewedAt: null,
              pbjReviewedByUserId: user.id,
              pbjReviewedByName: user.name,
              pbjReviewNote: note.trim(),
            }
          : {}),
      } as any,
    });

    const formattedNote = isPbjPostApprovalRevise
      ? `[Revisi PBJ pasca Final Approval] ${note.trim()}`
      : isPbjReviewer && !isAuthorizedStepApprover
      ? `[Revisi PBJ] ${note.trim()}`
      : note.trim();

    await prisma.torApprovalHistory.create({
      data: {
        torId: torId,
        stepNumber: tor.currentStepNumber || 0,
        action: "REVISE",
        fromStatusStage: tor.statusStage,
        toStatusStage: "REVISE",
        actedByUserId: user.id,
        actedByNameSnapshot: user.name,
        actedByPositionSnapshot: user.position?.name || "Unknown",
        note: formattedNote,
      },
    });

    try {
      const { sendRevisionNotification } = await import("@/lib/email");

      const creator = await prisma.user.findUnique({
        where: { id: tor.creatorUserId },
      });

      if (creator?.email) {
        await sendRevisionNotification({
          to: creator.email,
          torNumber: tor.number || "N/A",
          torTitle: tor.title,
          revisionNote: formattedNote,
          revisorName: user.name,
          editLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/tor/${tor.id}`,
        });
      }
    } catch (emailError) {
      console.error("Failed to send revision notification email:", emailError);
    }

    return NextResponse.json({
      message: isPbjPostApprovalRevise
        ? "Revisi PBJ dicatat. TOR dikembalikan ke pembuat untuk diperbaiki."
        : "Permintaan revisi TOR berhasil dikirim.",
      tor: updatedTor,
    });
  } catch (error: any) {
    console.error("Error revising ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to revise ToR" },
      { status: 500 }
    );
  }
}
