"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Sparkles,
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

  // Form state
  const [isEnabled, setIsEnabled] = useState(true);
  const [provider, setProvider] = useState<AiProvider>("gemini");
  const [model, setModel] = useState("gemini-3.5-flash-lite");
  const [apiKeyInput, setApiKeyInput] = useState("");
  const [clearApiKey, setClearApiKey] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [baseUrl, setBaseUrl] = useState("");
  const [temperature, setTemperature] = useState(0.2);
  const [customInstructions, setCustomInstructions] = useState("");

  // Stored metadata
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

  // Feedback banners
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
        message: data.reply || "Koneksi AI berhasil!",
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
      <div className="min-h-screen neu-bg text-white px-6 py-10 md:px-12 flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-300">
          <Loader2 className="w-5 h-5 animate-spin text-[#42ff6b]" />
          <span>Memuat pengaturan AI...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen neu-bg text-white px-6 py-10 md:px-12">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <header className="neu-card p-6 md:p-7 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 text-xs text-gray-400 hover:text-[#42ff6b] mb-2 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Super Admin Panel
            </Link>
            <h1 className="text-2xl md:text-3xl font-semibold flex items-center gap-2.5">
              <Sparkles className="w-7 h-7 text-[#42ff6b]" />
              Pengaturan AI Analisa TOR
            </h1>
            <p className="text-sm text-gray-300 mt-1">
              Konfigurasi provider AI (Gemini, ChatGPT, Claude, atau LLM Lokal) untuk menganalisa
              kelengkapan, inkonsistensi angka, dan typo pada TOR (Tab 1–6) sebelum disubmit.
            </p>
          </div>

          {/* Master Toggle */}
          <div className="neu-inset-sm px-4 py-3 flex items-center gap-3 shrink-0">
            <div>
              <div className="text-xs font-semibold text-white">Analisa Pre-Submit</div>
              <div className="text-[11px] text-gray-400">
                {isEnabled ? "Aktif saat klik Submit" : "Dinonaktifkan"}
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              onClick={() => setIsEnabled((v) => !v)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                isEnabled ? "bg-[#42ff6b]" : "bg-gray-600"
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-black transition-transform ${
                  isEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </header>

        {/* Feedback Banner */}
        {feedback && (
          <div
            className={`neu-card p-4 border flex items-start gap-3 ${
              feedback.type === "success"
                ? "border-[#42ff6b]/40 text-[#42ff6b]"
                : "border-red-500/40 text-red-400"
            }`}
          >
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            )}
            <p className="text-sm">{feedback.message}</p>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          {/* Provider Selection */}
          <section className="neu-card p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#42ff6b]" />
              <h2 className="text-base font-semibold">1. Pilih Provider AI</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {providerList.map((pid) => {
                const p = presets?.[pid];
                if (!p) return null;
                const selected = provider === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() => handleSelectProvider(pid)}
                    className={`text-left p-4 rounded-xl transition-all cursor-pointer border ${
                      selected
                        ? "neu-inset-sm border-[#42ff6b]/70 bg-[#42ff6b]/5"
                        : "neu-btn border-white/5 hover:border-white/15"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-sm text-white">{p.label}</span>
                      <div className="flex items-center gap-1.5">
                        {pid === "gemini" && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#42ff6b]/20 text-[#42ff6b]">
                            Default
                          </span>
                        )}
                        {envAvailability[pid] && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/20 text-blue-300">
                            ENV Key
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                      {p.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Model & Credentials */}
          <section className="neu-card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[#42ff6b]" />
              <h2 className="text-base font-semibold">
                2. Model & Kredensial ({activePreset?.label})
              </h2>
            </div>

            {/* Model */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-300">
                Nama Model
              </label>
              <input
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={activePreset?.defaultModel || "gemini-3.5-flash-lite"}
                required
                className="w-full px-4 py-2.5 rounded-xl neu-inset-sm bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#42ff6b]"
              />
              {activePreset && activePreset.suggestedModels.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-[11px] text-gray-400">Rekomendasi:</span>
                  {activePreset.suggestedModels.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setModel(m)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono transition cursor-pointer ${
                        model === m
                          ? "bg-[#42ff6b] text-black font-semibold"
                          : "neu-btn text-gray-300 hover:text-white"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* API Key */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-medium text-gray-300">
                  API Key{" "}
                  {provider === "local" ? (
                    <span className="text-gray-500">(Opsional untuk LLM Lokal)</span>
                  ) : (
                    <span className="text-gray-400">
                      (Fallback env: <code className="text-[#42ff6b]">{activePreset?.envKeyName}</code>)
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
                      className="text-[11px] text-red-400 hover:text-red-300 flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      Hapus API Key tersimpan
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
                      ? `Tersimpan (${storedMeta.maskedApiKey}) — kosongkan jika tidak ingin mengubah`
                      : provider === "local"
                      ? "Kosongkan jika Ollama/vLLM lokal tidak memakai API key"
                      : `Masukkan API Key ${activePreset?.label || ""}`
                  }
                  className="w-full px-4 py-2.5 pr-11 rounded-xl neu-inset-sm bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#42ff6b]"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white cursor-pointer"
                  aria-label="Toggle API key visibility"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              <div className="text-[11px] text-gray-400">
                {clearApiKey ? (
                  <span className="text-yellow-400">
                    API Key di database akan dihapus saat disimpan.
                  </span>
                ) : storedMeta.provider === provider && storedMeta.apiKeySource === "database" ? (
                  <span className="text-[#42ff6b]">
                    Status: Menggunakan API Key tersimpan di database ({storedMeta.maskedApiKey}).
                  </span>
                ) : envAvailability[provider] ? (
                  <span className="text-blue-300">
                    Status: Tersedia API Key dari environment variable ({activePreset?.envKeyName}).
                  </span>
                ) : provider === "local" ? (
                  <span>Status: Tidak wajib untuk Ollama / LM Studio lokal.</span>
                ) : (
                  <span className="text-yellow-400">
                    Status: Belum ada API Key untuk {activePreset?.label}. Masukkan API Key agar analisa dapat berjalan.
                  </span>
                )}
              </div>
            </div>

            {/* Base URL (Local LLM or Custom OpenAI-compatible) */}
            {(provider === "local" || provider === "openai" || provider === "claude") && (
              <div className="space-y-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-gray-300">
                  <Server className="w-3.5 h-3.5 text-gray-400" />
                  Base URL Endpoint{" "}
                  {provider === "local" ? (
                    <span className="text-[#42ff6b]">(Wajib untuk LLM Lokal)</span>
                  ) : (
                    <span className="text-gray-500">(Opsional — default resmi)</span>
                  )}
                </label>
                <input
                  type="url"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  placeholder={activePreset?.defaultBaseUrl || "http://localhost:11434/v1"}
                  className="w-full px-4 py-2.5 rounded-xl neu-inset-sm bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#42ff6b]"
                />
                {provider === "local" && (
                  <p className="text-[11px] text-gray-400">
                    Contoh: <code className="text-gray-300">http://localhost:11434/v1</code> (Ollama),{" "}
                    <code className="text-gray-300">http://localhost:1234/v1</code> (LM Studio), atau IP server GPU internal PLN.
                  </p>
                )}
              </div>
            )}
          </section>

          {/* Advanced Tuning */}
          <section className="neu-card p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#42ff6b]" />
              <h2 className="text-base font-semibold">3. Parameter & Aturan Validasi Tambahan</h2>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-gray-300">
                  Temperature (Tingkat Ketelitian)
                </label>
                <span className="font-mono text-[#42ff6b] font-semibold">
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
                className="w-full accent-[#42ff6b] cursor-pointer"
              />
              <p className="text-[11px] text-gray-400">
                Nilai rendah (0.0–0.3) direkomendasikan agar analisa lebih faktual, konsisten, dan tidak berhalusinasi.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-gray-300">
                Instruksi Validasi Tambahan Khusus Unit / Perusahaan (Opsional)
              </label>
              <textarea
                rows={4}
                value={customInstructions}
                onChange={(e) => setCustomInstructions(e.target.value)}
                placeholder="Contoh: Pastikan istilah overhaul konsisten (OH MI+), cek PPN 11%, dan pastikan syarat K3 / CSMS tercantum pada persyaratan penyedia."
                className="w-full px-4 py-3 rounded-xl neu-inset-sm bg-transparent text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-[#42ff6b]"
              />
            </div>
          </section>

          {/* Test Connection Result */}
          {testResult && (
            <div
              className={`neu-card p-4 border flex items-start gap-3 ${
                testResult.success
                  ? "border-[#42ff6b]/40 bg-[#42ff6b]/5"
                  : "border-red-500/40 bg-red-500/5"
              }`}
            >
              {testResult.success ? (
                <CheckCircle2 className="w-5 h-5 text-[#42ff6b] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              )}
              <div className="text-sm space-y-1">
                <div className="font-semibold text-white">
                  {testResult.success
                    ? `Koneksi Berhasil (${testResult.model} • ${testResult.latencyMs} ms)`
                    : "Pengujian Koneksi Gagal"}
                </div>
                <p className="text-xs text-gray-300">{testResult.message}</p>
              </div>
            </div>
          )}

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div className="text-xs text-gray-400">
              {storedMeta.updatedAt && (
                <span>
                  Terakhir diperbarui:{" "}
                  {new Date(storedMeta.updatedAt).toLocaleString("id-ID")}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleTestConnection}
                disabled={testing || saving}
                className="neu-btn px-4 py-2.5 text-xs font-semibold text-blue-300 hover:text-blue-200 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {testing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PlugZap className="w-4 h-4" />
                )}
                {testing ? "Menguji Koneksi..." : "Uji Koneksi AI"}
              </button>

              <button
                type="submit"
                disabled={saving || testing}
                className="neu-btn-accent px-5 py-2.5 text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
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
