"use client";

import { useEffect, useState } from "react";
import {
  X,
  FileSearch,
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
          label: "Siap Diajukan",
          badgeClass: "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]",
          icon: <CheckCircle2 className="w-4 h-4 text-[#16a34a]" />,
        }
      : result?.status === "critical_issues"
      ? {
          label: "Perlu Perbaikan Penting",
          badgeClass: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
          icon: <AlertCircle className="w-4 h-4 text-[#dc2626]" />,
        }
      : {
          label: "Disarankan Revisi",
          badgeClass: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
          icon: <AlertTriangle className="w-4 h-4 text-[#d97706]" />,
        };

  if (isMinimized) {
    return (
      <div className="fixed bottom-5 right-5 z-40 w-[380px] max-w-[calc(100vw-2rem)] text-[#111827]">
        <div className="bg-white rounded-xl border border-[#e5e7eb] shadow-lg overflow-hidden flex flex-col">
          <div className="px-4 py-3 flex items-center justify-between gap-2 bg-[#f9fafb] border-b border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setStickyExpanded((v) => !v)}
              className="flex items-center gap-2 text-left min-w-0 flex-1 cursor-pointer"
              title={stickyExpanded ? "Lipat daftar temuan" : "Tampilkan daftar temuan"}
            >
              <FileSearch className="w-4 h-4 text-[#374151] shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#111827] truncate tabular-nums">
                  Hasil Analisa {result ? `(${result.score}/100)` : ""}
                </div>
                <div className="text-xs text-[#6b7280] flex items-center gap-2 tabular-nums">
                  {analyzing ? (
                    <span>Menganalisa...</span>
                  ) : error ? (
                    <span className="text-[#dc2626]">Analisa gagal</span>
                  ) : totalFindings === 0 ? (
                    <span className="text-[#15803d]">Siap diajukan</span>
                  ) : (
                    <>
                      {criticalCount > 0 && (
                        <span className="text-[#b91c1c] font-medium">
                          {criticalCount} kritis
                        </span>
                      )}
                      {warningCount > 0 && (
                        <span className="text-[#b45309] font-medium">
                          {warningCount} peringatan
                        </span>
                      )}
                      {infoCount > 0 && <span>{infoCount} catatan</span>}
                    </>
                  )}
                </div>
              </div>
            </button>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setStickyExpanded((v) => !v)}
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#e5e7eb] hover:text-[#111827] cursor-pointer"
                aria-label={stickyExpanded ? "Lipat panel" : "Buka panel"}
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
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#e5e7eb] hover:text-[#111827] cursor-pointer"
                aria-label="Perbesar panel analisa"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="w-7 h-7 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#fee2e2] hover:text-[#dc2626] disabled:opacity-40 cursor-pointer"
                aria-label="Tutup panel analisa"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {stickyExpanded && (
            <>
              <div className="p-3 overflow-y-auto max-h-[45vh] space-y-2 bg-white">
                {analyzing ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs text-[#6b7280]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menganalisa ulang dokumen...</span>
                  </div>
                ) : error ? (
                  <p className="text-xs text-[#b91c1c] leading-relaxed p-1">{error}</p>
                ) : result && result.findings.length > 0 ? (
                  result.findings.map((item, idx) => {
                    const dotColor =
                      item.severity === "critical"
                        ? "bg-[#dc2626]"
                        : item.severity === "warning"
                        ? "bg-[#d97706]"
                        : "bg-[#2563eb]";
                    return (
                      <div
                        key={`sticky-finding-${idx}`}
                        className="p-3 rounded-lg bg-[#f9fafb] border border-[#e5e7eb] space-y-1"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <span
                              className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${dotColor}`}
                              aria-hidden="true"
                            />
                            <span className="text-xs font-medium text-[#111827] leading-snug">
                              {item.title}
                            </span>
                          </div>
                          {item.tabId && (
                            <button
                              type="button"
                              onClick={() => onRevise(item.tabId)}
                              className="px-2 py-0.5 rounded bg-white border border-[#e5e7eb] hover:bg-[#f3f4f6] text-xs text-[#374151] shrink-0 flex items-center gap-0.5 cursor-pointer"
                            >
                              <span>
                                {item.tabLabel?.replace(/^Tab \d+:\s*/, "") || item.tabId}
                              </span>
                              <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-[#4b5563] leading-relaxed pl-4">
                          {item.detail}
                        </p>
                        {item.suggestion && (
                          <p className="text-xs text-[#15803d] leading-relaxed pl-4">
                            Saran: {item.suggestion}
                          </p>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="py-4 text-center text-xs text-[#15803d]">
                    Tidak ada temuan. Dokumen siap diajukan.
                  </div>
                )}
              </div>

              <div className="px-3 py-2.5 border-t border-[#e5e7eb] bg-[#f9fafb] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={onRetry}
                  disabled={analyzing || submitting}
                  className="h-8 px-2.5 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  Analisa Ulang
                </button>

                <button
                  type="button"
                  onClick={onProceedSubmit}
                  disabled={analyzing || submitting}
                  className="h-8 px-3 bg-[#111827] text-white hover:bg-[#1f2937] rounded-lg text-xs font-medium inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-3 h-3" aria-hidden="true" />
                  )}
                  {submitting ? "Mengirim..." : "Langsung Ajukan"}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 text-[#111827]"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => {
          if (!submitting) onMinimize();
        }}
        aria-hidden="true"
      />

      <div
        className="relative bg-white max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden rounded-xl border border-[#e5e7eb] shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#f3f4f6] flex items-center justify-center text-[#111827]">
              <FileSearch className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#111827]">
                Hasil Analisa Dokumen TOR
              </h2>
              <p className="text-xs text-[#6b7280]">
                Pemeriksaan Tab 1 sampai Tab 6 sebelum pengajuan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {!analyzing && (
              <button
                type="button"
                onClick={onMinimize}
                disabled={submitting}
                className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] disabled:opacity-40 cursor-pointer"
                title="Perkecil ke pojok kanan bawah saat revisi"
                aria-label="Perkecil panel analisa"
              >
                <Minimize2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] disabled:opacity-40 cursor-pointer"
              aria-label="Tutup modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {analyzing && (
            <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
              <Loader2 className="w-8 h-8 animate-spin text-[#111827]" />
              <div className="space-y-1 max-w-md">
                <h3 className="text-sm font-semibold text-[#111827]">
                  Menganalisa dokumen TOR...
                </h3>
                <p className="text-xs text-[#6b7280] leading-relaxed">
                  Memeriksa konsistensi angka RAB, jadwal pelaksanaan, kelengkapan pengesahan dan lampiran, serta salah ketik.
                </p>
              </div>
            </div>
          )}

          {!analyzing && error && (
            <div className="p-4 bg-[#fef2f2] border border-[#fecaca] rounded-lg flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#dc2626] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-[#991b1b]">
                  Analisa tidak dapat dijalankan
                </h3>
                <p className="text-xs text-[#b91c1c] leading-relaxed">{error}</p>
                <p className="text-xs text-[#6b7280] pt-1">
                  Anda tetap bisa mencoba ulang, kembali merevisi dokumen, atau langsung mengajukan tanpa analisa.
                </p>
              </div>
            </div>
          )}

          {!analyzing && !error && result && (
            <>
              <div className="p-4 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {statusConfig.icon}
                    <span
                      className={`px-2 py-0.5 rounded-md text-xs font-medium border ${statusConfig.badgeClass}`}
                    >
                      {statusConfig.label}
                    </span>
                    <span className="text-xs text-[#6b7280] tabular-nums">
                      Skor:{" "}
                      <strong className="text-[#111827] font-semibold">
                        {result.score}/100
                      </strong>
                    </span>
                  </div>

                  <span className="text-xs font-mono text-[#6b7280] uppercase">
                    {result.provider} / {result.model}
                  </span>
                </div>

                <p className="text-sm text-[#374151] leading-relaxed">{result.summary}</p>

                <div className="flex flex-wrap items-center gap-3 text-xs tabular-nums">
                  <span className="text-[#b91c1c]">
                    Kritis: <strong>{criticalCount}</strong>
                  </span>
                  <span className="text-[#b45309]">
                    Peringatan: <strong>{warningCount}</strong>
                  </span>
                  <span className="text-[#4b5563]">
                    Catatan: <strong>{infoCount}</strong>
                  </span>
                </div>
              </div>

              {groupedFindings.length === 0 ? (
                <div className="p-6 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-center space-y-1.5">
                  <CheckCircle2 className="w-8 h-8 text-[#16a34a] mx-auto" />
                  <h3 className="text-sm font-semibold text-[#15803d]">
                    Tidak ditemukan kesalahan atau inkonsistensi
                  </h3>
                  <p className="text-xs text-[#166534]">
                    Dokumen TOR siap diajukan ke tahap persetujuan.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-[#111827]">
                    Temuan Validasi
                  </h3>

                  {groupedFindings.map((group, gIdx) => (
                    <div key={group.category} className="space-y-2">
                      <h4 className="text-xs font-semibold text-[#4b5563]">
                        {gIdx + 1}. {group.category}
                      </h4>

                      <div className="divide-y divide-[#e5e7eb] border border-[#e5e7eb] rounded-lg overflow-hidden bg-white">
                        {group.items.map((item, idx) => {
                          const sev =
                            item.severity === "critical"
                              ? {
                                  badge: "bg-[#fef2f2] text-[#b91c1c]",
                                  label: "Kritis",
                                  icon: <AlertCircle className="w-4 h-4 text-[#dc2626] shrink-0 mt-0.5" />,
                                }
                              : item.severity === "warning"
                              ? {
                                  badge: "bg-[#fffbeb] text-[#b45309]",
                                  label: "Peringatan",
                                  icon: <AlertTriangle className="w-4 h-4 text-[#d97706] shrink-0 mt-0.5" />,
                                }
                              : {
                                  badge: "bg-[#eff6ff] text-[#1d4ed8]",
                                  label: "Catatan",
                                  icon: <Info className="w-4 h-4 text-[#2563eb] shrink-0 mt-0.5" />,
                                };

                          return (
                            <div
                              key={`${group.category}-${idx}`}
                              className="p-3.5 hover:bg-[#f9fafb] transition-colors flex items-start justify-between gap-3"
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                {sev.icon}
                                <div className="space-y-1 min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-sm font-medium text-[#111827]">
                                      {item.title}
                                    </span>
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-xs font-medium ${sev.badge}`}
                                    >
                                      {sev.label}
                                    </span>
                                  </div>
                                  <p className="text-xs text-[#4b5563] leading-relaxed">
                                    {item.detail}
                                  </p>
                                  {item.suggestion && (
                                    <p className="text-xs text-[#15803d] leading-relaxed">
                                      Saran: {item.suggestion}
                                    </p>
                                  )}
                                </div>
                              </div>

                              {item.tabId && (
                                <button
                                  type="button"
                                  onClick={() => onRevise(item.tabId)}
                                  disabled={submitting}
                                  className="h-7 px-2.5 bg-white border border-[#e5e7eb] rounded-md text-xs text-[#374151] hover:bg-[#f3f4f6] shrink-0 inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <span>{item.tabLabel || item.tabId}</span>
                                  <ArrowUpRight className="w-3 h-3" aria-hidden="true" />
                                </button>
                              )}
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

        <div className="px-5 py-3.5 border-t border-[#e5e7eb] bg-[#f9fafb] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div>
            {!analyzing && (
              <button
                type="button"
                onClick={onRetry}
                disabled={submitting}
                className="h-9 px-3 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Analisa Ulang
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onRevise()}
              disabled={submitting}
              className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <PencilLine className="w-4 h-4" aria-hidden="true" />
              Revisi Dulu
            </button>

            <button
              type="button"
              onClick={onProceedSubmit}
              disabled={analyzing || submitting}
              className="h-9 px-4 bg-[#111827] text-white hover:bg-[#1f2937] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              {submitting
                ? "Mengirim..."
                : error
                ? "Ajukan Tanpa Analisa"
                : "Langsung Ajukan"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
