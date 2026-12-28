"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
  Copy,
  ClipboardCheck,
  Loader2,
} from "lucide-react";
import ApprovalProgressBar from "./components/ApprovalProgressBar";
import TorStatusBadge from "./components/TorStatusBadge";
import { AlertModal, ConfirmModal, Modal } from "@/components/Modal";
import { useAlertModal, useConfirmModal } from "@/hooks/useModal";
import { formatCurrency, formatDate } from "@/lib/format";

type TorListItemProps = {
  tor: any;
  isCreator: boolean;
  canClone?: boolean;
  isPbjReviewer?: boolean;
  view: "mine" | "approve" | "drafts";
  workflowSteps?: any[];
};

const WORK_TYPE_OPTIONS = ["Jasa dan Material", "Jasa", "Material"];

export default function TorListItem({
  tor,
  isCreator,
  canClone = false,
  isPbjReviewer = false,
  view,
  workflowSteps = [],
}: TorListItemProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Clone modal state
  const [cloneModalOpen, setCloneModalOpen] = useState(false);
  const [cloning, setCloning] = useState(false);
  const [cloneTitle, setCloneTitle] = useState("");
  const [cloneWorkType, setCloneWorkType] = useState("Jasa dan Material");
  const [cloneYear, setCloneYear] = useState<number>(new Date().getFullYear());

  const alertModal = useAlertModal();
  const confirmModal = useConfirmModal();

  const hasFlow = tor.statusStage !== "DRAFT" && workflowSteps.length > 0;
  const canDraftActions =
    (view === "mine" || view === "drafts") &&
    isCreator &&
    tor.statusStage === "DRAFT";

  const handleOpenClone = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const baseYear = Number(tor.executionYear) || new Date().getFullYear();
    setCloneTitle(tor.title ? `${tor.title} (Salinan)` : "TOR Baru (Salinan)");
    setCloneWorkType(tor.workType || "Jasa dan Material");
    setCloneYear(baseYear);
    setCloneModalOpen(true);
  };

  const handleConfirmClone = async () => {
    if (!cloneTitle.trim()) {
      alertModal.showAlert("Judul TOR salinan wajib diisi.", "warning");
      return;
    }

    try {
      setCloning(true);
      const res = await fetch(`/api/tor/${tor.id}/clone`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: cloneTitle.trim(),
          workType: cloneWorkType,
          executionYear: cloneYear,
          rkaYear: cloneYear,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal menduplikasi TOR");
      }

      setCloneModalOpen(false);
      if (data.tor?.id) {
        router.push(`/tor/create?id=${data.tor.id}`);
      } else {
        router.refresh();
      }
    } catch (error: any) {
      alertModal.showAlert(error.message || "Gagal menduplikasi TOR", "error");
    } finally {
      setCloning(false);
    }
  };

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    confirmModal.showConfirm(
      "Ajukan TOR ini untuk proses persetujuan?",
      async () => {
        try {
          setSubmitting(true);
          const res = await fetch(`/api/tor/${tor.id}/submit`, {
            method: "POST",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Gagal mengajukan TOR");
          }

          alertModal.showAlert("TOR berhasil diajukan.", "success");
          router.refresh();
        } catch (error: any) {
          alertModal.showAlert(error.message, "error");
        } finally {
          setSubmitting(false);
        }
      },
      "info"
    );
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    confirmModal.showConfirm(
      "Hapus draft TOR ini? Tindakan ini tidak dapat dibatalkan.",
      async () => {
        try {
          setSubmitting(true);
          const res = await fetch(`/api/tor/${tor.id}`, {
            method: "DELETE",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Gagal menghapus TOR");
          }

          alertModal.showAlert("TOR berhasil dihapus.", "success");
          router.refresh();
        } catch (error: any) {
          alertModal.showAlert(error.message, "error");
        } finally {
          setSubmitting(false);
        }
      },
      "danger"
    );
  };

  return (
    <>
      <div className="bg-white border-b border-[#e5e7eb] last:border-b-0 transition-colors hover:bg-[#f9fafb]">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="w-full px-4 py-3 text-left flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {tor.number && (
                <span className="px-2 py-0.5 rounded bg-[#f3f4f6] border border-[#e5e7eb] font-mono text-[11px] font-medium text-[#374151] shrink-0">
                  {tor.number}
                </span>
              )}
              <span className="text-sm font-medium text-[#111827] truncate">
                {tor.title || "Tanpa Judul"}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#6b7280] tabular-nums">
              <span>{tor.bidang?.name || "-"}</span>
              {tor.workType && (
                <span className="text-[#374151]">{tor.workType}</span>
              )}
              {tor.executionYear && <span>TA {tor.executionYear}</span>}
              {view === "approve" && <span>{tor.creator?.name || "-"}</span>}
              <span>{formatDate(tor.creationDate || tor.createdAt)}</span>
              {tor.budgetAmount ? (
                <span className="text-[#374151] font-medium">
                  {formatCurrency(tor.budgetAmount, tor.budgetCurrency || "IDR")}
                </span>
              ) : null}
              {tor.workflowMode === "CUSTOM" && (
                <span className="text-[#1d4ed8]">Custom Flow</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <TorStatusBadge
              status={tor.statusStage}
              isFinalApproved={tor.isFinalApproved}
            />
            <span className="w-7 h-7 rounded-md flex items-center justify-center text-[#6b7280]">
              {expanded ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </span>
          </div>
        </button>

        {expanded && (
          <div className="px-4 pb-4 pt-1 space-y-3 bg-[#f9fafb]/60">
            {tor.description && (
              <p className="text-xs text-[#4b5563] leading-relaxed">
                {tor.description}
              </p>
            )}

            {hasFlow && (
              <div className="p-3.5 rounded-lg bg-white border border-[#e5e7eb]">
                <ApprovalProgressBar
                  workflowSteps={workflowSteps}
                  currentStepNumber={tor.currentStepNumber || 0}
                  isFinalApproved={tor.isFinalApproved || false}
                  workflowMode={tor.workflowMode || "TEMPLATE"}
                  variant="compact"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                {canDraftActions && (
                  <>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="h-8 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" aria-hidden="true" />
                      {submitting ? "Mengajukan..." : "Ajukan Persetujuan"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={submitting}
                      aria-label="Hapus draft TOR"
                      className="h-8 px-2.5 bg-white border border-[#e5e7eb] text-[#dc2626] hover:bg-[#fef2f2] text-xs font-medium rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hapus</span>
                    </button>
                  </>
                )}

                {canClone && (
                  <button
                    type="button"
                    onClick={handleOpenClone}
                    disabled={submitting || cloning}
                    className="h-8 px-2.5 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] text-xs font-medium rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Clone TOR</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isPbjReviewer && tor.statusStage !== "DRAFT" && (
                  <Link
                    href={`/tor/${tor.id}/pbj-review`}
                    className="h-8 px-3 bg-[#f0f9ff] border border-[#bae6fd] text-[#0369a1] hover:bg-[#e0f2fe] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                  >
                    <ClipboardCheck className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Review PBJ</span>
                  </Link>
                )}
                <Link
                  href={`/tor/${tor.id}`}
                  className="h-8 px-3 bg-white border border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
                >
                  <span>Buka Detail TOR</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clone TOR Modal */}
      <Modal
        isOpen={cloneModalOpen}
        onClose={() => {
          if (!cloning) setCloneModalOpen(false);
        }}
        title="Clone / Duplikat TOR"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#4b5563] leading-relaxed">
            Seluruh isi Tab 1 hingga Tab 6, item RAB, dan pengaturan alur akan disalin menjadi <strong>Draft baru</strong> dengan <strong>ID Dokumen baru</strong>.
          </p>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#374151] mb-1">
                Judul TOR Baru
              </label>
              <input
                type="text"
                value={cloneTitle}
                onChange={(e) => setCloneTitle(e.target.value)}
                className="w-full h-9 px-3 bg-white border border-[#d1d5db] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                placeholder="Masukkan judul TOR salinan"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Jenis Pekerjaan
                </label>
                <select
                  value={cloneWorkType}
                  onChange={(e) => setCloneWorkType(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#d1d5db] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                >
                  {WORK_TYPE_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Tahun Pelaksanaan
                </label>
                <input
                  type="number"
                  min={2020}
                  max={2100}
                  value={cloneYear}
                  onChange={(e) =>
                    setCloneYear(parseInt(e.target.value, 10) || new Date().getFullYear())
                  }
                  className="w-full h-9 px-3 bg-white border border-[#d1d5db] rounded-lg text-sm text-[#111827] tabular-nums focus:border-[#111827] focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setCloneModalOpen(false)}
              disabled={cloning}
              className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirmClone}
              disabled={cloning || !cloneTitle.trim()}
              className="h-9 px-4 bg-[#111827] text-white rounded-lg text-sm font-medium hover:bg-[#1f2937] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
            >
              {cloning ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{cloning ? "Menyalin..." : "Buat Salinan TOR"}</span>
            </button>
          </div>
        </div>
      </Modal>

      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={alertModal.close}
        message={alertModal.alertMessage}
        type={alertModal.alertType}
      />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        onClose={confirmModal.close}
        onConfirm={confirmModal.confirmCallback || (() => {})}
        message={confirmModal.confirmMessage}
        type={confirmModal.confirmType}
      />
    </>
  );
}
