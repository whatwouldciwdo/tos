"use client";

import { useEffect, useState } from "react";
import {
  X,
  Sparkles,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  Info,
  Loader2,
  RotateCcw,
  Send,
  PencilLine,
  ArrowUpRight,
  Minimize2,
  Maximize2,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import type { TorAnalysisResult, AiFinding } from "@/lib/ai/tor-analyzer";
import type { TabId } from "../types";

interface AiAnalysisModalProps {
  isOpen: boolean;
  isMinimized: boolean;
  analyzing: boolean;
  submitting: boolean;
  error: string | null;
  result: TorAnalysisResult | null;
  onClose: () => void;
  onMinimize: () => void;
  onRestore: () => void;
  onRetry: () => void;
  onRevise: (tabId?: TabId) => void;
  onProceedSubmit: () => void;
}

const CATEGORY_ORDER: AiFinding["category"][] = [
  "Inkonsistensi Data & Angka",
  "Kelengkapan & Anomali",
  "Typo & Penulisan",
  "Kualitas Teknis & Ruang Lingkup",
];

export default function AiAnalysisModal({
  isOpen,
  isMinimized,
  analyzing,
  submitting,
  error,
  result,
  onClose,
  onMinimize,
  onRestore,
  onRetry,
  onRevise,
  onProceedSubmit,
}: AiAnalysisModalProps) {
  // Saat minimized (sticky), user bisa expand/collapse panel ringkas untuk melihat daftar temuan sambil mengedit form
  const [stickyExpanded, setStickyExpanded] = useState(true);

  useEffect(() => {
    if (!isOpen || isMinimized) {
      document.body.style.overflow = "unset";
      return;
    }
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onMinimize();
    };
    document.addEventListener("keydown", handleEsc);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleEsc);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, isMinimized, submitting, onMinimize]);

  if (!isOpen) return null;

  const criticalCount = result?.findings.filter((f) => f.severity === "critical").length || 0;
  const warningCount = result?.findings.filter((f) => f.severity === "warning").length || 0;
  const infoCount = result?.findings.filter((f) => f.severity === "info").length || 0;
  const totalFindings = result?.findings.length || 0;

  const groupedFindings = CATEGORY_ORDER.map((cat) => ({
    category: cat,
    items: (result?.findings || []).filter((f) => f.category === cat),
  })).filter((g) => g.items.length > 0);

  const statusConfig =
    result?.status === "valid"
      ? {
          label: "Siap Disubmit",
          badgeClass: "bg-[#42ff6b]/20 text-[#42ff6b] border-[#42ff6b]/40",
          borderAccent: "border-[#42ff6b]/40",
          icon: <CheckCircle2 className="w-5 h-5 text-[#42ff6b]" />,
        }
      : result?.status === "critical_issues"
      ? {
          label: "Perlu Perbaikan Penting",
          badgeClass: "bg-red-500/20 text-red-300 border-red-500/40",
          borderAccent: "border-red-500/40",
          icon: <AlertCircle className="w-5 h-5 text-red-400" />,
        }
      : {
          label: "Disarankan Revisi",
          badgeClass: "bg-yellow-500/20 text-yellow-300 border-yellow-500/40",
          borderAccent: "border-yellow-500/40",
          icon: <AlertTriangle className="w-5 h-5 text-yellow-400" />,
        };

  // =========================================================================
  // MODE MINIMIZED (STICKY FLOATING WIDGET DI POJOK KANAN BAWAH)
  // =========================================================================
  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-40 w-[380px] max-w-[calc(100vw-2rem)] text-white">
        <div
          className={`neu-card rounded-2xl border ${
            error ? "border-red-500/40" : statusConfig.borderAccent
          } shadow-2xl overflow-hidden flex flex-col`}
        >
          {/* Sticky Header Bar */}
          <div className="px-4 py-3 flex items-center justify-between gap-2 bg-black/30 border-b border-white/10">
            <button
              type="button"
              onClick={() => setStickyExpanded((v) => !v)}
              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
              title={stickyExpanded ? "Lipat daftar temuan" : "Tampilkan daftar temuan"}
            >
              <Sparkles className="w-4 h-4 text-[#42ff6b] shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  Analisa AI {result ? `(${result.score}/100)` : ""}
                </div>
                <div className="text-[10px] text-gray-400 flex items-center gap-1.5">
                  {analyzing ? (
                    <span>Menganalisa...</span>
                  ) : error ? (
                    <span className="text-red-400">Analisa gagal</span>
                  ) : totalFindings === 0 ? (
                    <span className="text-[#42ff6b]">Siap disubmit</span>
                  ) : (
                    <>
                      {criticalCount > 0 && (
                        <span className="text-red-300 font-medium">{criticalCount} Kritis</span>
                      )}
                      {warningCount > 0 && (
                        <span className="text-yellow-300 font-medium">{warningCount} Peringatan</span>
                      )}
                      {infoCount > 0 && (
                        <span className="text-blue-300">{infoCount} Info</span>
                      )}
                    </>
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setStickyExpanded((v) => !v)}
                className="p-1.5 rounded-lg neu-btn text-gray-300 hover:text-white cursor-pointer"
                title={stickyExpanded ? "Perkecil" : "Lihat daftar temuan"}
              >
                {stickyExpanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronUp className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={onRestore}
                className="p-1.5 rounded-lg neu-btn text-[#42ff6b] hover:text-white cursor-pointer"
                title="Buka tampilan penuh"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="p-1.5 rounded-lg neu-btn text-gray-400 hover:text-red-300 disabled:opacity-40 cursor-pointer"
                title="Tutup panel analisa"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Sticky Expanded Checklist */}
          {stickyExpanded && (
            <>
              <div className="p-3 overflow-y-auto max-h-[45vh] space-y-2 bg-[#1c1c1c]/95">
                {analyzing ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs text-gray-300">
                    <Loader2 className="w-4 h-4 animate-spin text-[#42ff6b]" />
                    <span>Sedang menganalisa ulang...</span>
                  </div>
                ) : error ? (
                  <p className="text-xs text-red-300 leading-relaxed p-1">{error}</p>
                ) : result && result.findings.length > 0 ? (
                  result.findings.map((item, idx) => {
                    const dotColor =
                      item.severity === "critical"
                        ? "bg-red-400"
                        : item.severity === "warning"
                        ? "bg-yellow-400"
                        : "bg-blue-400";
                    return (
                      <div
                        key={`sticky-finding-${idx}`}
                        className="neu-inset-sm p-2.5 rounded-xl border border-white/5 space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
                            <span className="text-xs font-semibold text-white leading-snug">
                              {item.title}
                            </span>
                          </div>
                          {item.tabId && (
                            <button
                              type="button"
                              onClick={() => onRevise(item.tabId)}
                              className="px-2 py-0.5 rounded-md bg-white/5 hover:bg-[#42ff6b]/20 text-[10px] text-[#42ff6b] shrink-0 flex items-center gap-0.5 cursor-pointer"
                              title={`Lompat ke ${item.tabLabel || item.tabId}`}
                            >
                              <span>{item.tabLabel?.replace(/^Tab \d+:\s*/, "") || item.tabId}</span>
                              <ArrowUpRight className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                        <p className="text-[11px] text-gray-300 leading-relaxed pl-4">
                          {item.detail}
                        </p>
                        {item.suggestion && (
                          <p className="text-[11px] text-[#42ff6b]/85 leading-relaxed pl-4">
                            <strong>Saran:</strong> {item.suggestion}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-4 text-center text-xs text-[#42ff6b]">
                    Tidak ada temuan. Dokumen siap disubmit!
                  </div>
                )}
              </div>

              {/* Sticky Footer Actions */}
              <div className="px-3 py-2.5 border-t border-white/10 bg-black/30 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={analyzing || submitting}
                  className="neu-btn px-2.5 py-1.5 text-[11px] text-gray-200 hover:text-white flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Analisa Ulang
                </button>

                <button
                  type="button"
                  onClick={onProceedSubmit}
                  disabled={analyzing || submitting}
                  className="neu-btn-accent px-3.5 py-1.5 text-[11px] font-semibold flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" />
                  )}
                  {submitting ? "Mengirim..." : "Langsung Submit"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // MODE MODAL PENUH
  // =========================================================================
  return (
    <div className="neu-modal fixed inset-0 z-50 flex items-center justify-center p-4 text-white">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={() => {
          if (!submitting) onMinimize();
        }}
      />

      {/* Modal Card */}
      <div
        className="relative neu-card max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-white/10"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl neu-inset-sm flex items-center justify-center text-[#42ff6b]">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-white">
                Analisa Validasi AI Sebelum Submit
              </h2>
              <p className="text-xs text-gray-400">
                Pemeriksaan otomatis Tab 1–6 (konsistensi angka, kelengkapan, dan typo)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!analyzing && (
              <button
                type="button"
                onClick={onMinimize}
                disabled={submitting}
                className="p-1.5 rounded-lg neu-btn text-gray-300 hover:text-[#42ff6b] disabled:opacity-40 cursor-pointer"
                title="Minimize ke panel sticky sambil revisi"
                aria-label="Minimize modal"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="p-1.5 rounded-lg neu-btn text-gray-400 hover:text-white disabled:opacity-40 cursor-pointer"
              title="Tutup"
              aria-label="Tutup modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Loading State */}
          {analyzing && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-4">
              <div className="relative">
                <Loader2 className="w-12 h-12 animate-spin text-[#42ff6b]" />
                <Sparkles className="w-5 h-5 text-[#42ff6b] absolute -top-1 -right-1 animate-pulse" />
              </div>
              <div className="space-y-1.5 max-w-md">
                <h3 className="text-base font-semibold text-white">
                  AI sedang menganalisa dokumen TOR Anda...
                </h3>
                <p className="text-xs text-gray-400 leading-relaxed">
                  Memeriksa konsistensi RAB & PPN, periode jadwal pelaksanaan, kelengkapan
                  lembar pengesahan & lampiran, serta typo penulisan di Tab 1–6.
                </p>
              </div>
            </div>
          )}

          {/* Error State */}
          {!analyzing && error && (
            <div className="neu-inset-sm p-5 border border-red-500/30 rounded-xl space-y-3">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-6 h-6 text-red-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-red-300">
                    Analisa AI Tidak Dapat Dijalankan
                  </h3>
                  <p className="text-xs text-gray-300 leading-relaxed">{error}</p>
                  <p className="text-[11px] text-gray-400 pt-1">
                    Anda tetap dapat mengulangi analisa, kembali merevisi dokumen, atau langsung
                    melanjutkan submit tanpa analisa AI.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Result State */}
          {!analyzing && !error && result && (
            <>
              {/* Executive Summary */}
              <div className="neu-inset-sm p-5 rounded-xl space-y-3 border border-white/5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    {statusConfig.icon}
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusConfig.badgeClass}`}
                    >
                      {statusConfig.label}
                    </span>
                    <span className="text-xs text-gray-400">
                      Skor Kesiapan:{" "}
                      <strong className="text-white font-semibold">{result.score}/100</strong>
                    </span>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-white/5 text-[11px] font-mono text-gray-300 uppercase">
                    {result.provider} • {result.model}
                  </span>
                </div>

                <p className="text-sm text-gray-200 leading-relaxed">{result.summary}</p>

                {/* Severity Counters */}
                <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-300 border border-red-500/25">
                    Kritis: <strong>{criticalCount}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-yellow-500/15 text-yellow-300 border border-yellow-500/25">
                    Peringatan: <strong>{warningCount}</strong>
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-blue-500/15 text-blue-300 border border-blue-500/25">
                    Catatan: <strong>{infoCount}</strong>
                  </span>
                </div>
              </div>

              {/* Findings List */}
              {groupedFindings.length === 0 ? (
                <div className="neu-inset-sm p-6 rounded-xl text-center space-y-2 border border-[#42ff6b]/20">
                  <CheckCircle2 className="w-10 h-10 text-[#42ff6b] mx-auto" />
                  <h3 className="text-sm font-semibold text-white">
                    Tidak Ditemukan Kesalahan atau Inkonsistensi
                  </h3>
                  <p className="text-xs text-gray-400">
                    Dokumen TOR Anda terlihat konsisten dan siap untuk disubmit ke tahap approval.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-white tracking-wide uppercase">
                    Temuan Utama & Analisis Validasi
                  </h3>

                  {groupedFindings.map((group, gIdx) => (
                    <div key={group.category} className="space-y-2.5">
                      <h4 className="text-sm font-semibold text-[#42ff6b]">
                        {gIdx + 1}. {group.category}
                      </h4>

                      <div className="space-y-2.5">
                        {group.items.map((item, idx) => {
                          const sevStyle =
                            item.severity === "critical"
                              ? {
                                  border: "border-red-500/30",
                                  badge: "bg-red-500/20 text-red-300",
                                  label: "Kritis",
                                  icon: <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />,
                                }
                              : item.severity === "warning"
                              ? {
                                  border: "border-yellow-500/30",
                                  badge: "bg-yellow-500/20 text-yellow-300",
                                  label: "Peringatan",
                                  icon: <AlertTriangle className="w-4 h-4 text-yellow-400 shrink-0 mt-0.5" />,
                                }
                              : {
                                  border: "border-blue-500/30",
                                  badge: "bg-blue-500/20 text-blue-300",
                                  label: "Info",
                                  icon: <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />,
                                };

                          return (
                            <div
                              key={`${group.category}-${idx}`}
                              className={`neu-inset-sm p-4 rounded-xl border ${sevStyle.border} space-y-2`}
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5">
                                  {sevStyle.icon}
                                  <div className="space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                      <span className="text-sm font-semibold text-white">
                                        {item.title}
                                      </span>
                                      <span
                                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${sevStyle.badge}`}
                                      >
                                        {sevStyle.label}
                                      </span>
                                    </div>
                                    <p className="text-xs text-gray-300 leading-relaxed">
                                      {item.detail}
                                    </p>
                                    {item.suggestion && (
                                      <p className="text-xs text-[#42ff6b]/90 leading-relaxed pt-0.5">
                                        <strong>Saran:</strong> {item.suggestion}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                {item.tabId && (
                                  <button
                                    type="button"
                                    onClick={() => onRevise(item.tabId)}
                                    disabled={submitting}
                                    className="neu-btn px-2.5 py-1.5 text-[11px] text-gray-200 hover:text-[#42ff6b] shrink-0 flex items-center gap-1 cursor-pointer"
                                    title={`Buka ${item.tabLabel || item.tabId} dan minimize panel analisa`}
                                  >
                                    <span>{item.tabLabel || item.tabId}</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-black/20">
          <div>
            {!analyzing && (
              <button
                type="button"
                onClick={onRetry}
                disabled={submitting}
                className="neu-btn px-3.5 py-2 text-xs text-gray-300 hover:text-white flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Analisa Ulang
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onRevise()}
              disabled={submitting}
              className="neu-btn px-4 py-2.5 text-xs font-semibold text-yellow-300 border border-yellow-500/30 hover:text-yellow-200 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <PencilLine className="w-4 h-4" />
              Revisi / Perbaiki Dulu
            </button>

            <button
              type="button"
              onClick={onProceedSubmit}
              disabled={analyzing || submitting}
              className="neu-btn-accent px-5 py-2.5 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              {submitting
                ? "Mengirim..."
                : error
                ? "Tetap Submit Tanpa Analisa"
                : "Langsung Submit"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
