import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import {
  AI_PROVIDER_PRESETS,
  getEffectiveAiSettings,
  getEnvApiKey,
  isValidProvider,
} from "@/lib/ai/config";
import { callLlm } from "@/lib/ai/providers";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user.isSuperAdmin) {
      return NextResponse.json({ message: "Akses ditolak. Khusus Super Admin." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const current = await getEffectiveAiSettings();

    const provider =
      body.provider && isValidProvider(String(body.provider).toLowerCase())
        ? (String(body.provider).toLowerCase() as typeof current.provider)
        : current.provider;

    const preset = AI_PROVIDER_PRESETS[provider];
    const model = String(body.model || "").trim() || (provider === current.provider ? current.model : preset.defaultModel);
    const baseUrl =
      typeof body.baseUrl === "string" && body.baseUrl.trim()
        ? body.baseUrl.trim()
        : provider === current.provider
        ? current.baseUrl
        : preset.defaultBaseUrl || "";

    // Priority: typed API key in form -> stored DB key (if same provider) -> env key
    const typedKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const apiKey =
      typedKey ||
      (provider === current.provider && current.apiKeySource === "database" ? current.apiKey : "") ||
      getEnvApiKey(provider);

    const startTime = Date.now();
    const res = await callLlm({
      provider,
      model,
      apiKey,
      baseUrl,
      temperature: 0,
      systemPrompt: "Anda adalah asisten pengujian koneksi. Jawab sangat singkat dalam Bahasa Indonesia.",
      userPrompt: 'Balas dengan satu kalimat singkat: "Koneksi AI berhasil dan siap menganalisa dokumen TOR."',
      expectJson: false,
      timeoutMs: 25000,
    });
    const latencyMs = Date.now() - startTime;

    return NextResponse.json({
      success: true,
      provider: res.provider,
      model: res.model,
      latencyMs,
      reply: res.text.trim(),
    });
  } catch (err: any) {
    console.error("POST /api/admin/ai-settings/test error:", err);
    return NextResponse.json(
      {
        success: false,
        message: err.message || "Gagal menguji koneksi AI",
      },
      { status: 400 }
    );
  }
}
