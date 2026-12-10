import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { getEffectiveAiSettings } from "@/lib/ai/config";
import { analyzeTorDocument } from "@/lib/ai/tor-analyzer";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// POST /api/tor/[id]/analyze - Analisa dokumen TOR (Tab 1-6) sebelum submit
export async function POST(_req: NextRequest, context: RouteContext) {
  try {
    const user = await getCurrentUser();
    const { id } = await context.params;
    const torId = parseInt(id, 10);

    if (Number.isNaN(torId)) {
      return NextResponse.json({ message: "ID TOR tidak valid" }, { status: 400 });
    }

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
      return NextResponse.json({ message: "Dokumen TOR tidak ditemukan" }, { status: 404 });
    }

    // Only creator or super admin can run pre-submit analysis
    if (tor.creatorUserId !== user.id && !user.isSuperAdmin) {
      return NextResponse.json({ message: "Forbidden" }, { status: 403 });
    }

    const settings = await getEffectiveAiSettings();
    if (!settings.isEnabled) {
      return NextResponse.json({
        enabled: false,
        skipped: true,
        message: "Analisa AI sebelum submit sedang dinonaktifkan oleh Admin.",
      });
    }

    const analysis = await analyzeTorDocument(tor);

    return NextResponse.json({
      enabled: true,
      skipped: false,
      analysis,
    });
  } catch (err: any) {
    console.error("POST /api/tor/[id]/analyze error:", err);
    if (String(err.message).includes("token") || String(err.message).includes("login")) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    return NextResponse.json(
      {
        message: err.message || "Gagal melakukan analisa AI terhadap dokumen TOR",
      },
      { status: 500 }
    );
  }
}
