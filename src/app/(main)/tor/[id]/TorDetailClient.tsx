"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Send,
  Download,
  MessageSquarePlus,
  ClipboardCheck,
  Link2,
  Check,
  ExternalLink,
} from "lucide-react";
import { ConfirmModal } from "@/components/Modal";
import { useConfirmModal } from "@/hooks/useModal";
import { saveAs } from "file-saver";
import { TorFieldComment } from "../create/types";

type Props = {
  torId: string;
  status: string;
  isFinalApproved?: boolean;
  canSubmit: boolean;
  canApprove: boolean;
  canReviewPbj?: boolean;
  canReviseAsPbj?: boolean;
  pbjReviewedAt?: string | null;
  showPbjLink?: boolean;
  isPbjDedicatedPage?: boolean;
  canExport?: boolean;
  initialFieldComments?: TorFieldComment[];
};

export default function TorDetailClient({
  torId,
  status,
  isFinalApproved = false,
  canSubmit,
  canApprove,
  canReviewPbj = false,
  canReviseAsPbj = false,
  pbjReviewedAt = null,
  showPbjLink = false,
  isPbjDedicatedPage = false,
  canExport = false,
  initialFieldComments = [],
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<
    null | "submit" | "approve" | "revise" | "reject" | "export" | "review"
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState("");
  const [copiedPbjLink, setCopiedPbjLink] = useState(false);
  const [showNoteModal, setShowNoteModal] = useState<
    "revise" | "reject" | "review" | null
  >(null);
  const [fieldComments, setFieldComments] = useState<TorFieldComment[]>(
    Array.isArray(initialFieldComments) ? initialFieldComments : []
  );

  useEffect(() => {
    setFieldComments(Array.isArray(initialFieldComments) ? initialFieldComments : []);
  }, [initialFieldComments]);

  useEffect(() => {
    const handleCommentsUpdated = (e: Event) => {
      const customEvent = e as CustomEvent<TorFieldComment[]>;
      if (Array.isArray(customEvent.detail)) {
        setFieldComments(customEvent.detail);
      }
    };
    window.addEventListener("tor-field-comments-updated", handleCommentsUpdated);
    return () => {
      window.removeEventListener("tor-field-comments-updated", handleCommentsUpdated);
    };
  }, []);

  const unresolvedComments = fieldComments.filter((c) => !c.resolved);

  const buildFieldCommentsSummary = () => {
    const targetComments =
      unresolvedComments.length > 0 ? unresolvedComments : fieldComments;
    if (targetComments.length === 0) return "";
    const lines = targetComments.map(
      (c, idx) => `${idx + 1}. [${c.fieldLabel}]: ${c.comment}`
    );
    return `Catatan Revisi per Field:\n${lines.join("\n")}`;
  };

  const handleOpenReviseModal = () => {
    const summary = buildFieldCommentsSummary();
    if (summary && !actionNote.trim()) {
      setActionNote(summary);
    }
    setShowNoteModal("revise");
  };

  const handleCopyPbjLink = async () => {
    try {
      const url = `${window.location.origin}/tor/${torId}/pbj-review`;
      await navigator.clipboard.writeText(url);
      setCopiedPbjLink(true);
      window.setTimeout(() => setCopiedPbjLink(false), 2500);
    } catch {
      setError("Gagal menyalin link review PBJ");
    }
  };

  const confirmModal = useConfirmModal();

  async function handleSubmit() {
    confirmModal.showConfirm(
      "Apakah Anda yakin ingin mengajukan TOR ini?",
      async () => {
        try {
          setLoading("submit");
          setError(null);

          const res = await fetch(`/api/tor/${torId}/submit`, {
            method: "POST",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Gagal mengajukan TOR");
          }

          router.refresh();
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(null);
        }
      },
      "info"
    );
  }

  async function handleApprove() {
    confirmModal.showConfirm(
      "Apakah Anda yakin ingin menyetujui TOR ini?",
      async () => {
        try {
          setLoading("approve");
          setError(null);

          const res = await fetch(`/api/tor/${torId}/approve`, {
            method: "POST",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Gagal menyetujui TOR");
          }

          router.refresh();
        } catch (err: any) {
          setError(err.message);
        } finally {
          setLoading(null);
        }
      },
      "info"
    );
  }

  async function handleActionWithNote() {
    if (!showNoteModal) return;
    if (showNoteModal !== "review" && !actionNote.trim()) {
      setError("Catatan wajib diisi");
      return;
    }

    const action = showNoteModal;
    try {
      setLoading(action);
      setError(null);

      const res = await fetch(`/api/tor/${torId}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: actionNote }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || `Gagal melakukan aksi ${action}`);
      }

      setShowNoteModal(null);
      setActionNote("");
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(null);
    }
  }

  async function handleExport() {
    try {
      setLoading("export");
      setError(null);

      const response = await fetch(`/api/tor/${torId}/export`);

      if (!response.ok) {
        throw new Error("Failed to export TOR");
      }

      const blob = await response.blob();

      let filename = `TOR-${torId}.docx`;
      const disposition = response.headers.get("Content-Disposition");
      if (disposition) {
        const match = disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
        if (match && match[1]) {
          filename = match[1];
        }
      }

      saveAs(blob, filename);
    } catch (err: any) {
      setError(err.message || "Gagal export TOR");
    } finally {
      setLoading(null);
    }
  }

  const showStandalonePbjRevise = canReviseAsPbj && !canApprove;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {canSubmit && (
          <button
            type="button"
            onClick={handleSubmit}
            disabled={loading !== null}
            className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
            {loading === "submit" ? "Mengajukan..." : "Ajukan TOR"}
          </button>
        )}

        {canApprove && !isPbjDedicatedPage && (
          <>
            <button
              type="button"
              onClick={handleApprove}
              disabled={loading !== null}
              className="h-9 px-3.5 bg-[#16a34a] text-white text-sm font-medium rounded-lg hover:bg-[#15803d] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4" aria-hidden="true" />
              {loading === "approve" ? "Menyetujui..." : "Setujui"}
            </button>

            <button
              type="button"
              onClick={handleOpenReviseModal}
              disabled={loading !== null}
              className="h-9 px-3.5 bg-white border border-[#fde68a] text-[#b45309] text-sm font-medium rounded-lg hover:bg-[#fffbeb] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <AlertCircle className="w-4 h-4" aria-hidden="true" />
              <span>Revisi</span>
              {unresolvedComments.length > 0 && (
                <span className="px-1.5 py-0.5 text-xs font-medium bg-[#fef3c7] text-[#92400e] rounded tabular-nums">
                  {unresolvedComments.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowNoteModal("reject")}
              disabled={loading !== null}
              className="h-9 px-3.5 bg-white border border-[#fecaca] text-[#dc2626] text-sm font-medium rounded-lg hover:bg-[#fef2f2] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <XCircle className="w-4 h-4" aria-hidden="true" />
              Tolak
            </button>
          </>
        )}

        {canReviewPbj && (
          <button
            type="button"
            onClick={() => {
              const summary = buildFieldCommentsSummary();
              if (summary && !actionNote.trim()) {
                setActionNote(summary);
              }
              setShowNoteModal("review");
            }}
            disabled={loading !== null}
            className="h-9 px-3.5 bg-[#0369a1] text-white text-sm font-medium rounded-lg hover:bg-[#075985] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            {pbjReviewedAt ? "Perbarui Validasi PBJ" : "Validasi / Direview PBJ"}
          </button>
        )}

        {(showStandalonePbjRevise || (isPbjDedicatedPage && canReviseAsPbj)) && (
          <button
            type="button"
            onClick={handleOpenReviseModal}
            disabled={loading !== null}
            className="h-9 px-3.5 bg-white border border-[#fde68a] text-[#b45309] text-sm font-medium rounded-lg hover:bg-[#fffbeb] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <AlertCircle className="w-4 h-4" aria-hidden="true" />
            <span>Minta Revisi (PBJ)</span>
            {unresolvedComments.length > 0 && (
              <span className="px-1.5 py-0.5 text-xs font-medium bg-[#fef3c7] text-[#92400e] rounded tabular-nums">
                {unresolvedComments.length}
              </span>
            )}
          </button>
        )}

        {canReviewPbj && !isPbjDedicatedPage && status !== "DRAFT" && (
          <Link
            href={`/tor/${torId}/pbj-review`}
            className="h-9 px-3.5 bg-white border border-[#bae6fd] text-[#0369a1] text-sm font-medium rounded-lg hover:bg-[#f0f9ff] inline-flex items-center gap-1.5"
          >
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
            <span>Halaman Review PBJ</span>
          </Link>
        )}

        {showPbjLink && status !== "DRAFT" && (
          <button
            type="button"
            onClick={handleCopyPbjLink}
            className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedPbjLink ? (
              <>
                <Check className="w-4 h-4 text-[#16a34a]" aria-hidden="true" />
                <span className="text-[#15803d]">Link PBJ Disalin</span>
              </>
            ) : (
              <>
                <Link2 className="w-4 h-4" aria-hidden="true" />
                <span>Salin Link Review PBJ</span>
              </>
            )}
          </button>
        )}

        {canExport && (
          <button
            type="button"
            onClick={handleExport}
            disabled={loading !== null}
            className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            {loading === "export" ? "Mengekspor..." : "Export Word"}
          </button>
        )}
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-sm">
          {error}
        </div>
      )}

      {showNoteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
        >
          <div className="bg-white border border-[#e5e7eb] rounded-xl shadow-lg w-full max-w-lg p-5 space-y-4 text-[#111827]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-semibold">
                {showNoteModal === "revise"
                  ? isFinalApproved
                    ? "Permintaan Revisi PBJ (Pasca Final Approval)"
                    : "Permintaan Revisi"
                  : showNoteModal === "review"
                  ? "Validasi & Review Pengadaan (PBJ)"
                  : "Tolak TOR"}
              </h3>
              {(showNoteModal === "revise" || showNoteModal === "review") &&
                fieldComments.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActionNote(buildFieldCommentsSummary())}
                    className="h-8 px-2.5 bg-white border border-[#e5e7eb] rounded-lg inline-flex items-center gap-1.5 text-xs text-[#374151] hover:bg-[#f3f4f6] cursor-pointer"
                  >
                    <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                    Muat komentar ({unresolvedComments.length || fieldComments.length})
                  </button>
                )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1.5">
                {showNoteModal === "review"
                  ? "Catatan Validasi / Review PBJ (opsional)"
                  : `Catatan ${showNoteModal === "revise" ? "Revisi" : "Penolakan"}`}
              </label>
              <textarea
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none min-h-[140px]"
                placeholder={
                  showNoteModal === "review"
                    ? "Tuliskan catatan hasil validasi/review PBJ bila ada..."
                    : "Tuliskan catatan revisi yang perlu diperbaiki creator..."
                }
              />
              {showNoteModal === "review" && (
                <p className="text-xs text-[#6b7280] mt-2">
                  Menandai dokumen telah direview/divalidasi PBJ tanpa mengubah status approval final.
                </p>
              )}
              {showNoteModal === "revise" && isFinalApproved && (
                <p className="text-xs text-[#b45309] mt-2">
                  Dokumen ini sudah Final Approved. Mengirim revisi PBJ akan mengembalikan status ke REVISE agar pembuat dapat memperbaiki dan mengajukan ulang.
                </p>
              )}
              {showNoteModal === "revise" && unresolvedComments.length > 0 && (
                <p className="text-xs text-[#6b7280] mt-2">
                  {unresolvedComments.length} komentar per field telah dirangkum di atas.
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#e5e7eb]">
              <button
                type="button"
                onClick={() => {
                  setShowNoteModal(null);
                  setActionNote("");
                  setError(null);
                }}
                className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleActionWithNote}
                disabled={
                  loading !== null ||
                  (showNoteModal !== "review" && !actionNote.trim())
                }
                className={`h-9 px-4 text-white rounded-lg text-sm font-medium disabled:opacity-50 cursor-pointer ${
                  showNoteModal === "revise"
                    ? "bg-[#d97706] hover:bg-[#b45309]"
                    : showNoteModal === "review"
                    ? "bg-[#111827] hover:bg-[#1f2937]"
                    : "bg-[#dc2626] hover:bg-[#b91c1c]"
                }`}
              >
                {loading === showNoteModal
                  ? "Memproses..."
                  : showNoteModal === "review"
                  ? "Simpan Review"
                  : "Kirim Revisi"}
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.close}
        onConfirm={confirmModal.confirmCallback || (() => {})}
        message={confirmModal.confirmMessage}
        type={confirmModal.confirmType}
      />
    </div>
  );
}
