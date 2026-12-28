import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { isPbjPosition } from "@/lib/pbj";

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
    const note = typeof body?.note === "string" ? body.note.trim() : "";

    const tor = await prisma.tor.findUnique({
      where: { id: torId },
    });

    if (!tor) {
      return NextResponse.json({ message: "TOR tidak ditemukan" }, { status: 404 });
    }

    if (tor.statusStage === "DRAFT") {
      return NextResponse.json(
        { message: "TOR masih berstatus Draft dan belum dapat direview PBJ" },
        { status: 400 }
      );
    }

    const isPbjReviewer = isPbjPosition(user.position?.name);
    if (!isPbjReviewer && !user.isSuperAdmin) {
      return NextResponse.json(
        { message: "Hanya Asman Pengadaan (PBJ) atau Super Admin yang dapat melakukan review ini" },
        { status: 403 }
      );
    }

    const now = new Date();

    const updatedTor = await prisma.tor.update({
      where: { id: torId },
      data: {
        pbjReviewedAt: now,
        pbjReviewedByUserId: user.id,
        pbjReviewedByName: user.name,
        pbjReviewNote: note || null,
      },
    });

    await prisma.torApprovalHistory.create({
      data: {
        torId,
        stepNumber: tor.currentStepNumber,
        action: "REVIEW",
        fromStatusStage: tor.statusStage,
        toStatusStage: tor.statusStage,
        actedByUserId: user.id,
        actedByNameSnapshot: user.name,
        actedByPositionSnapshot: user.position?.name || "Asman Pengadaan (PBJ)",
        note: note || "Telah direview oleh Asman PBJ (bukan approval pengesahan).",
      },
    });

    return NextResponse.json({
      message: "Review PBJ berhasil dicatat.",
      tor: updatedTor,
    });
  } catch (error: any) {
    console.error("Error recording PBJ review:", error);
    return NextResponse.json(
      { message: error.message || "Gagal mencatat review PBJ" },
      { status: 500 }
    );
  }
}
