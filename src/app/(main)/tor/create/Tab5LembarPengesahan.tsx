"use client";

import { TabProps, ApprovalSignature, CustomWorkflowStepItem } from "./types";
import { FieldWithComment } from "./components/FieldCommentWrapper";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { v4 as uuidv4 } from "uuid";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertModal, ConfirmModal } from "@/components/Modal";
import { useAlertModal, useConfirmModal } from "@/hooks/useModal";
import { isPbjPosition } from "@/lib/pbj";

interface Tab5Props extends TabProps {
  bidangId?: number;
  creatorName?: string;
  creatorPosition?: string;
  torId?: number;
  effectiveWorkflowSteps?: CustomWorkflowStepItem[];
}

export default function Tab5LembarPengesahan({
  formData,
  onChange,
  isEditing = false,
  bidangId,
  creatorName,
  creatorPosition,
  effectiveWorkflowSteps = [],
}: Tab5Props) {
  const [fetchedSteps, setFetchedSteps] = useState<CustomWorkflowStepItem[]>([]);
  const [isLoadingWorkflow, setIsLoadingWorkflow] = useState(false);

  const alertModal = useAlertModal();
  const confirmModal = useConfirmModal();

  // Only fetch /api/workflow as a fallback when effectiveWorkflowSteps is not provided by parent.
  useEffect(() => {
    if (effectiveWorkflowSteps.length > 0 || !bidangId) return;

    let cancelled = false;
    const fetchWorkflowSteps = async () => {
      setIsLoadingWorkflow(true);
      try {
        const response = await fetch(`/api/workflow?bidangId=${bidangId}`);
        if (!response.ok || cancelled) return;
        const data = await response.json();
        const rawSteps = Array.isArray(data.steps) ? data.steps : [];
        const mapped: CustomWorkflowStepItem[] = rawSteps.map((step: any, idx: number) => ({
          stepNumber: step.stepNumber ?? idx + 1,
          positionId: step.positionId ?? step.position?.id ?? 0,
          positionName: step.position?.name || step.label || "",
          label: step.label || step.position?.name || "",
          userName: step.user?.name || step.position?.users?.[0]?.name || null,
          statusStage: step.statusStage,
          isLastStep: step.isLastStep ?? idx === rawSteps.length - 1,
        }));
        if (!cancelled) setFetchedSteps(mapped);
      } catch (error) {
        console.error("Failed to fetch workflow:", error);
      } finally {
        if (!cancelled) setIsLoadingWorkflow(false);
      }
    };

    fetchWorkflowSteps();
    return () => {
      cancelled = true;
    };
  }, [bidangId, effectiveWorkflowSteps.length]);

  const activeSteps = useMemo(() => {
    const source =
      effectiveWorkflowSteps.length > 0 ? effectiveWorkflowSteps : fetchedSteps;
    return source
      .filter((step) => !isPbjPosition(step.positionName || step.label))
      .map((step, idx, arr) => ({
        ...step,
        stepNumber: idx + 1,
        isLastStep: idx === arr.length - 1,
      }));
  }, [effectiveWorkflowSteps, fetchedSteps]);

  const finalApproverName = useMemo(() => {
    if (activeSteps.length === 0) return "MENG";
    const last = activeSteps[activeSteps.length - 1];
    return last.positionName || last.label || "MENG";
  }, [activeSteps]);

  const populateSignaturesFromWorkflow = useCallback(() => {
    const defaultSignatures: ApprovalSignature[] = [];

    defaultSignatures.push({
      id: uuidv4(),
      role: "Dibuat oleh",
      name: creatorName || "",
      position: creatorPosition || "",
      date: formData.creationDate || new Date().toISOString().split("T")[0],
    });

    if (activeSteps.length > 0) {
      activeSteps.forEach((step, idx, arr) => {
        const isLast = idx === arr.length - 1;
        const posName = step.positionName || step.label || "";
        defaultSignatures.push({
          id: uuidv4(),
          role: isLast ? "Disetujui oleh" : "Diperiksa oleh",
          name: step.userName || "",
          position: posName,
          date: "",
        });
      });
    } else {
      defaultSignatures.push({
        id: uuidv4(),
        role: "Diperiksa oleh",
        name: "",
        position: "",
        date: "",
      });
      defaultSignatures.push({
        id: uuidv4(),
        role: "Disetujui oleh",
        name: "",
        position: "",
        date: "",
      });
    }

    onChange({ approvalSignatures: defaultSignatures });
  }, [activeSteps, creatorName, creatorPosition, formData.creationDate, onChange]);

  // Auto-populate signatures ONLY in editable Draft/Revise mode when empty or placeholder rows exist
  // (never mutate saved signatures of already-submitted TORs in view-only mode).
  useEffect(() => {
    if (!isEditing) return;
    if (activeSteps.length === 0) return;
    const current = formData.approvalSignatures || [];
    const hasNoMeaningfulEntries =
      current.length === 0 ||
      current.every((sig) => !sig.position?.trim() && !sig.name?.trim());
    const hasMissingApproverPosition =
      current.length > 0 &&
      current.some(
        (sig) => sig.role !== "Dibuat oleh" && !sig.position?.trim() && !sig.name?.trim()
      );

    if (hasNoMeaningfulEntries || hasMissingApproverPosition) {
      populateSignaturesFromWorkflow();
    }
  }, [isEditing, activeSteps, formData.approvalSignatures, populateSignaturesFromWorkflow]);

  const handleRefreshFromWorkflow = () => {
    if (activeSteps.length === 0) {
      alertModal.showAlert(
        "Data workflow belum tersedia. Pastikan bidang atau alur approval sudah dipilih.",
        "warning"
      );
      return;
    }

    confirmModal.showConfirm(
      "Tarik ulang data penandatangan dari workflow aktif? Data yang sudah diisi akan diganti.",
      () => {
        populateSignaturesFromWorkflow();
      },
      "warning"
    );
  };

  const signatures = formData.approvalSignatures || [];
  const isCustomWorkflow = formData.workflowMode === "CUSTOM";

  const addSignature = () => {
    if (!isEditing) return;
    const newSignature: ApprovalSignature = {
      id: uuidv4(),
      role: "Disetujui oleh",
      name: "",
      position: "",
      date: "",
    };
    onChange({ approvalSignatures: [...signatures, newSignature] });
  };

  const updateSignature = (
    id: string,
    field: keyof ApprovalSignature,
    value: string
  ) => {
    if (!isEditing) return;
    const updated = signatures.map((sig) =>
      sig.id === id ? { ...sig, [field]: value } : sig
    );
    onChange({ approvalSignatures: updated });
  };

  const removeSignature = (id: string) => {
    if (!isEditing) return;
    const updated = signatures.filter((sig) => sig.id !== id);
    onChange({ approvalSignatures: updated });
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-gray-900 bg-blue-100 px-4 py-2 rounded">
        Lembar Pengesahan
      </h2>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
        <p className="text-sm text-gray-700 mb-1.5">
          Lembar pengesahan ditarik otomatis dari alur approval yang dipilih (
          <strong>{isCustomWorkflow ? "Custom Workflow" : "Template Bidang"}</strong>).
        </p>
        <p className="text-xs text-gray-600">
          Anda tetap dapat mengedit nama/jabatan atau menekan tombol &quot;Tarik dari Workflow&quot; kapan saja. Data ini akan muncul pada dokumen export.
        </p>
      </div>

      {activeSteps.length > 0 && (
        <div className="border border-gray-200 rounded-lg p-5 bg-white">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="text-base font-semibold text-gray-900">
              Alur Approval Aktif ({isCustomWorkflow ? "Custom" : "Template Bidang"})
            </h3>
            <span className="text-xs text-gray-500">
              {activeSteps.length} tahap · Final: {finalApproverName}
            </span>
          </div>
          <div className="space-y-2.5">
            {activeSteps.map((step, idx) => {
              const isLast = idx === activeSteps.length - 1;
              return (
                <div
                  key={`${step.positionId}-${idx}`}
                  className="flex items-center justify-between gap-4 p-3 bg-gray-50 rounded-lg border border-gray-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                        isLast
                          ? "bg-green-100 text-green-700"
                          : "bg-blue-100 text-blue-700"
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-gray-900 truncate">
                        {step.positionName || step.label}
                      </div>
                      <div className="text-xs text-gray-500">
                        {step.userName ? `${step.userName} · ` : ""}
                        {isLast ? "Disetujui oleh (Final)" : "Diperiksa oleh"}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-xs px-2 py-0.5 rounded shrink-0 ${
                      isLast
                        ? "bg-green-50 text-green-700 border border-green-200 font-medium"
                        : "text-gray-500"
                    }`}
                  >
                    {isLast ? "Final Approver" : `Tahap ${idx + 1}`}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="mt-3 text-xs text-gray-500">
            * Persetujuan final berakhir di {finalApproverName}. Asman Pengadaan (PBJ) bertindak sebagai reviewer/validator dengan link review tersendiri dan tidak menandatangani Lembar Pengesahan.
          </p>
        </div>
      )}

      <FieldWithComment
        fieldKey="approvalSignatures"
        fieldLabel="Penandatangan (Lembar Pengesahan)"
        alignButton="top"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-lg font-medium text-gray-900">Penandatangan</h3>
            <div className="flex flex-wrap gap-2">
              {activeSteps.length > 0 && (
                <button
                  type="button"
                  onClick={handleRefreshFromWorkflow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#111827] text-white rounded-lg hover:bg-[#1f2937] transition cursor-pointer"
                  title="Tarik ulang dari workflow aktif"
                >
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Tarik dari Workflow</span>
                </button>
              )}
              {isEditing && (
                <button
                  type="button"
                  onClick={addSignature}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-white border border-gray-300 text-gray-800 rounded-lg hover:bg-gray-50 transition cursor-pointer"
                >
                  <Plus size={14} />
                  Tambah Penandatangan
                </button>
              )}
            </div>
          </div>

          <div className="space-y-4">
            {signatures.map((signature, index) => (
              <div
                key={signature.id}
                className="border border-gray-300 rounded-lg p-4 bg-white"
              >
                <div className="flex items-start justify-between mb-3">
                  <h4 className="font-medium text-gray-900">
                    {signature.role || `Penandatangan ${index + 1}`}
                  </h4>
                  {isEditing && signatures.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeSignature(signature.id)}
                      className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded transition cursor-pointer"
                      title="Hapus"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Peran <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={signature.role}
                      onChange={(e) =>
                        updateSignature(signature.id, "role", e.target.value)
                      }
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                    >
                      <option value="Dibuat oleh">Dibuat oleh</option>
                      <option value="Diperiksa oleh">Diperiksa oleh</option>
                      <option value="Disetujui oleh">Disetujui oleh</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tanggal
                    </label>
                    <input
                      type="date"
                      value={signature.date}
                      onChange={(e) =>
                        updateSignature(signature.id, "date", e.target.value)
                      }
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Jabatan <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={signature.position}
                      onChange={(e) =>
                        updateSignature(signature.id, "position", e.target.value)
                      }
                      placeholder="Contoh: Senior Officer Enjiniring BOP"
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nama <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={signature.name}
                      onChange={(e) =>
                        updateSignature(signature.id, "name", e.target.value)
                      }
                      placeholder="Nama lengkap"
                      disabled={!isEditing}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm text-gray-900 disabled:bg-gray-50 disabled:text-gray-500 disabled:cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            ))}

            {signatures.length === 0 && (
              <div className="text-sm text-gray-500 italic py-8 text-center border border-dashed border-gray-300 rounded-lg">
                {isLoadingWorkflow
                  ? "Memuat data workflow..."
                  : isEditing
                  ? "Klik tombol 'Tarik dari Workflow' atau 'Tambah Penandatangan'"
                  : "Belum ada data penandatangan"}
              </div>
            )}
          </div>
        </div>
      </FieldWithComment>

      {!isEditing && signatures.length > 0 && (
        <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
          <h4 className="text-sm font-medium text-gray-700 mb-3">
            Preview Lembar Pengesahan
          </h4>
          <div className="space-y-2 text-sm text-gray-600">
            {signatures.map((sig) => (
              <div key={sig.id} className="flex items-center gap-2">
                <span className="font-medium min-w-[120px]">{sig.role}:</span>
                <span>
                  {sig.name || "(Nama belum diisi)"} -{" "}
                  {sig.position || "(Jabatan belum diisi)"}
                  {sig.date &&
                    ` - ${new Date(sig.date).toLocaleDateString("id-ID")}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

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
