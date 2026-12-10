import { prisma } from "@/lib/prisma";

export type AiProvider = "gemini" | "openai" | "claude" | "local";

export interface ProviderPreset {
  id: AiProvider;
  label: string;
  description: string;
  defaultModel: string;
  suggestedModels: string[];
  requiresApiKey: boolean;
  defaultBaseUrl?: string;
  envKeyName: string;
}

export const AI_PROVIDER_PRESETS: Record<AiProvider, ProviderPreset> = {
  gemini: {
    id: "gemini",
    label: "Google Gemini",
    description: "Cepat, biaya rendah, konteks panjang. Cocok untuk analisa dokumen TOR menyeluruh.",
    defaultModel: "gemini-3.5-flash-lite",
    suggestedModels: [
      "gemini-3.5-flash-lite",
      "gemini-3.5-flash",
      "gemini-3.5-pro",
      "gemini-2.5-flash",
    ],
    requiresApiKey: true,
    envKeyName: "GEMINI_API_KEY",
  },
  openai: {
    id: "openai",
    label: "OpenAI (ChatGPT)",
    description: "Stabil dan sangat baik untuk output validasi terstruktur.",
    defaultModel: "gpt-4o-mini",
    suggestedModels: ["gpt-4o-mini", "gpt-4o", "gpt-4.1-mini", "gpt-4.1"],
    requiresApiKey: true,
    defaultBaseUrl: "https://api.openai.com/v1",
    envKeyName: "OPENAI_API_KEY",
  },
  claude: {
    id: "claude",
    label: "Anthropic Claude",
    description: "Sangat teliti menemukan inkonsistensi teks dan anomali dokumen panjang.",
    defaultModel: "claude-sonnet-4-20250514",
    suggestedModels: [
      "claude-sonnet-4-20250514",
      "claude-3-7-sonnet-latest",
      "claude-3-5-haiku-latest",
    ],
    requiresApiKey: true,
    envKeyName: "ANTHROPIC_API_KEY",
  },
  local: {
    id: "local",
    label: "LLM Lokal (Ollama / vLLM / LM Studio)",
    description: "Berjalan 100% di server internal (OpenAI-compatible API). Data TOR tidak keluar ke cloud.",
    defaultModel: "qwen2.5:14b",
    suggestedModels: ["qwen2.5:14b", "llama3.1:8b", "gemma3:12b", "mistral:7b"],
    requiresApiKey: false,
    defaultBaseUrl: "http://localhost:11434/v1",
    envKeyName: "LOCAL_LLM_API_KEY",
  },
};

export interface EffectiveAiSettings {
  isEnabled: boolean;
  provider: AiProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
  temperature: number;
  customInstructions: string;
  apiKeySource: "database" | "env" | "none";
}

export function isValidProvider(value: string): value is AiProvider {
  return value === "gemini" || value === "openai" || value === "claude" || value === "local";
}

export function maskApiKey(key?: string | null): string {
  if (!key) return "";
  const trimmed = key.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••••••${trimmed.slice(-4)}`;
}

export function getEnvApiKey(provider: AiProvider): string {
  const envName = AI_PROVIDER_PRESETS[provider].envKeyName;
  return (process.env[envName] || "").trim();
}

export async function getEffectiveAiSettings(): Promise<EffectiveAiSettings> {
  let row: {
    isEnabled: boolean;
    provider: string;
    model: string;
    apiKey: string | null;
    baseUrl: string | null;
    temperature: number;
    customInstructions: string | null;
  } | null = null;

  try {
    row = await prisma.aiSettings.findUnique({ where: { id: 1 } });
  } catch (err) {
    console.warn("AiSettings table not ready, using default settings:", err);
  }

  const provider: AiProvider =
    row?.provider && isValidProvider(row.provider) ? row.provider : "gemini";
  const preset = AI_PROVIDER_PRESETS[provider];

  const dbKey = (row?.apiKey || "").trim();
  const envKey = getEnvApiKey(provider);
  const apiKey = dbKey || envKey;
  const apiKeySource = dbKey ? "database" : envKey ? "env" : "none";

  const baseUrl =
    (row?.baseUrl || "").trim() ||
    (provider === "local" ? (process.env.LOCAL_LLM_BASE_URL || preset.defaultBaseUrl || "") : preset.defaultBaseUrl || "");

  return {
    isEnabled: row ? row.isEnabled : true,
    provider,
    model: (row?.model || "").trim() || preset.defaultModel,
    apiKey,
    baseUrl,
    temperature: typeof row?.temperature === "number" ? row.temperature : 0.2,
    customInstructions: (row?.customInstructions || "").trim(),
    apiKeySource,
  };
}
