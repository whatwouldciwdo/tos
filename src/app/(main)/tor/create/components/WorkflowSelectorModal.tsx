"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  GitBranch,
  Layers,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  BidangWorkflowTemplate,
  CustomWorkflowStepItem,
  PositionOption,
  WorkflowMode,
} from "../types";
import { isPbjPosition } from "@/lib/pbj";

interface WorkflowSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  workflowMode: WorkflowMode;
  customSteps: CustomWorkflowStepItem[];
  templateWorkflow?: BidangWorkflowTemplate | null;
  positions: PositionOption[];
  bidangName?: string;
  onApply: (mode: WorkflowMode, steps: CustomWorkflowStepItem[]) => void;
}

export default function WorkflowSelectorModal({
  isOpen,
  onClose,
  workflowMode,
  customSteps,
  templateWorkflow,
  positions,
  bidangName,
  onApply,
}: WorkflowSelectorModalProps) {
  const [selectedMode, setSelectedMode] = useState<WorkflowMode>(workflowMode);
  const [draftSteps, setDraftSteps] = useState<CustomWorkflowStepItem[]>(customSteps);
  const [searchQuery, setSearchQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [entered, setEntered] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSelectedMode(workflowMode);
      setDraftSteps(
        customSteps.length > 0
          ? customSteps
          : (templateWorkflow?.steps || []).map((s, idx, arr) => ({
              stepNumber: idx + 1,
              positionId: s.positionId,
              positionName: s.positionName,
              userName: s.userName || null,
              label: s.label,
              isLastStep: idx === arr.length - 1,
            }))
      );
      setSearchQuery("");
      setDropdownOpen(false);
      const id = window.requestAnimationFrame(() => setEntered(true));
      return () => window.cancelAnimationFrame(id);
    } else {
      setEntered(false);
    }
  }, [isOpen, workflowMode, customSteps, templateWorkflow]);

  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [dropdownOpen]);

  // Exclude PBJ positions from formal approval (PBJ has dedicated review & revise access).
  const selectablePositions = useMemo(() => {
    const selectedIds = new Set(draftSteps.map((s) => s.positionId));
    const q = searchQuery.trim().toLowerCase();
    return positions
      .filter((pos) => !isPbjPosition(pos.name))
      .filter((pos) => !selectedIds.has(pos.id))
      .filter((pos) => {
        if (!q) return true;
        return (
          pos.name.toLowerCase().includes(q) ||
          (pos.bidangName || "").toLowerCase().includes(q)
        );
      });
  }, [positions, draftSteps, searchQuery]);

  if (!isOpen) return null;

  const normalizeDraft = (items: CustomWorkflowStepItem[]): CustomWorkflowStepItem[] =>
    items.map((item, idx) => ({
      ...item,
      stepNumber: idx + 1,
      isLastStep: idx === items.length - 1,
      label:
        idx === items.length - 1
          ? `Final Approval (${item.positionName})`
          : `Approval ${idx + 1} (${item.positionName})`,
    }));

  const handleAddPosition = (pos: PositionOption) => {
    const next = normalizeDraft([
      ...draftSteps,
      {
        stepNumber: draftSteps.length + 1,
        positionId: pos.id,
        positionName: pos.name,
        userName: pos.userName || null,
        label: pos.name,
        isLastStep: true,
      },
    ]);
    setDraftSteps(next);
    setSearchQuery("");
    setDropdownOpen(false);
  };

  const handleRemoveStep = (index: number) => {
    setDraftSteps((prev) => normalizeDraft(prev.filter((_, i) => i !== index)));
  };

  const handleMoveStep = (index: number, direction: -1 | 1) => {
    setDraftSteps((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return normalizeDraft(copy);
    });
  };

  const handleMakeFinal = (index: number) => {
    setDraftSteps((prev) => {
      if (index === prev.length - 1) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.push(moved);
      return normalizeDraft(copy);
    });
  };

  const handleLoadFromTemplate = () => {
    const tpl = templateWorkflow?.steps || [];
    if (tpl.length === 0) return;
    setDraftSteps(
      normalizeDraft(
        tpl.map((s) => ({
          stepNumber: s.stepNumber,
          positionId: s.positionId,
          positionName: s.positionName,
          userName: s.userName || null,
          label: s.label,
        }))
      )
    );
  };

  const handleConfirm = () => {
    if (selectedMode === "CUSTOM" && draftSteps.length === 0) return;
    onApply(selectedMode, selectedMode === "CUSTOM" ? normalizeDraft(draftSteps) : []);
    onClose();
  };

  const templateSteps = templateWorkflow?.steps || [];
  const previewSteps = selectedMode === "CUSTOM" ? draftSteps : templateSteps;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="workflow-selector-title"
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 transition-opacity duration-200 ${
        entered ? "bg-black/45 opacity-100" : "bg-black/0 opacity-0"
      }`}
    >
      <div
        className={`bg-white border border-[#e5e7eb] rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden transition-all duration-300 ${
          entered ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-[0.98] opacity-0"
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#e5e7eb] flex items-center justify-between gap-3">
          <div>
            <h2
              id="workflow-selector-title"
              className="text-base font-semibold text-[#111827]"
            >
              Pilih Alur Persetujuan (Workflow)
            </h2>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Gunakan template bidang yang sudah ada atau susun alur approval custom beserta final approver.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* Mode chooser cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setSelectedMode("TEMPLATE")}
              className={`text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                selectedMode === "TEMPLATE"
                  ? "border-[#111827] bg-[#f9fafb] ring-1 ring-[#111827]"
                  : "border-[#e5e7eb] bg-white hover:border-[#9ca3af]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selectedMode === "TEMPLATE"
                        ? "bg-[#111827] text-white"
                        : "bg-[#f3f4f6] text-[#4b5563]"
                    }`}
                  >
                    <Layers className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[#111827]">
                      Template Bidang
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      {bidangName || "Bidang aktif"}
                    </div>
                  </div>
                </div>
                {selectedMode === "TEMPLATE" && (
                  <CheckCircle2 className="w-4 h-4 text-[#111827] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#4b5563] mt-2.5 leading-relaxed">
                Menggunakan alur persetujuan standar bidang ({templateSteps.length} tahap).
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode("CUSTOM")}
              className={`text-left p-4 rounded-xl border transition-all duration-200 cursor-pointer ${
                selectedMode === "CUSTOM"
                  ? "border-[#111827] bg-[#f9fafb] ring-1 ring-[#111827]"
                  : "border-[#e5e7eb] bg-white hover:border-[#9ca3af]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      selectedMode === "CUSTOM"
                        ? "bg-[#111827] text-white"
                        : "bg-[#f3f4f6] text-[#4b5563]"
                    }`}
                  >
                    <GitBranch className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="text-sm font-semibold text-[#111827]">
                      Custom Workflow
                    </div>
                    <div className="text-xs text-[#6b7280]">
                      Atur arah &amp; final approver
                    </div>
                  </div>
                </div>
                {selectedMode === "CUSTOM" && (
                  <CheckCircle2 className="w-4 h-4 text-[#111827] shrink-0" />
                )}
              </div>
              <p className="text-xs text-[#4b5563] mt-2.5 leading-relaxed">
                Pilih jabatan approver secara bebas dan tentukan sendiri siapa Final Approver-nya.
              </p>
            </button>
          </div>

          {/* Animated panel switch */}
          {selectedMode === "TEMPLATE" ? (
            <div className="p-4 rounded-xl bg-[#f9fafb] border border-[#e5e7eb] space-y-3 transition-all duration-300">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#111827]">
                  Urutan Template: {templateWorkflow?.workflowName || bidangName || "-"}
                </span>
                <span className="text-xs text-[#6b7280] tabular-nums">
                  {templateSteps.length} tahap
                </span>
              </div>

              {templateSteps.length > 0 ? (
                <div className="space-y-2">
                  {templateSteps.map((step, idx) => {
                    const isLast = idx === templateSteps.length - 1;
                    return (
                      <div
                        key={`${step.positionId}-${idx}`}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-white border border-[#e5e7eb]"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-[#f3f4f6] text-[#374151] text-xs font-semibold flex items-center justify-center tabular-nums shrink-0">
                            {idx + 1}
                          </span>
                          <span className="text-xs font-medium text-[#111827] truncate">
                            {step.positionName}
                          </span>
                        </div>
                        {isLast && (
                          <span className="px-2 py-0.5 rounded bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-[11px] font-medium shrink-0">
                            Final Approver
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-[#b45309] bg-[#fffbeb] border border-[#fde68a] rounded-lg px-3 py-2">
                  Bidang ini belum memiliki template workflow. Silakan pilih mode Custom Workflow.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-4 transition-all duration-300">
              {/* Searchable Dropdown to add approver */}
              <div className="space-y-1.5" ref={dropdownRef}>
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#111827]">
                    Tambah Jabatan Approver
                  </label>
                  {templateSteps.length > 0 && (
                    <button
                      type="button"
                      onClick={handleLoadFromTemplate}
                      className="text-xs font-medium text-[#2563eb] hover:underline cursor-pointer"
                    >
                      Muat dari template bidang
                    </button>
                  )}
                </div>

                <div className="relative">
                  <Search
                    className="w-4 h-4 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onFocus={() => setDropdownOpen(true)}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setDropdownOpen(true);
                    }}
                    placeholder="Cari nama jabatan atau bidang (klik untuk dropdown)..."
                    className="w-full h-10 pl-9 pr-9 text-sm bg-white border border-[#d1d5db] rounded-lg text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setDropdownOpen((v) => !v)}
                    aria-label="Buka daftar jabatan"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                  >
                    <ChevronDown
                      className={`w-4 h-4 transition-transform duration-200 ${
                        dropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {dropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-[#e5e7eb] rounded-xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[#f3f4f6]">
                      {selectablePositions.length > 0 ? (
                        selectablePositions.map((pos) => (
                          <button
                            key={pos.id}
                            type="button"
                            onClick={() => handleAddPosition(pos)}
                            className="w-full px-3.5 py-2.5 text-left hover:bg-[#f3f4f6] flex items-center justify-between gap-3 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-medium text-[#111827] truncate">
                                {pos.name}
                              </div>
                              <div className="text-[11px] text-[#6b7280] truncate">
                                {pos.isGlobal
                                  ? "Lintas Bidang / Global"
                                  : pos.bidangName || "Umum"}
                              </div>
                            </div>
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] shrink-0">
                              <Plus className="w-3.5 h-3.5" />
                              Tambah
                            </span>
                          </button>
                        ))
                      ) : (
                        <div className="px-4 py-3 text-xs text-[#6b7280] text-center">
                          Tidak ada jabatan yang cocok atau semua jabatan sudah dipilih.
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Editable ordered steps */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#111827]">
                    Urutan Approval Custom ({draftSteps.length} tahap)
                  </span>
                  <span className="text-[11px] text-[#6b7280]">
                    Tahap paling bawah otomatis menjadi Final Approver
                  </span>
                </div>

                {draftSteps.length > 0 ? (
                  <div className="space-y-2">
                    {draftSteps.map((step, idx) => {
                      const isLast = idx === draftSteps.length - 1;
                      return (
                        <div
                          key={`${step.positionId}-${idx}`}
                          className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all duration-200 ${
                            isLast
                              ? "bg-[#f0fdf4]/70 border-[#bbf7d0]"
                              : "bg-white border-[#e5e7eb]"
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full text-xs font-semibold flex items-center justify-center tabular-nums shrink-0 ${
                                isLast
                                  ? "bg-[#16a34a] text-white"
                                  : "bg-[#111827] text-white"
                              }`}
                            >
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[#111827] truncate">
                                {step.positionName}
                              </div>
                              <div className="text-[11px] text-[#6b7280]">
                                {isLast ? "Persetujuan Final (Akhir Workflow)" : `Approval Tahap ${idx + 1}`}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {!isLast && (
                              <button
                                type="button"
                                onClick={() => handleMakeFinal(idx)}
                                title="Jadikan Final Approver"
                                className="h-7 px-2 rounded-md border border-[#e5e7eb] bg-white text-[11px] font-medium text-[#374151] hover:bg-[#f3f4f6] cursor-pointer"
                              >
                                Set Final
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleMoveStep(idx, -1)}
                              disabled={idx === 0}
                              aria-label="Naikkan urutan"
                              className="w-7 h-7 rounded-md border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f3f4f6] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveStep(idx, 1)}
                              disabled={isLast}
                              aria-label="Turunkan urutan"
                              className="w-7 h-7 rounded-md border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f3f4f6] disabled:opacity-35 flex items-center justify-center cursor-pointer"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveStep(idx)}
                              aria-label="Hapus tahap"
                              className="w-7 h-7 rounded-md border border-[#fecaca] bg-white text-[#dc2626] hover:bg-[#fef2f2] flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-[#d1d5db] text-center text-xs text-[#6b7280]">
                    Belum ada tahap approval dipilih. Cari dan tambahkan minimal 1 jabatan di atas.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Live flow preview + PBJ non-approval note */}
          <div className="p-3.5 rounded-xl bg-[#f9fafb] border border-[#e5e7eb] space-y-2.5">
            <div className="text-[11px] font-semibold text-[#4b5563]">
              Pratinjau Alur Dokumen
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="px-2.5 py-1 rounded-md bg-white border border-[#e5e7eb] text-[#374151] font-medium">
                Creator
              </span>
              {previewSteps.map((step, idx) => {
                const isLast = idx === previewSteps.length - 1;
                return (
                  <span
                    key={`preview-${step.positionId}-${idx}`}
                    className="inline-flex items-center gap-1.5"
                  >
                    <ArrowRight className="w-3.5 h-3.5 text-[#9ca3af]" />
                    <span
                      className={`px-2.5 py-1 rounded-md border font-medium ${
                        isLast
                          ? "bg-[#f0fdf4] border-[#bbf7d0] text-[#15803d]"
                          : "bg-white border-[#e5e7eb] text-[#111827]"
                      }`}
                    >
                      {step.positionName}
                      {isLast ? " (Final)" : ""}
                    </span>
                  </span>
                );
              })}
            </div>
            <div className="flex items-start gap-2 pt-2 border-t border-[#e5e7eb] text-[11px] text-[#4b5563]">
              <ClipboardCheck className="w-3.5 h-3.5 text-[#0369a1] shrink-0 mt-0.5" />
              <span>
                <strong>Asman PBJ</strong> tetap memiliki link review tersendiri untuk melakukan validasi maupun permintaan revisi, termasuk setelah approval final selesai.
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-[#e5e7eb] bg-[#f9fafb] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={selectedMode === "CUSTOM" && draftSteps.length === 0}
            className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Terapkan Alur</span>
          </button>
        </div>
      </div>
    </div>
  );
}
