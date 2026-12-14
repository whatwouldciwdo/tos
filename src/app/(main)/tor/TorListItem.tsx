"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Send,
  User,
  Calendar,
  TrendingUp,
  DollarSign,
  Trash2,
  ChevronDown,
  ChevronUp,
  ArrowUpRight,
} from "lucide-react";
import ApprovalProgressBar from "./components/ApprovalProgressBar";
import TorStatusBadge from "./components/TorStatusBadge";
import { AlertModal, ConfirmModal } from "@/components/Modal";
import { useAlertModal, useConfirmModal } from "@/hooks/useModal";

type TorListItemProps = {
  tor: any;
  isCreator: boolean;
  view: "mine" | "approve" | "drafts";
  workflowSteps?: any[];
};

export default function TorListItem({
  tor,
  isCreator,
  view,
  workflowSteps = [],
}: TorListItemProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const alertModal = useAlertModal();
  const confirmModal = useConfirmModal();

  const hasFlow = tor.statusStage !== "DRAFT" && workflowSteps.length > 0;
  const canDraftActions =
    (view === "mine" || view === "drafts") && isCreator && tor.statusStage === "DRAFT";

  const handleSubmit = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    confirmModal.showConfirm(
      "Submit this ToR for approval?",
      async () => {
        try {
          setSubmitting(true);
          const res = await fetch(`/api/tor/${tor.id}/submit`, {
            method: "POST",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Failed to submit ToR");
          }

          alertModal.showAlert("ToR submitted successfully!", "success");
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
      "Are you sure you want to delete this ToR? This action cannot be undone.",
      async () => {
        try {
          setSubmitting(true);
          const res = await fetch(`/api/tor/${tor.id}`, {
            method: "DELETE",
          });

          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.message || "Failed to delete ToR");
          }

          alertModal.showAlert("ToR deleted successfully!", "success");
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
    <div
      onClick={() => setExpanded((prev) => !prev)}
      className="neu-card-interactive overflow-hidden group cursor-pointer transition-all"
    >
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/tor/${tor.id}`}
              onClick={(e) => e.stopPropagation()}
              className="text-base sm:text-lg font-semibold text-white hover:text-[#42ff6b] transition-colors line-clamp-1 inline-block max-w-full"
            >
              {tor.title || "Tanpa Judul"}
            </Link>

            <div className="flex flex-wrap items-center gap-2 text-xs text-gray-300 mt-2">
              <div className="flex items-center gap-1.5 px-2.5 py-1 neu-inset-sm">
                <TrendingUp size={12} className="text-[#42ff6b]" />
                <span>{tor.bidang?.name || "-"}</span>
              </div>

              {view === "approve" && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 neu-inset-sm">
                  <User size={12} className="text-[#42ff6b]" />
                  <span>{tor.creator?.name || "-"}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 px-2.5 py-1 neu-inset-sm">
                <Calendar size={12} className="text-[#42ff6b]" />
                <span>
                  {new Date(tor.creationDate || tor.createdAt).toLocaleDateString("id-ID")}
                </span>
              </div>

              {tor.budgetAmount && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 neu-inset-sm font-semibold text-[#42ff6b]">
                  <DollarSign size={12} />
                  <span>
                    {new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: tor.budgetCurrency || "IDR",
                      minimumFractionDigits: 0,
                    }).format(tor.budgetAmount)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <TorStatusBadge
              status={tor.statusStage}
              isFinalApproved={tor.isFinalApproved}
            />
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              aria-expanded={expanded}
              aria-label={expanded ? "Tutup detail flow" : "Lihat detail flow"}
              className="p-1.5 rounded-lg neu-btn text-gray-400 hover:text-[#42ff6b] transition-colors cursor-pointer"
              title={expanded ? "Minimize" : "Lihat Flow Approval"}
            >
              {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>
        </div>

        {expanded && (
          <div className="mt-4 pt-4 border-t border-white/5 space-y-4">
            {tor.description && (
              <p className="text-sm text-gray-400 line-clamp-2">{tor.description}</p>
            )}

            {hasFlow && (
              <div
                className="p-4 neu-inset"
                onClick={(e) => e.stopPropagation()}
              >
                <ApprovalProgressBar
                  workflowSteps={workflowSteps}
                  currentStepNumber={tor.currentStepNumber || 0}
                  isFinalApproved={tor.isFinalApproved || false}
                  variant="compact"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {canDraftActions && (
                  <>
                    <button
                      type="button"
                      onClick={handleSubmit}
                      disabled={submitting}
                      className="px-4 py-2 neu-btn-accent text-xs font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send size={14} />
                      {submitting ? "Submitting..." : "Submit for Approval"}
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      disabled={submitting}
                      className="px-3 py-2 neu-btn text-red-400 hover:text-red-300 text-xs font-medium rounded-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1.5 cursor-pointer"
                      title="Delete ToR"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>

              <Link
                href={`/tor/${tor.id}`}
                onClick={(e) => e.stopPropagation()}
                className="neu-btn px-4 py-2 text-xs font-semibold text-[#42ff6b] hover:text-white flex items-center gap-1.5"
              >
                <span>Buka Detail TOR</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        )}
      </div>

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
    </div>
  );
}
