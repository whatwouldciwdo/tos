"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  PlugZap,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Cpu,
  Server,
  KeyRound,
  Sliders,
} from "lucide-react";
import type { AiProvider, ProviderPreset } from "@/lib/ai/config";

interface LoadedSettings {
  isEnabled: boolean;
  provider: AiProvider;
  model: string;
  baseUrl: string;
  temperature: number;
  customInstructions: string;
  hasApiKey: boolean;
  maskedApiKey: string;
  apiKeySource: "database" | "env" | "none";
  updatedAt: string | null;
}

export default function AiSettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);

  const [presets, setPresets] = useState<Record<AiProvider, ProviderPreset> | null>(null);
  const [envAvailability, setEnvAvailability] = useState<Record<AiProvider, boolean>>({
    gemini: false,
    openai: false,
    claude: false,
    local: false,
  });

  const [isEnabled, setIsEnabled] = useState(true);
  const [provider, setProvider] = useState<AiProvider>("gemini");
  const [model, setModel] = useState("gemini-3.5-flash-lite");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [clearApiKey, setClearApiKey] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [temperature, setTemperature] = useState(0.2);
  const [customInstructions, setCustomInstructions] = useState("");

  const [storedMeta, setStoredMeta] = useState<{
    provider: AiProvider;
    hasApiKey: boolean;
    maskedApiKey: string;
    apiKeySource: "database" | "env" | "none";
    updatedAt: string | null;
  }>({
    provider: "gemini",
    hasApiKey: false,
    maskedApiKey: "",
    apiKeySource: "none",
    updatedAt: null,
  });

  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
    latencyMs?: number;
    model?: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch("/api/admin/ai-settings", { cache: "no-store" });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.message || "Gagal memuat pengaturan AI");
        }
        if (!active) return;

        const s: LoadedSettings = data.settings;
        setPresets(data.presets);
        if (data.envAvailability) {
          setEnvAvailability(data.envAvailability);
        }
        setIsEnabled(s.isEnabled);
        setProvider(s.provider);
        setModel(s.model);
        setBaseUrl(s.baseUrl || "");
        setTemperature(s.temperature ?? 0.2);
        setCustomInstructions(s.customInstructions || "");
        setStoredMeta({
          provider: s.provider,
          hasApiKey: s.hasApiKey,
          maskedApiKey: s.maskedApiKey,
          apiKeySource: s.apiKeySource,
          updatedAt: s.updatedAt,
        });
      } catch (err: any) {
        if (active) {
          setFeedback({ type: "error", message: err.message || "Gagal memuat data" });
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectProvider = (nextProvider: AiProvider) => {
    setProvider(nextProvider);
    setTestResult(null);
    setFeedback(null);
    if (presets?.[nextProvider]) {
      setModel(presets[nextProvider].defaultModel);
      setBaseUrl(presets[nextProvider].defaultBaseUrl || "");
    }
    setApiKeyInput("");
    setClearApiKey(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/ai-settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isEnabled,
          provider,
          model: model.trim(),
          apiKey: apiKeyInput.trim() || undefined,
          clearApiKey,
          baseUrl: baseUrl.trim(),
          temperature,
          customInstructions,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan pengaturan AI");
      }

      const s: LoadedSettings = data.settings;
      setStoredMeta({
        provider: s.provider,
        hasApiKey: s.hasApiKey,
        maskedApiKey: s.maskedApiKey,
        apiKeySource: s.apiKeySource,
        updatedAt: s.updatedAt,
      });
      setApiKeyInput("");
      setClearApiKey(false);
      setFeedback({
        type: "success",
        message: data.message || "Pengaturan AI berhasil disimpan.",
      });
    } catch (err: any) {
      setFeedback({
        type: "error",
        message: err.message || "Terjadi kesalahan saat menyimpan pengaturan.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);
    setFeedback(null);

    try {
      const res = await fetch("/api/admin/ai-settings/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          model: model.trim(),
          apiKey: apiKeyInput.trim() || undefined,
          baseUrl: baseUrl.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setTestResult({
          success: false,
          message: data.message || "Koneksi AI gagal.",
        });
        return;
      }

      setTestResult({
        success: true,
        message: data.reply || "Koneksi AI berhasil.",
        latencyMs: data.latencyMs,
        model: data.model,
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err.message || "Gagal menghubungi endpoint pengujian.",
      });
    } finally {
      setTesting(false);
    }
  };

  const activePreset = presets?.[provider];
  const providerList: AiProvider[] = ["gemini", "openai", "claude", "local"];

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] text-[#111827] flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[#6b7280]">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Memuat pengaturan AI...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <header className="hidden lg:flex h-14 px-6 bg-white border-b border-[#e5e7eb] items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-2 text-sm">
          <Link href="/admin" className="text-[#6b7280] hover:text-[#111827]">
            Admin
          </Link>
          <span className="text-[#d1d5db]">/</span>
          <h1 className="font-semibold text-[#111827]">Pengaturan AI</h1>
        </div>
      </header>

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm text-[#4b5563] hover:text-[#111827]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Admin</span>
          </Link>

          <div className="flex items-center gap-3 bg-white border border-[#e5e7eb] rounded-lg px-3.5 py-2">
            <div className="text-xs">
              <div className="font-medium text-[#111827]">Analisa Pre-Submit</div>
              <div className="text-[#6b7280]">
                {isEnabled ? "Aktif" : "Nonaktif"}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              aria-label="Aktifkan analisa AI"
              onClick={() => setIsEnabled((v) => !v)}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                isEnabled ? "bg-[#111827]" : "bg-[#d1d5db]"
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  isEnabled ? "translate-x-4.5" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`px-4 py-3 rounded-lg border flex items-start gap-2.5 text-sm ${
              feedback.type === "success"
                ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d]"
                : "bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.message}</span>
          </div>
        )}

        <form onSubmit={handleSave} className="max-w-4xl space-y-5">
          <section className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#4b5563]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#111827]">Provider AI</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {providerList.map((pid) => {
                const p = presets?.[pid];
                if (!p) return null;
                const selected = provider === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleSelectProvider(pid)}
                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer ${
                      selected
                        ? "border-[#111827] bg-[#f9fafb]"
                        : "border-[#e5e7eb] bg-white hover:bg-[#f9fafb]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-sm text-[#111827]">{p.label}</span>
                      <div className="flex items-center gap-1.5">
                        {pid === "gemini" && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#f3f4f6] text-[#374151]">
                            Default
                          </span>
                        )}
                        {envAvailability[pid] && (
                          <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#eff6ff] text-[#1d4ed8]">
                            ENV
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-[#6b7280] mt-1 leading-relaxed">
                      {p.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#4b5563]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#111827]">
                Model dan Kredensial ({activePreset?.label})
              </h2>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#374151]">
                Nama Model
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={activePreset?.defaultModel || "gemini-3.5-flash-lite"}
                required
                className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
              />
              {activePreset && activePreset.suggestedModels.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-xs text-[#6b7280]">Pilihan:</span>
                  {activePreset.suggestedModels.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModel(m)}
                      className={`px-2 py-1 rounded-md text-xs font-mono border cursor-pointer ${
                        model === m
                          ? "bg-[#111827] text-white border-[#111827]"
                          : "bg-white text-[#374151] border-[#e5e7eb] hover:bg-[#f3f4f6]"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-[#374151]">
                  API Key{" "}
                  {provider === "local" ? (
                    <span className="text-[#6b7280]">(opsional)</span>
                  ) : (
                    <span className="text-[#6b7280]">
                      (fallback env: <code>{activePreset?.envKeyName}</code>)
                    </span>
                  )}
                </label>

                {storedMeta.provider === provider &&
                  storedMeta.apiKeySource === "database" &&
                  !clearApiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        setClearApiKey(true);
                        setApiKeyInput("");
                      }}
                      className="text-xs text-[#dc2626] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Hapus key tersimpan
                    </button>
                  )}
              </div>

              <div className="relative">
                <input
                  type={showApiKey ? "text" : "password"}
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    if (clearApiKey) setClearApiKey(false);
                  }}
                  placeholder={
                    storedMeta.provider === provider && storedMeta.hasApiKey && !clearApiKey
                      ? `Tersimpan (${storedMeta.maskedApiKey}) - kosongkan jika tetap`
                      : provider === "local"
                      ? "Kosongkan jika endpoint lokal tidak memakai API key"
                      : `Masukkan API Key ${activePreset?.label || ""}`
                  }
                  className="w-full h-10 px-3 pr-10 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                  aria-label="Tampilkan API key"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <p className="text-xs text-[#6b7280]">
                {clearApiKey
                  ? "API Key di database akan dihapus saat disimpan."
                  : storedMeta.provider === provider && storedMeta.apiKeySource === "database"
                  ? `Menggunakan API Key database (${storedMeta.maskedApiKey}).`
                  : envAvailability[provider]
                  ? `Tersedia dari environment variable (${activePreset?.envKeyName}).`
                  : provider === "local"
                  ? "Opsional untuk Ollama / LM Studio lokal."
                  : `Belum ada API Key untuk ${activePreset?.label}.`}
              </p>
            </div>

            {(provider === "local" || provider === "openai" || provider === "claude") && (
              <div className="space-y-1.5">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#374151]">
                  <Server className="w-3.5 h-3.5 text-[#6b7280]" aria-hidden="true" />
                  <span>Base URL Endpoint</span>
                </label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={activePreset?.defaultBaseUrl || "http://localhost:11434/v1"}
                  className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
                />
              </div>
            )}
          </section>

          <section className="bg-white border border-[#e5e7eb] rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#4b5563]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#111827]">
                Parameter dan Instruksi Tambahan
              </h2>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-[#374151]">Temperature</label>
                <span className="font-mono font-semibold text-[#111827] tabular-nums">
                  {temperature.toFixed(1)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.1}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-[#111827] cursor-pointer"
              />
              <p className="text-xs text-[#6b7280]">
                Nilai rendah (0.0 sampai 0.3) menghasilkan validasi yang lebih konsisten.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#374151]">
                Instruksi Tambahan Khusus Unit (opsional)
              </label>
              <textarea
                rows={4}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Contoh: pastikan istilah overhaul konsisten, cek PPN 11%, dan syarat K3 tercantum."
                className="w-full px-3 py-2.5 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
              />
            </div>
          </section>

          {testResult && (
            <div
              className={`p-4 rounded-lg border flex items-start gap-2.5 text-sm ${
                testResult.success
                  ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d]"
                  : "bg-[#fef2f2] border-[#fecaca] text-[#b91c1c]"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-medium">
                  {testResult.success
                    ? `Koneksi berhasil (${testResult.model}, ${testResult.latencyMs} ms)`
                    : "Pengujian koneksi gagal"}
                </div>
                <p className="text-xs">{testResult.message}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-[#6b7280] tabular-nums">
              {storedMeta.updatedAt && (
                <span>
                  Terakhir diperbarui: {new Date(storedMeta.updatedAt).toLocaleString("id-ID")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || saving}
                className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlugZap className="w-4 h-4" aria-hidden="true" />
                )}
                {testing ? "Menguji..." : "Uji Koneksi"}
              </button>

              <button
                type="submit"
                disabled={saving || testing}
                className="h-9 px-4 bg-[#111827] text-white hover:bg-[#1f2937] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" aria-hidden="true" />
                )}
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
