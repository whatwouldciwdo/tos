import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { resolveEffectiveWorkflowSteps } from "@/lib/workflow";
import { getTorCreatorName } from "@/lib/tor-creator";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    const { id } = await context.params;
    const torId = parseInt(id, 10);

    const tor = (await prisma.tor.findUnique({
      where: { id: torId },
      include: {
        bidang: true,
      },
    })) as any;

    if (!tor) {
      return NextResponse.json({ message: "ToR not found" }, { status: 404 });
    }

    if (tor.statusStage === "DRAFT" || tor.statusStage === "REVISE") {
      return NextResponse.json(
        { message: "ToR is not in an approval stage" },
        { status: 400 }
      );
    }

    if (tor.isFinalApproved) {
      return NextResponse.json(
        { message: "ToR is already fully approved" },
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
        { message: "Workflow not found" },
        { status: 500 }
      );
    }

    const currentStep = effectiveSteps.find(
      (s) => s.stepNumber === tor.currentStepNumber
    );

    if (!currentStep) {
      return NextResponse.json(
        { message: "Current workflow step not found" },
        { status: 500 }
      );
    }

    // Super Admin may bypass the step position check for debugging.
    if (user.positionId !== currentStep.positionId && !user.isSuperAdmin) {
      return NextResponse.json(
        { message: "You are not authorized to approve this step" },
        { status: 403 }
      );
    }

    let nextStepNumber = tor.currentStepNumber;
    let nextStatusStage: any = tor.statusStage;
    let isFinal = false;

    if (currentStep.isLastStep) {
      isFinal = true;
    } else {
      const nextStep = effectiveSteps.find(
        (s) => s.stepNumber === tor.currentStepNumber + 1
      );
      if (!nextStep) {
        return NextResponse.json(
          { message: "Next step not found configuration error" },
          { status: 500 }
        );
      }
      nextStepNumber = nextStep.stepNumber;
      nextStatusStage = nextStep.statusStage;
    }

    const now = new Date();
    const todayWib = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(now);

    // Stamp the approval date onto the matching Lembar Pengesahan signature entry.
    let updatedSignatures = tor.approvalSignatures;
    if (Array.isArray(tor.approvalSignatures)) {
      const approverPos = (user.position?.name || "").toUpperCase();
      updatedSignatures = (tor.approvalSignatures as any[]).map((sig) => {
        if (!sig || typeof sig !== "object" || sig.role === "Dibuat oleh") return sig;
        const sigPos = String(sig.position || "").toUpperCase();
        if (
          approverPos &&
          sigPos &&
          (sigPos === approverPos ||
            sigPos.includes(approverPos) ||
            approverPos.includes(sigPos))
        ) {
          return { ...sig, date: todayWib, name: user.name || sig.name };
        }
        return sig;
      });
    }

    const updatedTor = await prisma.tor.update({
      where: { id: torId },
      data: {
        currentStepNumber: nextStepNumber,
        statusStage: nextStatusStage as any,
        isFinalApproved: isFinal,
        ...(updatedSignatures !== tor.approvalSignatures
          ? { approvalSignatures: updatedSignatures as any }
          : {}),
      },
    });

    const approverTitle = currentStep.positionName || user.position?.name || "Approver Final";

    await prisma.torApprovalHistory.create({
      data: {
        torId: torId,
        stepNumber: tor.currentStepNumber,
        action: "APPROVE",
        fromStatusStage: tor.statusStage,
        toStatusStage: nextStatusStage,
        actedByUserId: user.id,
        actedByNameSnapshot: user.name,
        actedByPositionSnapshot: user.position?.name || "Unknown",
        note: isFinal
          ? `Persetujuan final diberikan oleh ${approverTitle}.`
          : "Disetujui, dilanjutkan ke tahap berikutnya.",
      },
    });

    try {
      const { sendApprovalNotification } = await import("@/lib/email");

      const creator = await prisma.user.findUnique({
        where: { id: tor.creatorUserId },
      });

      if (creator?.email) {
        await sendApprovalNotification({
          to: creator.email,
          torNumber: tor.number || "N/A",
          torTitle: tor.title,
          approverName: user.name,
          stepLabel: currentStep.label,
          isLastStep: isFinal,
          viewLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/tor/${tor.id}`,
        });
      }

      if (!isFinal) {
        const nextStep = effectiveSteps.find(
          (s) => s.stepNumber === nextStepNumber
        );

        if (nextStep) {
          const nextApprover = await prisma.user.findFirst({
            where: {
              positionId: nextStep.positionId,
              isActive: true,
            },
          });

          if (nextApprover?.email) {
            const { sendSubmitNotification } = await import("@/lib/email");
            await sendSubmitNotification({
              to: nextApprover.email,
              torNumber: tor.number || "N/A",
              torTitle: tor.title,
              creatorName: getTorCreatorName(
                {
                  creatorNameSnapshot: tor.creatorNameSnapshot,
                  creator: creator ? { name: creator.name } : null,
                },
                "Unknown"
              ),
              approvalLink: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/tor/${tor.id}`,
            });
          }
        }
      }
    } catch (emailError) {
      console.error("Failed to send approval notification email:", emailError);
    }

    return NextResponse.json({
      message: "ToR approved successfully",
      tor: updatedTor,
    });
  } catch (error: any) {
    console.error("Error approving ToR:", error);
    return NextResponse.json(
      { message: error.message || "Failed to approve ToR" },
      { status: 500 }
    );
  }
}
