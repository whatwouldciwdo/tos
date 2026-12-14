import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    const { id } = await context.params;
    const torId = parseInt(id);

    const tor = await prisma.tor.findUnique({
      where: { id: torId },
      include: {
        bidang: true,
      },
    });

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

    const workflow = await prisma.workflow.findUnique({
      where: { bidangId: tor.bidangId },
      include: {
        steps: {
          orderBy: { stepNumber: "asc" },
        },
      },
    });

    if (!workflow) {
      return NextResponse.json(
        { message: "Workflow not found" },
        { status: 500 }
      );
    }

    const currentStep = workflow.steps.find(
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
      // Keep the final statusStage (e.g. APPROVAL_4) when marking isFinalApproved.
    } else {
      const nextStep = workflow.steps.find(
        (s) => s.stepNumber === tor.currentStepNumber + 1
      );
      if (!nextStep) {
        // Should not happen if isLastStep is configured correctly
        return NextResponse.json(
          { message: "Next step not found configuration error" },
          { status: 500 }
        );
      }
      nextStepNumber = nextStep.stepNumber;
      nextStatusStage = nextStep.statusStage;
    }

    const updatedTor = await prisma.tor.update({
      where: { id: torId },
      data: {
        currentStepNumber: nextStepNumber,
        statusStage: nextStatusStage as any,
        isFinalApproved: isFinal,
      },
    });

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
        note: isFinal ? "Final Approval Granted" : "Approved, proceeding to next step",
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
          torNumber: tor.number || 'N/A',
          torTitle: tor.title,
          approverName: user.name,
          stepLabel: currentStep.label,
          isLastStep: isFinal,
          viewLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/tor/${tor.id}`,
        });
      }

      if (!isFinal) {
        const nextStep = workflow.steps.find(
          (s) => s.stepNumber === nextStepNumber
        );
        
        if (nextStep) {
          const nextApprover = await prisma.user.findFirst({
            where: { 
              positionId: nextStep.positionId, 
              isActive: true 
            },
          });

          if (nextApprover?.email) {
            const { sendSubmitNotification } = await import("@/lib/email");
            await sendSubmitNotification({
              to: nextApprover.email,
              torNumber: tor.number || 'N/A',
              torTitle: tor.title,
              creatorName: creator?.name || 'Unknown',
              approvalLink: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/tor/${tor.id}`,
            });
          }
        }
      }
    } catch (emailError) {
      console.error("Failed to send approval notification email:", emailError);
      // Don't fail the approval if email fails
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
