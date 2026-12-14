import { AI_PROVIDER_PRESETS, AiProvider } from "./config";

export interface LlmCallOptions {
  provider: AiProvider;
  model: string;
  apiKey?: string;
  baseUrl?: string;
  temperature?: number;
  systemPrompt: string;
  userPrompt: string;
  expectJson?: boolean;
  timeoutMs?: number;
}

export interface LlmCallResult {
  text: string;
  provider: AiProvider;
  model: string;
}

function normalizeErrorMessage(provider: AiProvider, status: number, rawBody: string): string {
  const label = AI_PROVIDER_PRESETS[provider].label;
  let detail = rawBody;
  try {
    const parsed = JSON.parse(rawBody);
    detail =
      parsed?.error?.message ||
      parsed?.message ||
      parsed?.error ||
      rawBody;
  } catch {
    // Keep rawBody when response is not JSON
  }

  if (status === 401 || status === 403) {
    return `API Key ${label} tidak valid atau tidak memiliki izin (${status}). Periksa pengaturan AI di halaman Admin.`;
  }
  if (status === 404) {
    return `Model "${label}" tidak ditemukan (${status}). Periksa nama model di pengaturan AI Admin. Detail: ${String(detail).slice(0, 180)}`;
  }
  if (status === 429) {
    return `Kuota / rate limit ${label} terlampaui (429). Coba lagi beberapa saat lagi atau ganti model/provider.`;
  }
  return `Gagal menghubungi ${label} (HTTP ${status}): ${String(detail).slice(0, 220)}`;
}

export async function callLlm(options: LlmCallOptions): Promise<LlmCallResult> {
  const {
    provider,
    model,
    apiKey = "",
    baseUrl = "",
    temperature = 0.2,
    systemPrompt,
    userPrompt,
    expectJson = false,
    timeoutMs = 60000,
  } = options;

  const preset = AI_PROVIDER_PRESETS[provider];
  if (preset.requiresApiKey && !apiKey.trim()) {
    throw new Error(
      `API Key untuk ${preset.label} belum dikonfigurasi. Silakan isi di Admin → Pengaturan AI atau set ${preset.envKeyName} di .env.`
    );
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (provider === "gemini") {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        model
      )}:generateContent?key=${encodeURIComponent(apiKey.trim())}`;

      const body: Record<string, unknown> = {
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature,
          ...(expectJson ? { responseMimeType: "application/json" } : {}),
        },
      };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const raw = await res.text();
      if (!res.ok) {
        throw new Error(normalizeErrorMessage(provider, res.status, raw));
      }

      const data = JSON.parse(raw);
      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p: { text?: string }) => p.text || "")
          .join("") || "";

      if (!text.trim()) {
        throw new Error("Gemini mengembalikan respons kosong. Coba ulangi analisa.");
      }

      return { text, provider, model };
    }

    if (provider === "claude") {
      const endpoint = `${(baseUrl || "https://api.anthropic.com").replace(/\/+$/, "")}/v1/messages`;

      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey.trim(),
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          temperature,
          system: systemPrompt,
          messages: [{ role: "user", content: userPrompt }],
        }),
        signal: controller.signal,
      });

      const raw = await res.text();
      if (!res.ok) {
        throw new Error(normalizeErrorMessage(provider, res.status, raw));
      }

      const data = JSON.parse(raw);
      const text =
        Array.isArray(data?.content)
          ? data.content
              .filter((c: { type?: string }) => c.type === "text")
              .map((c: { text?: string }) => c.text || "")
              .join("")
          : "";

      if (!text.trim()) {
        throw new Error("Claude mengembalikan respons kosong. Coba ulangi analisa.");
      }

      return { text, provider, model };
    }

    // OpenAI & Local LLM (OpenAI-compatible: Ollama / vLLM / LM Studio)
    const rootUrl = (
      baseUrl ||
      preset.defaultBaseUrl ||
      (provider === "local" ? "http://localhost:11434/v1" : "https://api.openai.com/v1")
    ).replace(/\/+$/, "");

    const endpoint = `${rootUrl}/chat/completions`;
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
    };
    if (apiKey.trim()) {
      headers["Authorization"] = `Bearer ${apiKey.trim()}`;
    }

    const body: Record<string, unknown> = {
      model,
      temperature,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
    };

    if (expectJson && provider === "openai") {
      body.response_format = { type: "json_object" };
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    const raw = await res.text();
    if (!res.ok) {
      throw new Error(normalizeErrorMessage(provider, res.status, raw));
    }

    const data = JSON.parse(raw);
    const text = data?.choices?.[0]?.message?.content || "";
    if (!text.trim()) {
      throw new Error(`${preset.label} mengembalikan respons kosong. Coba ulangi analisa.`);
    }

    return { text, provider, model };
  } catch (err: any) {
    if (err?.name === "AbortError") {
      throw new Error(
        `Waktu analisa ${preset.label} habis (${Math.round(timeoutMs / 1000)} detik). Periksa koneksi atau coba lagi.`
      );
    }
    if (provider === "local" && (err?.cause?.code === "ECONNREFUSED" || String(err?.message).includes("fetch failed"))) {
      throw new Error(
        `Tidak dapat terhubung ke server LLM Lokal di ${baseUrl || preset.defaultBaseUrl}. Pastikan Ollama/vLLM/LM Studio sedang berjalan.`
      );
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
