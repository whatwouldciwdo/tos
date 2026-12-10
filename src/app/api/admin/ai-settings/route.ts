import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import {
  AI_PROVIDER_PRESETS,
  getEffectiveAiSettings,
  getEnvApiKey,
  isValidProvider,
  maskApiKey,
} from "@/lib/ai/config";

async function ensureSuperAdmin() {
  const user = await getCurrentUser();
  if (!user.isSuperAdmin) {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export async function GET() {
  try {
    await ensureSuperAdmin();

    const effective = await getEffectiveAiSettings();
    const dbRow = await prisma.aiSettings.findUnique({ where: { id: 1 } }).catch(() => null);

    return NextResponse.json({
      settings: {
        isEnabled: effective.isEnabled,
        provider: effective.provider,
        model: effective.model,
        baseUrl: effective.baseUrl,
        temperature: effective.temperature,
        customInstructions: effective.customInstructions,
        hasApiKey: Boolean(effective.apiKey),
        maskedApiKey: maskApiKey(effective.apiKey),
        apiKeySource: effective.apiKeySource,
        hasEnvKeyForProvider: Boolean(getEnvApiKey(effective.provider)),
        updatedAt: dbRow?.updatedAt?.toISOString() || null,
      },
      presets: AI_PROVIDER_PRESETS,
      envAvailability: {
        gemini: Boolean(getEnvApiKey("gemini")),
        openai: Boolean(getEnvApiKey("openai")),
        claude: Boolean(getEnvApiKey("claude")),
        local: Boolean(getEnvApiKey("local")),
      },
    });
  } catch (err: any) {
    if (err.message === "FORBIDDEN") {
      return NextResponse.json({ message: "Akses ditolak. Khusus Super Admin." }, { status: 403 });
    }
    if (String(err.message).includes("token") || String(err.message).includes("login")) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("GET /api/admin/ai-settings error:", err);
    return NextResponse.json(
      { message: err.message || "Gagal memuat pengaturan AI" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const user = await ensureSuperAdmin();
    const body = await req.json();

    const provider = String(body.provider || "gemini").toLowerCase();
    if (!isValidProvider(provider)) {
      return NextResponse.json(
        { message: "Provider AI tidak valid. Pilih gemini, openai, claude, atau local." },
        { status: 400 }
      );
    }

    const preset = AI_PROVIDER_PRESETS[provider];
    const model = String(body.model || "").trim() || preset.defaultModel;
    const isEnabled = typeof body.isEnabled === "boolean" ? body.isEnabled : true;
    const baseUrl = typeof body.baseUrl === "string" ? body.baseUrl.trim() : "";
    const customInstructions =
      typeof body.customInstructions === "string" ? body.customInstructions.trim() : "";
    const rawTemp = Number(body.temperature);
    const temperature = Number.isFinite(rawTemp) ? Math.max(0, Math.min(1, rawTemp)) : 0.2;

    const existing = await prisma.aiSettings.findUnique({ where: { id: 1 } }).catch(() => null);

    // Handle API key:
    // - clearApiKey: true => set null
    // - non-empty apiKey string => save new key
    // - empty/undefined apiKey => keep existing key
    let nextApiKey: string | null = existing?.apiKey ?? null;
    if (body.clearApiKey === true) {
      nextApiKey = null;
    } else if (typeof body.apiKey === "string" && body.apiKey.trim().length > 0) {
      nextApiKey = body.apiKey.trim();
    }

    const saved = await prisma.aiSettings.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        isEnabled,
        provider,
        model,
        apiKey: nextApiKey,
        baseUrl: baseUrl || null,
        temperature,
        customInstructions: customInstructions || null,
        updatedByUserId: user.id,
      },
      update: {
        isEnabled,
        provider,
        model,
        apiKey: nextApiKey,
        baseUrl: baseUrl || null,
        temperature,
        customInstructions: customInstructions || null,
        updatedByUserId: user.id,
      },
    });

    const effective = await getEffectiveAiSettings();

    return NextResponse.json({
      message: "Pengaturan AI berhasil disimpan.",
      settings: {
        isEnabled: effective.isEnabled,
        provider: effective.provider,
        model: effective.model,
        baseUrl: effective.baseUrl,
        temperature: effective.temperature,
        customInstructions: effective.customInstructions,
        hasApiKey: Boolean(effective.apiKey),
        maskedApiKey: maskApiKey(effective.apiKey),
        apiKeySource: effective.apiKeySource,
        updatedAt: saved.updatedAt.toISOString(),
      },
    });
  } catch (err: any) {
    if (err.message === "FORBIDDEN") {
      return NextResponse.json({ message: "Akses ditolak. Khusus Super Admin." }, { status: 403 });
    }
    if (String(err.message).includes("token") || String(err.message).includes("login")) {
      return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
    }
    console.error("PUT /api/admin/ai-settings error:", err);
    return NextResponse.json(
      { message: err.message || "Gagal menyimpan pengaturan AI" },
      { status: 500 }
    );
  }
}
