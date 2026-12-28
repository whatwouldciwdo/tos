"use client";

import { saveAs } from "file-saver";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  TorFormData,
  TabId,
  TorFieldComment,
  BidangOption,
  PositionOption,
  BidangWorkflowTemplate,
  WorkflowMode,
  CustomWorkflowStepItem,
} from "./types";
import Tab1InformasiUmum from "./Tab1InformasiUmum";
import Tab2Pendahuluan from "./Tab2Pendahuluan";
import Tab3TahapanPekerjaan from "./Tab3TahapanPekerjaan";
import Tab4Usulan from "./Tab4Usulan";
import Tab5LembarPengesahan from "./Tab5LembarPengesahan";
import Tab6Lampiran from "./Tab6Lampiran";
import { FieldCommentProvider } from "./components/FieldCommentWrapper";
import { Edit, X, MessageSquare, ChevronDown, ChevronUp, FileSearch, Send, Loader2, Download, GitBranch } from "lucide-react";
import { AlertModal, ConfirmModal, Modal } from "@/components/Modal";
import { useAlertModal, useConfirmModal } from "@/hooks/useModal";
import { useCollaboration } from "@/hooks/useCollaboration";
import { useFieldSync } from "@/hooks/useFieldSync";
import CollabPresence from "@/components/CollabPresence";
import AiAnalysisModal from "./components/AiAnalysisModal";
import WorkflowSelectorModal from "./components/WorkflowSelectorModal";
import type { TorAnalysisResult } from "@/lib/ai/tor-analyzer";

// Map tab IDs to field keys for comment counting and navigation.
export const TAB_FIELD_MAP: Record<TabId, string[]> = {
  "informasi-umum": [
    "creationDate",
    "creationYear",
    "budgetType",
    "workType",
    "program",
    "rkaYear",
    "projectPeriod",
    "projectStartDate",
    "projectEndDate",
    "executionYear",
    "budgetAmount",
    "budgetCurrency",
  ],
  "pendahuluan": [
    "title",
    "coverImage",
    "introduction",
    "background",
    "objective",
    "scope",
    "warranty",
    "acceptanceCriteria",
    "description",
  ],
  "tahapan-pekerjaan": [
    "workStages",
    "workStagesExplanation",
    "deliveryRequirements",
    "handoverPoint",
    "handoverMechanism",
  ],
  "usulan": [
    "directorProposals",
    "fieldDirectorProposals",
    "vendorRequirements",
    "procurementMethod",
    "paymentTerms",
    "penaltyRules",
    "budgetItems",
    "otherRequirements",
    "riskAssessment",
    "revisionTermOfReference",
  ],
  "lembar-pengesahan": [
    "approvalSignatures",
  ],
  "lampiran": [
    "attachments",
    "technicalParticulars",
    "inspectionTestingPlans",
    "documentRequestSheets",
    "performanceGuarantees",
  ],
};

interface TorFormLayoutProps {
  torId?: number;
  initialData?: TorFormData;
  bidangId?: number;
  bidangName?: string;
  bidangOptions?: BidangOption[];
  positionOptions?: PositionOption[];
  workflowTemplates?: BidangWorkflowTemplate[];
  creatorName?: string;
  creatorPosition?: string;
  isViewOnly?: boolean;
  hasExportRole?: boolean;
  currentUserName?: string;
  canComment?: boolean;
  currentUserId?: number;
  isCreator?: boolean;
  isSuperAdmin?: boolean;
}

export default function TorFormLayout({
  torId,
  initialData,
  bidangId,
  bidangName,
  bidangOptions = [],
  positionOptions = [],
  workflowTemplates = [],
  creatorName,
  creatorPosition,
  isViewOnly = false,
  hasExportRole = false,
  currentUserName = "Pengguna",
  canComment = false,
  currentUserId,
  isCreator = false,
  isSuperAdmin = false,
}: TorFormLayoutProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("informasi-umum");
  const [showCommentsSummary, setShowCommentsSummary] = useState(true);
  const [workflowModalOpen, setWorkflowModalOpen] = useState(
    !torId && !isViewOnly && positionOptions.length > 0
  );

  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveDataRef = useRef<string>('');
  const hasInitializedDates = useRef(false);

  const {
    ydoc,
    provider,
    connected,
    collaborators,
    updatePresence,
    userColor,
  } = useCollaboration(torId, currentUserName);

  useEffect(() => {
    updatePresence({ activeTab });
  }, [activeTab, updatePresence]);
  const [formData, setFormData] = useState<TorFormData>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    number: initialData?.number,
    bidangId: bidangId || initialData?.bidangId,
    workflowMode: initialData?.workflowMode || "TEMPLATE",
    customWorkflowSteps: Array.isArray(initialData?.customWorkflowSteps)
      ? initialData.customWorkflowSteps
      : [],
    creationDate: initialData?.creationDate || "",
    creationYear: initialData?.creationYear || new Date().getFullYear(),
    budgetType: initialData?.budgetType || "",
    workType: initialData?.workType || "",
    program: initialData?.program || "",
    rkaYear: initialData?.rkaYear,
    projectStartDate: initialData?.projectStartDate || "",
    projectEndDate: initialData?.projectEndDate || "",
    executionYear: initialData?.executionYear,
    materialJasaValue: initialData?.materialJasaValue,
    budgetCurrency: initialData?.budgetCurrency || "IDR",
    budgetAmount: initialData?.budgetAmount,
    coverImage: initialData?.coverImage || null,
    introduction: initialData?.introduction || "",
    background: initialData?.background || "",
    objective: initialData?.objective || "",
    scope: initialData?.scope || "",
    warranty: initialData?.warranty || "",
    acceptanceCriteria: initialData?.acceptanceCriteria || "",
    duration: initialData?.duration,
    durationUnit: initialData?.durationUnit || "days",
    technicalSpec: initialData?.technicalSpec || "",
    generalProvisions: initialData?.generalProvisions || "",
    deliveryPoint: initialData?.deliveryPoint || "",
    deliveryMechanism: initialData?.deliveryMechanism || "",
    workStages: initialData?.workStages,
    workStagesExplanation: initialData?.workStagesExplanation || "",
    deliveryRequirements: initialData?.deliveryRequirements || "",
    handoverPoint: initialData?.handoverPoint || "",
    handoverMechanism: initialData?.handoverMechanism || "",
    budgetItems: initialData?.budgetItems || [],
    directorProposals: initialData?.directorProposals || [],
    fieldDirectorProposals: initialData?.fieldDirectorProposals || [],
    vendorRequirements: initialData?.vendorRequirements || "",
    procurementMethod: initialData?.procurementMethod || "",
    paymentTerms: initialData?.paymentTerms || "",
    penaltyRules: initialData?.penaltyRules || "",
    otherRequirements: initialData?.otherRequirements || "",
    ppnRate: initialData?.ppnRate ?? 11,
    ppnIncluded: initialData?.ppnIncluded ?? true,
    revisionTermOfReference: initialData?.revisionTermOfReference || "<p><strong>Revisi Term of Reference</strong></p><p>Term of Reference ini memungkinkan untuk direvisi, dengan ketentuan :</p><p>a. Adanya perubahan isi DMR yang mempengaruhi isi TOR.</p><p>b. Mencantumkan komitmen waktu revisi TOR dalam hari kalender, sebelum dimulainya pelaksanaan proses pengadaan barang atau jasa.</p>",
    approvalSignatures: initialData?.approvalSignatures || [],
    technicalParticulars: initialData?.technicalParticulars || [],
    inspectionTestingPlans: initialData?.inspectionTestingPlans || [],
    documentRequestSheets: initialData?.documentRequestSheets || [],
    performanceGuarantees: initialData?.performanceGuarantees || [],
    attachments: initialData?.attachments || [],
    fieldComments: Array.isArray(initialData?.fieldComments) ? initialData.fieldComments : [],
    statusStage: initialData?.statusStage,
  });

  // Sinkronisasi field non-TipTap via Yjs
  const { syncField } = useFieldSync(ydoc, formData, setFormData);
  
  const [isSaving, setIsSaving] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [submitChoiceModalOpen, setSubmitChoiceModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiMinimized, setAiMinimized] = useState(false);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<TorAnalysisResult | null>(null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [isReloading, setIsReloading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isChangingTab, setIsChangingTab] = useState(false);

  const hasUnsavedChanges = useMemo(() => {
    if (!lastSaveDataRef.current) return false;
    return JSON.stringify(formData) !== lastSaveDataRef.current;
  }, [formData, lastSaved]);
  
  const alertModal = useAlertModal();
  const confirmModal = useConfirmModal();
  
  const [tabEditingState, setTabEditingState] = useState<Record<TabId, boolean>>(() => ({
    "informasi-umum": !isViewOnly,
    "pendahuluan": false,
    "tahapan-pekerjaan": false,
    "usulan": false,
    "lembar-pengesahan": false,
    // Lampiran dapat diunggah langsung tanpa menekan tombol Edit terlebih dahulu.
    "lampiran": !isViewOnly,
  }));

  useEffect(() => {
    if (!hasInitializedDates.current && !initialData && !formData.creationDate) {
      const today = new Date().toISOString().split("T")[0];
      const year = new Date().getFullYear();
      setFormData((prev) => {
        const updated = {
          ...prev,
          creationDate: today,
          creationYear: year,
        };
        lastSaveDataRef.current = JSON.stringify(updated);
        return updated;
      });
      hasInitializedDates.current = true;
    } else {
      lastSaveDataRef.current = JSON.stringify(formData);
    }
  }, []);

  const formatDateForInput = (dateString: string | null | undefined): string => {
    if (!dateString) return "";
    try {
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return "";
      return date.toISOString().split("T")[0];
    } catch {
      return "";
    }
  };

  const handleChange = (data: Partial<TorFormData>) => {
    const normalized = data.program !== undefined ? { ...data, title: data.program } : data;
    setFormData((prev) => ({ ...prev, ...normalized }));
    Object.entries(normalized).forEach(([key, val]) => {
      syncField(key, val);
    });
  };

  const reloadData = useCallback(async () => {
    if (!torId) return;
    
    setIsReloading(true);
    try {
      console.log('ðŸ”„ Reloading data from database...');
      const response = await fetch(`/api/tor/${torId}`);
      
      if (!response.ok) {
        throw new Error('Failed to reload data');
      }
      
      const freshData = await response.json();
      
      const reloadedFormData = {
        title: freshData.title || "",
        description: freshData.description || "",
        number: freshData.number,
        bidangId: freshData.bidangId,
        workflowMode: freshData.workflowMode || "TEMPLATE",
        customWorkflowSteps: Array.isArray(freshData.customWorkflowSteps)
          ? freshData.customWorkflowSteps
          : [],
        creationDate: formatDateForInput(freshData.creationDate),
        creationYear: freshData.creationYear || new Date().getFullYear(),
        budgetType: freshData.budgetType || "",
        workType: freshData.workType || "",
        program: freshData.program || "",
        rkaYear: freshData.rkaYear,
        projectStartDate: formatDateForInput(freshData.projectStartDate),
        projectEndDate: formatDateForInput(freshData.projectEndDate),
        executionYear: freshData.executionYear,
        materialJasaValue: freshData.materialJasaValue,
        budgetCurrency: freshData.budgetCurrency || "IDR",
        budgetAmount: freshData.budgetAmount,
        coverImage: freshData.coverImage || null,
        introduction: freshData.introduction || "",
        background: freshData.background || "",
        objective: freshData.objective || "",
        scope: freshData.scope || "",
        warranty: freshData.warranty || "",
        acceptanceCriteria: freshData.acceptanceCriteria || "",
        duration: freshData.duration,
        durationUnit: freshData.durationUnit || "days",
        technicalSpec: freshData.technicalSpec || "",
        generalProvisions: freshData.generalProvisions || "",
        deliveryPoint: freshData.deliveryPoint || "",
        deliveryMechanism: freshData.deliveryMechanism || "",
        workStages: freshData.workStagesData,
        workStagesExplanation: freshData.workStagesExplanation || "",
        deliveryRequirements: freshData.deliveryRequirements || "",
        handoverPoint: freshData.handoverPoint || "",
        handoverMechanism: freshData.handoverMechanism || "",
        budgetItems: freshData.budgetItems || [],
        directorProposals: freshData.directorProposals || [],
        fieldDirectorProposals: freshData.fieldDirectorProposals || [],
        vendorRequirements: freshData.vendorRequirements || "",
        procurementMethod: freshData.procurementMethod || "",
        paymentTerms: freshData.paymentTerms || "",
        penaltyRules: freshData.penaltyRules || "",
        otherRequirements: freshData.otherRequirements || "",
        ppnRate: freshData.ppnRate ?? 11,
        ppnIncluded: freshData.ppnIncluded ?? true,
        revisionTermOfReference: freshData.revisionTermOfReference || "",
        approvalSignatures: freshData.approvalSignatures || [],
        technicalParticulars: freshData.technicalParticulars || [],
        inspectionTestingPlans: freshData.inspectionTestingPlans || [],
        documentRequestSheets: freshData.documentRequestSheets || [],
        performanceGuarantees: freshData.performanceGuarantees || [],
        attachments: freshData.attachments || [],
        fieldComments: Array.isArray(freshData.fieldComments) ? freshData.fieldComments : [],
      };

      setFormData(reloadedFormData);
      
      lastSaveDataRef.current = JSON.stringify(reloadedFormData);
      
      console.log('âœ… Data reloaded successfully');
    } catch (error: any) {
      console.error('Failed to reload data:', error);
      alertModal.showAlert(
        `Failed to reload data: ${error.message}`,
        'error'
      );
    } finally {
      setIsReloading(false);
    }
  }, [torId, alertModal]);

  const handleSave = useCallback(async (isAutoSave = false) => {
    if (isViewOnly) {
      console.log('âš ï¸ Save skipped: view-only mode');
      return;
    }
    
    if (!isAutoSave) setIsSaving(true);

    try {
      const url = torId ? `/api/tor/${torId}` : "/api/tor";
      const method = torId ? "PUT" : "POST";
      const isCreatingNew = !torId;

      if (isCreatingNew && !formData.bidangId) {
        if (!isAutoSave) {
          alertModal.showAlert(
            "Bidang wajib dipilih terlebih dahulu di Tab 1 (Informasi Umum).",
            "warning"
          );
          setActiveTab("informasi-umum");
        }
        return;
      }

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error?.error?.message || error?.message || "Failed to save");
      }

      const responseData = await response.json();
      const savedTor = responseData.data || responseData;
      setLastSaved(new Date());
      
      const savedFormData = {
        title: savedTor.title || "",
        description: savedTor.description || "",
        number: savedTor.number,
        bidangId: savedTor.bidangId,
        workflowMode: savedTor.workflowMode || formData.workflowMode || "TEMPLATE",
        customWorkflowSteps: Array.isArray(savedTor.customWorkflowSteps)
          ? savedTor.customWorkflowSteps
          : formData.customWorkflowSteps || [],
        creationDate: formatDateForInput(savedTor.creationDate),
        creationYear: savedTor.creationYear || new Date().getFullYear(),
        budgetType: savedTor.budgetType || "",
        workType: savedTor.workType || "",
        program: savedTor.program || "",
        rkaYear: savedTor.rkaYear,
        projectStartDate: formatDateForInput(savedTor.projectStartDate),
        projectEndDate: formatDateForInput(savedTor.projectEndDate),
        executionYear: savedTor.executionYear,
        materialJasaValue: savedTor.materialJasaValue,
        budgetCurrency: savedTor.budgetCurrency || "IDR",
        budgetAmount: savedTor.budgetAmount,
        coverImage: savedTor.coverImage || null,
        introduction: savedTor.introduction || "",
        background: savedTor.background || "",
        objective: savedTor.objective || "",
        scope: savedTor.scope || "",
        warranty: savedTor.warranty || "",
        acceptanceCriteria: savedTor.acceptanceCriteria || "",
        duration: savedTor.duration,
        durationUnit: savedTor.durationUnit || "days",
        technicalSpec: savedTor.technicalSpec || "",
        generalProvisions: savedTor.generalProvisions || "",
        deliveryPoint: savedTor.deliveryPoint || "",
        deliveryMechanism: savedTor.deliveryMechanism || "",
        workStages: savedTor.workStagesData,
        workStagesExplanation: savedTor.workStagesExplanation || "",
        deliveryRequirements: savedTor.deliveryRequirements || "",
        handoverPoint: savedTor.handoverPoint || "",
        handoverMechanism: savedTor.handoverMechanism || "",
        budgetItems: savedTor.budgetItems || [],
        directorProposals: savedTor.directorProposals || [],
        fieldDirectorProposals: savedTor.fieldDirectorProposals || [],
        vendorRequirements: savedTor.vendorRequirements || "",
        procurementMethod: savedTor.procurementMethod || "",
        paymentTerms: savedTor.paymentTerms || "",
        penaltyRules: savedTor.penaltyRules || "",
        otherRequirements: savedTor.otherRequirements || "",
        ppnRate: savedTor.ppnRate ?? 11,
        ppnIncluded: savedTor.ppnIncluded ?? true,
        revisionTermOfReference: savedTor.revisionTermOfReference || "",
        approvalSignatures: savedTor.approvalSignatures || [],
        technicalParticulars: savedTor.technicalParticulars || [],
        inspectionTestingPlans: savedTor.inspectionTestingPlans || [],
        documentRequestSheets: savedTor.documentRequestSheets || [],
        performanceGuarantees: savedTor.performanceGuarantees || [],
        attachments: savedTor.attachments || [],
        fieldComments: Array.isArray(savedTor.fieldComments)
          ? savedTor.fieldComments
          : formData.fieldComments || [],
      };

      lastSaveDataRef.current = JSON.stringify(savedFormData);
      
      // Redirect to edit mode after first save to prevent duplicate creation.
      if (isCreatingNew) {
        console.log(`âœ… TOR created with ID ${savedTor.id}, redirecting to edit mode...`);
        if (!isAutoSave) {
          alertModal.showAlert('ToR created successfully! Redirecting...', 'success');
        }
        router.push(`/tor/create?id=${savedTor.id}`);
        return;
      }
      
      setFormData(savedFormData);

      setLastSaved(new Date());
      console.log('âœ… ToR saved successfully at:', new Date().toISOString());
      
      if (!isAutoSave) {
        alertModal.showAlert('ToR saved successfully!', 'success');
        if (activeTab !== "informasi-umum") {
          setTabEditingState(prev => ({ ...prev, [activeTab]: false }));
        }
      } else {
        console.log('ðŸ’¾ Auto-saved at', new Date().toLocaleTimeString());
      }
    } catch (error: any) {
      console.error("âŒ Save error:", error);
      if (!isAutoSave) {
        alertModal.showAlert(error.message || "Failed to save ToR", 'error');
      }
    } finally {
      if (!isAutoSave) setIsSaving(false);
    }
  }, [torId, formData, router, activeTab, alertModal, isViewOnly, formatDateForInput]);

  // Debounced auto-save for existing TORs (3s after last change).
  useEffect(() => {
    if (!torId) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    const currentData = JSON.stringify(formData);
    if (currentData === lastSaveDataRef.current) {
      return;
    }

    saveTimeoutRef.current = setTimeout(() => {
      console.log('â° Triggering auto-save...');
      handleSave(true);
    }, 3000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [torId, formData, handleSave]);

  const executeActualSubmit = async () => {
    setSubmitting(true);
    try {
      await handleSave(true);

      const response = await fetch(`/api/tor/${torId}/submit`, {
        method: "POST",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to submit");
      }

      setAiModalOpen(false);
      setAiMinimized(false);
      alertModal.showAlert("ToR submitted successfully!", "success");
      router.push("/tor");
    } catch (error: any) {
      console.error("Submit error:", error);
      alertModal.showAlert(error.message || "Failed to submit ToR", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const runPreSubmitAiAnalysis = async (fromSubmitChoice = false) => {
    setSubmitChoiceModalOpen(false);
    setAiModalOpen(true);
    setAiMinimized(false);
    setAiAnalyzing(true);
    setAiError(null);
    setAiResult(null);

    try {
      await handleSave(true);

      const res = await fetch(`/api/tor/${torId}/analyze`, {
        method: "POST",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Gagal menjalankan analisa AI");
      }

      if (data.skipped || data.enabled === false) {
        setAiModalOpen(false);
        setAiAnalyzing(false);
        if (fromSubmitChoice) {
          confirmModal.showConfirm(
            "Fitur Analisa AI sedang dinonaktifkan oleh Admin. Lanjutkan submit TOR untuk approval?",
            executeActualSubmit,
            "warning"
          );
        } else {
          alertModal.showAlert(
            "Fitur Analisa AI sedang dinonaktifkan oleh Admin.",
            "info"
          );
        }
        return;
      }

      setAiResult(data.analysis);
    } catch (err: any) {
      console.error("AI analyze error:", err);
      setAiError(err.message || "Gagal melakukan analisa AI terhadap dokumen TOR.");
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handleManualAnalyze = async () => {
    if (!torId) return;
    await runPreSubmitAiAnalysis(false);
  };

  const handleSubmit = async () => {
    if (!formData.title || !formData.background || !formData.objective) {
      alertModal.showAlert(
        "Please fill in required fields: Title, Background, and Objective",
        "warning"
      );
      return;
    }

    // Tampilkan popup pilihan daripada langsung menjalankan analisa AI.
    setSubmitChoiceModalOpen(true);
  };

  const handleReviseFromAi = (targetTabId?: TabId) => {
    setAiMinimized(true);
    if (targetTabId) {
      setActiveTab(targetTabId);
      setTabEditingState((prev) => ({ ...prev, [targetTabId]: true }));
    }
  };

  const tabs = [
    { id: "informasi-umum" as TabId, label: "Informasi Umum", component: Tab1InformasiUmum },
    { id: "pendahuluan" as TabId, label: "Pendahuluan", component: Tab2Pendahuluan },
    { id: "tahapan-pekerjaan" as TabId, label: "Tahapan Pekerjaan", component: Tab3TahapanPekerjaan },
    { id: "usulan" as TabId, label: "Usulan", component: Tab4Usulan },
    { id: "lembar-pengesahan" as TabId, label: "Lembar Pengesahan", component: Tab5LembarPengesahan },
    { id: "lampiran" as TabId, label: "Lampiran", component: Tab6Lampiran },
  ];

  const activeTabInfo = tabs.find((t) => t.id === activeTab);
  const ActiveTabComponent = activeTabInfo?.component;
  const activeTabLabel = activeTabInfo?.label || "Informasi Umum";

  const fieldComments: TorFieldComment[] = useMemo(
    () => (Array.isArray(formData.fieldComments) ? formData.fieldComments : []),
    [formData.fieldComments]
  );

  // Sync fieldComments to TorDetailClient via custom browser event
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("tor-field-comments-updated", { detail: fieldComments })
      );
    }
  }, [fieldComments]);

  const applyUpdatedFieldComments = useCallback(
    (updated: TorFieldComment[]) => {
      setFormData((prev) => {
        const next = { ...prev, fieldComments: updated };
        lastSaveDataRef.current = JSON.stringify(next);
        return next;
      });
      syncField("fieldComments", updated);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("tor-field-comments-updated", { detail: updated })
        );
      }
    },
    [syncField]
  );

  const handleAddFieldComment = useCallback(
    async (fieldKey: string, fieldLabel: string, commentText: string) => {
      if (!torId) throw new Error("TOR belum disimpan");

      // Resolve proper tabId from activeTab or TAB_FIELD_MAP fallback
      let commentTabId: TabId = activeTab;
      let commentTabLabel = activeTabLabel;
      for (const [tId, fields] of Object.entries(TAB_FIELD_MAP)) {
        if (fields.includes(fieldKey)) {
          commentTabId = tId as TabId;
          const found = tabs.find((t) => t.id === tId);
          if (found) commentTabLabel = found.label;
          break;
        }
      }

      const res = await fetch(`/api/tor/${torId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fieldKey,
          fieldLabel,
          tabId: commentTabId,
          tabLabel: commentTabLabel,
          comment: commentText,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal menyimpan komentar");
      }
      if (Array.isArray(data.fieldComments)) {
        applyUpdatedFieldComments(data.fieldComments);
      }
    },
    [torId, activeTab, activeTabLabel, tabs, applyUpdatedFieldComments]
  );

  const handleUpdateFieldComment = useCallback(
    async (commentId: string, commentText: string) => {
      if (!torId) return;
      const res = await fetch(`/api/tor/${torId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, comment: commentText }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal memperbarui komentar");
      }
      if (Array.isArray(data.fieldComments)) {
        applyUpdatedFieldComments(data.fieldComments);
      }
    },
    [torId, applyUpdatedFieldComments]
  );

  const handleDeleteFieldComment = useCallback(
    async (commentId: string) => {
      if (!torId) return;
      const res = await fetch(
        `/api/tor/${torId}/comments?commentId=${encodeURIComponent(commentId)}`,
        { method: "DELETE" }
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal menghapus komentar");
      }
      if (Array.isArray(data.fieldComments)) {
        applyUpdatedFieldComments(data.fieldComments);
      }
    },
    [torId, applyUpdatedFieldComments]
  );

  const handleToggleResolveFieldComment = useCallback(
    async (commentId: string, resolved: boolean) => {
      if (!torId) return;
      const res = await fetch(`/api/tor/${torId}/comments`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentId, resolved }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || "Gagal memperbarui status revisi");
      }
      if (Array.isArray(data.fieldComments)) {
        applyUpdatedFieldComments(data.fieldComments);
      }
    },
    [torId, applyUpdatedFieldComments]
  );

  const jumpToFieldComment = useCallback(
    async (comment: TorFieldComment) => {
      let targetTab: TabId = (comment.tabId as TabId) || "informasi-umum";
      if (!comment.tabId || !tabs.some((t) => t.id === comment.tabId)) {
        for (const [tabKey, fields] of Object.entries(TAB_FIELD_MAP)) {
          if (fields.includes(comment.fieldKey)) {
            targetTab = tabKey as TabId;
            break;
          }
        }
      }

      if (targetTab !== activeTab) {
        setActiveTab(targetTab);
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
      const el = document.getElementById(`field-${comment.fieldKey}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    },
    [activeTab, tabs]
  );

  const unresolvedComments = useMemo(
    () => fieldComments.filter((c) => !c.resolved),
    [fieldComments]
  );

  const formatCurrency = (amount?: number, currency?: string) => {
    if (!amount) return `${currency || "IDR"} 0`;
    return `${currency || "IDR"} ${amount.toLocaleString("id-ID")}`;
  };

  const formatDate = (date?: string) => {
    if (!date) return "-";
    return new Date(date).toLocaleDateString("id-ID");
  };

  const handleExport = async () => {
    if (!torId) return;
    
    if (tabEditingState[activeTab]) {
      confirmModal.showConfirm(
        'You have unsaved changes in the current tab. The export will use the last saved version.\n\nDo you want to continue with export?',
        async () => {
          await performExport();
        },
        'warning'
      );
      return;
    }
    
    await performExport();
  };
  
  const performExport = async () => {
    
    setIsExporting(true);
    try {
      console.log('ðŸ“¥ Starting export...');
      
      const response = await fetch(`/api/tor/${torId}/export`);
      
      if (!response.ok) {
        throw new Error('Failed to export ToR');
      }
      
      const blob = await response.blob();
      
      let filename = `TOR-${formData.number || "draft"}.docx`;
      const disposition = response.headers.get('Content-Disposition');
      if (disposition) {
        const match = disposition.match(/filename\s*=\s*"?([^";]+)"?/i);
        if (match && match[1]) {
          filename = match[1];
        }
      }
      
      console.log('âœ… Export successful!');
      saveAs(blob, filename);
      
      console.log('ðŸ”„ Reloading data after export...');
      await reloadData();
    } catch (error) {
      console.error('âŒ Export error:', error);
      alertModal.showAlert('Failed to export ToR', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const activeBidangTemplate = useMemo(() => {
    const targetBidangId = formData.bidangId || bidangId;
    if (!targetBidangId) return null;
    return workflowTemplates.find((w) => w.bidangId === targetBidangId) || null;
  }, [workflowTemplates, formData.bidangId, bidangId]);

  const positionUserMap = useMemo(() => {
    const map = new Map<number, string>();
    positionOptions.forEach((p) => {
      if (p.userName) map.set(p.id, p.userName);
    });
    return map;
  }, [positionOptions]);

  const activeWorkflowSteps = useMemo(() => {
    const rawSteps =
      formData.workflowMode === "CUSTOM" &&
      Array.isArray(formData.customWorkflowSteps) &&
      formData.customWorkflowSteps.length > 0
        ? formData.customWorkflowSteps
        : activeBidangTemplate?.steps || [];

    return rawSteps.map((step, idx, arr) => ({
      ...step,
      stepNumber: idx + 1,
      isLastStep: idx === arr.length - 1,
      userName: step.userName || positionUserMap.get(step.positionId) || null,
    }));
  }, [formData.workflowMode, formData.customWorkflowSteps, activeBidangTemplate, positionUserMap]);

  const activeFinalApproverName = useMemo(() => {
    if (activeWorkflowSteps.length === 0) return "-";
    const last = activeWorkflowSteps[activeWorkflowSteps.length - 1];
    return last.positionName || last.label || "-";
  }, [activeWorkflowSteps]);

  const activeBidangDisplayName = useMemo(() => {
    const targetBidangId = formData.bidangId || bidangId;
    const match = bidangOptions.find((b) => b.id === targetBidangId);
    return match?.name || bidangName || "-";
  }, [bidangOptions, formData.bidangId, bidangId, bidangName]);

  const buildSignaturesFromSteps = useCallback(
    (steps: CustomWorkflowStepItem[], creationDate?: string) => {
      const today = creationDate || new Date().toISOString().split("T")[0];
      const base = [
        {
          id: `sig-creator-${Date.now()}`,
          role: "Dibuat oleh",
          name: creatorName || "",
          position: creatorPosition || "",
          date: today,
        },
      ];

      steps.forEach((step, idx, arr) => {
        const isLast = idx === arr.length - 1;
        const posName = step.positionName || step.label || "";
        if (posName.toUpperCase().includes("PENGADAAN")) return;
        base.push({
          id: `sig-step-${step.positionId}-${idx}-${Date.now()}`,
          role: isLast ? "Disetujui oleh" : "Diperiksa oleh",
          name: step.userName || positionUserMap.get(step.positionId) || "",
          position: posName,
          date: "",
        });
      });

      return base;
    },
    [creatorName, creatorPosition, positionUserMap]
  );

  const handleApplyWorkflow = (mode: WorkflowMode, steps: CustomWorkflowStepItem[]) => {
    const nextSteps =
      mode === "CUSTOM"
        ? steps.map((s, idx, arr) => ({
            ...s,
            stepNumber: idx + 1,
            isLastStep: idx === arr.length - 1,
            userName: s.userName || positionUserMap.get(s.positionId) || null,
          }))
        : activeBidangTemplate?.steps || [];

    const syncedSignatures =
      nextSteps.length > 0
        ? buildSignaturesFromSteps(nextSteps, formData.creationDate)
        : formData.approvalSignatures || [];

    setFormData((prev) => ({
      ...prev,
      workflowMode: mode,
      customWorkflowSteps: mode === "CUSTOM" ? nextSteps : [],
      approvalSignatures: syncedSignatures,
    }));
  };

  return (
    <div className={isViewOnly ? "text-[#111827]" : "min-h-screen bg-white px-4 sm:px-6 py-6 text-[#111827]"}>
      <div className={`${isViewOnly ? "" : "max-w-[1440px] mx-auto"} space-y-5`}>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-xl font-semibold text-[#111827]">
            {isViewOnly ? "Isi Dokumen TOR" : torId ? "Edit TOR" : "Buat TOR Baru"}
          </h1>
          {torId && (
            <CollabPresence
              collaborators={collaborators}
              connected={connected}
              currentUserName={currentUserName}
              currentUserColor={userColor}
            />
          )}
        </div>

        {!isViewOnly && (
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-5">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="space-y-1 min-w-0">
                <div className="text-xs text-[#6b7280]">ID Dokumen TOR</div>
                <div className="text-lg font-semibold text-[#111827] font-mono">
                  {formData.number || "Otomatis saat disimpan"}
                </div>
                <div className="text-sm font-medium text-[#374151]">
                  {formData.program || formData.title || "Tanpa Judul"}
                </div>
                <div className="text-xs text-[#6b7280]">
                  Bidang: {activeBidangDisplayName} Â· Pembuat: {creatorName || "-"}
                </div>
                {positionOptions.length > 0 && (
                  <div className="pt-1.5 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium ${
                        formData.workflowMode === "CUSTOM"
                          ? "bg-[#eff6ff] border-[#bfdbfe] text-[#1d4ed8]"
                          : "bg-[#f9fafb] border-[#e5e7eb] text-[#374151]"
                      }`}
                    >
                      <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {formData.workflowMode === "CUSTOM"
                          ? `Alur Custom (${activeWorkflowSteps.length} tahap Â· Final: ${activeFinalApproverName})`
                          : `Template Bidang (${activeWorkflowSteps.length} tahap Â· Final: ${activeFinalApproverName})`}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setWorkflowModalOpen(true)}
                      className="h-7 px-2.5 rounded-md bg-white border border-[#d1d5db] text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] transition-colors cursor-pointer"
                    >
                      Atur Alur Approval
                    </button>
                  </div>
                )}
              </div>

              <div className="sm:text-right space-y-1.5 shrink-0">
                <div className="inline-flex px-2.5 py-0.5 rounded-md bg-[#f3f4f6] border border-[#e5e7eb] text-[#374151] text-xs font-medium">
                  {formData.statusStage || "DRAFT"}
                </div>
                <div className="text-xs text-[#6b7280] tabular-nums">
                  Tanggal: {formatDate(formData.creationDate)}
                </div>
                <div className="text-xs text-[#4b5563] tabular-nums">
                  Anggaran:{" "}
                  <span className="font-semibold text-[#111827]">
                    {formatCurrency(
                      formData.budgetAmount || undefined,
                      formData.budgetCurrency || undefined
                    )}
                  </span>
                </div>
                {!isViewOnly && hasExportRole && (
                  <button
                    type="button"
                    onClick={handleExport}
                    disabled={!torId || isExporting}
                    className="mt-2 h-8 px-3 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] text-xs font-medium rounded-lg disabled:opacity-50 inline-flex items-center gap-1.5 sm:ml-auto cursor-pointer"
                  >
                    {isExporting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{isExporting ? "Mengekspor..." : "Export Word"}</span>
                  </button>
                )}
              </div>
            </div>

            {lastSaved && (
              <div className="mt-3 pt-3 border-t border-[#f3f4f6] text-xs text-[#6b7280] tabular-nums">
                Tersimpan otomatis pukul {lastSaved.toLocaleTimeString("id-ID")}
              </div>
            )}
          </div>
        )}

        {(fieldComments.length > 0 || canComment) && (
          <div className="bg-[#fffbeb] border border-[#fde68a] rounded-xl p-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <MessageSquare className="w-4 h-4 text-[#b45309] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h3 className="text-sm font-semibold text-[#92400e]">
                    Catatan Revisi per Field
                    {fieldComments.length > 0 && (
                      <span className="ml-2 text-xs font-medium text-[#b45309] tabular-nums">
                        ({unresolvedComments.length} aktif / {fieldComments.length} total)
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-[#78350f] mt-0.5">
                    {canComment
                      ? "Klik tombol (+) di samping field untuk memberi catatan revisi."
                      : "Klik item di bawah untuk menuju field yang perlu direvisi."}
                  </p>
                </div>
              </div>

              {fieldComments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCommentsSummary((prev) => !prev)}
                  className="h-8 px-2.5 bg-white border border-[#fde68a] rounded-lg inline-flex items-center gap-1 text-xs font-medium text-[#92400e] hover:bg-[#fef3c7] shrink-0 cursor-pointer"
                >
                  {showCommentsSummary ? (
                    <>
                      Sembunyikan <ChevronUp className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      Lihat ({fieldComments.length}) <ChevronDown className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              )}
            </div>

            {showCommentsSummary && fieldComments.length > 0 && (
              <div className="mt-3 pt-3 border-t border-[#fde68a] grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-60 overflow-y-auto">
                {fieldComments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToFieldComment(item)}
                    className={`text-left p-3 rounded-lg bg-white border transition flex flex-col gap-1 cursor-pointer ${
                      item.resolved
                        ? "border-[#bbf7d0] hover:border-[#86efac]"
                        : "border-[#fde68a] hover:border-[#f59e0b]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#111827] truncate">
                        [{item.tabLabel}] {item.fieldLabel}
                      </span>
                      <span
                        className={`text-xs font-medium shrink-0 ${
                          item.resolved ? "text-[#15803d]" : "text-[#b45309]"
                        }`}
                      >
                        {item.resolved ? "Selesai" : "Revisi"}
                      </span>
                    </div>
                    <p
                      className={`text-xs line-clamp-2 ${
                        item.resolved ? "line-through text-[#9ca3af]" : "text-[#4b5563]"
                      }`}
                    >
                      {item.comment}
                    </p>
                    <span className="text-xs text-[#6b7280]">
                      Oleh {item.authorName}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="border-b border-[#e5e7eb] flex gap-1 overflow-x-auto bg-white rounded-t-xl px-2 pt-2 border-x border-t">
          {tabs.map((tab) => {
            const tabComments = fieldComments.filter(
              (c) =>
                c.tabId === tab.id ||
                Boolean(TAB_FIELD_MAP[tab.id]?.includes(c.fieldKey))
            );
            const tabUnresolved = tabComments.filter((c) => !c.resolved).length;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={async () => {
                  if (isChangingTab) return;
                  setIsChangingTab(true);
                  await new Promise((resolve) => setTimeout(resolve, 100));
                  setActiveTab(tab.id);
                  setIsChangingTab(false);
                }}
                disabled={isChangingTab}
                className={`px-3.5 py-2.5 text-sm whitespace-nowrap border-b-2 transition-colors disabled:opacity-50 inline-flex items-center gap-2 cursor-pointer ${
                  active
                    ? "border-[#111827] text-[#111827] font-medium"
                    : "border-transparent text-[#6b7280] hover:text-[#111827]"
                }`}
              >
                <span>{tab.label}</span>
                {tabComments.length > 0 && (
                  <span
                    title={
                      tabUnresolved > 0
                        ? `${tabUnresolved} revisi pada ${tab.label}`
                        : `Semua revisi pada ${tab.label} selesai`
                    }
                    className={`inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded text-xs font-medium tabular-nums shrink-0 ${
                      tabUnresolved > 0
                        ? "bg-[#fef2f2] text-[#b91c1c]"
                        : "bg-[#f0fdf4] text-[#15803d]"
                    }`}
                  >
                    {tabUnresolved > 0 ? tabUnresolved : "OK"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="neu-form-scope bg-white text-[#111827] rounded-b-xl border border-t-0 border-[#e5e7eb] min-h-[500px] -mt-5">
          {activeTab !== "informasi-umum" && !isViewOnly && (
            <div className="flex justify-end p-4 pb-0">
              <button
                type="button"
                onClick={async () => {
                  const isCurrentlyEditing = tabEditingState[activeTab];
                  if (isCurrentlyEditing) {
                    confirmModal.showConfirm(
                      "Batalkan perubahan? Data yang belum disimpan akan hilang.",
                      async () => {
                        await reloadData();
                        setTabEditingState((prev) => ({ ...prev, [activeTab]: false }));
                      },
                      'warning'
                    );
                  } else {
                    setTabEditingState(prev => ({ ...prev, [activeTab]: true }));
                  }
                }}
                disabled={isReloading}
                className={`h-9 px-3.5 rounded-lg flex items-center gap-1.5 text-sm font-medium disabled:opacity-50 cursor-pointer ${
                  tabEditingState[activeTab]
                    ? "bg-[#fef2f2] text-[#b91c1c] hover:bg-[#fee2e2] border border-[#fecaca]"
                    : "bg-[#111827] text-white hover:bg-[#1f2937]"
                }`}
              >
                {isReloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memuat...</span>
                  </>
                ) : tabEditingState[activeTab] ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Batal Edit</span>
                  </>
                ) : (
                  <>
                    <Edit className="w-4 h-4" />
                    <span>Edit</span>
                  </>
                )}
              </button>
            </div>
          )}
          
          <div className="p-6">
            <FieldCommentProvider
              value={{
                canComment,
                isCreator,
                isSuperAdmin,
                currentUserId,
                activeTab,
                activeTabLabel,
                comments: fieldComments,
                addComment: handleAddFieldComment,
                updateComment: handleUpdateFieldComment,
                deleteComment: handleDeleteFieldComment,
                toggleResolveComment: handleToggleResolveFieldComment,
              }}
            >
              {ActiveTabComponent && (
                <ActiveTabComponent 
                  formData={formData} 
                  onChange={handleChange} 
                  isEditing={tabEditingState[activeTab]}
                  torId={torId}
                  bidangId={formData.bidangId}
                  bidangOptions={bidangOptions}
                  canSelectBidang={!torId && (!bidangId || isSuperAdmin)}
                  creatorName={creatorName}
                  creatorPosition={creatorPosition}
                  effectiveWorkflowSteps={activeWorkflowSteps}
                  ydoc={ydoc}
                  awarenessProvider={provider}
                  collabUser={{ name: currentUserName, color: userColor }}
                />
              )}
            </FieldCommentProvider>
          </div>
        </div>

        {!isViewOnly && (
          <div className="flex flex-wrap justify-between items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => router.push("/tor")}
              className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium cursor-pointer"
            >
              Kembali
            </button>

            <div className="flex flex-wrap gap-2">
              {tabEditingState[activeTab] && activeTab !== "informasi-umum" && (
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  disabled={isSaving}
                  className={`h-9 px-4 rounded-lg text-sm font-medium disabled:opacity-50 cursor-pointer border ${
                    hasUnsavedChanges
                      ? "bg-white border-[#111827] text-[#111827] hover:bg-[#f3f4f6]"
                      : "bg-white border-[#e5e7eb] text-[#4b5563] hover:bg-[#f3f4f6]"
                  }`}
                >
                  {isSaving ? "Menyimpan..." : "Simpan Draft"}
                </button>
              )}
              {activeTab === "informasi-umum" && (
                <button
                  type="button"
                  onClick={() => handleSave(false)}
                  disabled={isSaving}
                  className={`h-9 px-4 rounded-lg text-sm font-medium disabled:opacity-50 cursor-pointer border ${
                    hasUnsavedChanges
                      ? "bg-white border-[#111827] text-[#111827] hover:bg-[#f3f4f6]"
                      : "bg-white border-[#e5e7eb] text-[#4b5563] hover:bg-[#f3f4f6]"
                  }`}
                >
                  {isSaving ? "Menyimpan..." : "Simpan Draft"}
                </button>
              )}

              {torId && (formData.statusStage === "DRAFT" || formData.statusStage === "REVISE") && (
                <>
                  <button
                    type="button"
                    onClick={handleManualAnalyze}
                    disabled={aiAnalyzing || submitting}
                    className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {aiAnalyzing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <FileSearch className="w-4 h-4" aria-hidden="true" />
                    )}
                    {aiAnalyzing ? "Menganalisa..." : "Analisa AI"}
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || aiAnalyzing}
                    className="h-9 px-4 bg-[#111827] text-white hover:bg-[#1f2937] rounded-lg text-sm font-medium disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Mengajukan..." : "Ajukan Persetujuan"}
                  </button>
                </>
              )}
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

      <Modal
        isOpen={submitChoiceModalOpen}
        onClose={() => {
          if (!submitting) setSubmitChoiceModalOpen(false);
        }}
        title="Konfirmasi Pengajuan TOR"
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#f3f4f6] flex items-center justify-center text-[#111827] shrink-0">
              <FileSearch className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <p className="text-sm text-[#111827] leading-relaxed">
                Ingin menjalankan analisa dokumen terlebih dahulu sebelum mengajukan TOR ini?
              </p>
              <p className="text-xs text-[#6b7280] leading-relaxed">
                Pemeriksaan mencakup konsistensi angka RAB, kelengkapan tahapan/pengesahan, dan salah ketik pada Tab 1 hingga Tab 6.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-[#e5e7eb]">
            <button
              type="button"
              onClick={() => setSubmitChoiceModalOpen(false)}
              disabled={submitting}
              className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#374151] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={() => runPreSubmitAiAnalysis(true)}
              disabled={submitting}
              className="h-9 px-3.5 bg-white border border-[#e5e7eb] text-[#111827] hover:bg-[#f3f4f6] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <FileSearch className="w-4 h-4" aria-hidden="true" />
              Analisa Dulu
            </button>

            <button
              type="button"
              onClick={async () => {
                setSubmitChoiceModalOpen(false);
                await executeActualSubmit();
              }}
              disabled={submitting}
              className="h-9 px-3.5 bg-[#111827] text-white hover:bg-[#1f2937] rounded-lg text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" aria-hidden="true" />
              )}
              {submitting ? "Mengirim..." : "Langsung Ajukan"}
            </button>
          </div>
        </div>
      </Modal>

      <AiAnalysisModal
        isOpen={aiModalOpen}
        isMinimized={aiMinimized}
        analyzing={aiAnalyzing}
        submitting={submitting}
        error={aiError}
        result={aiResult}
        onClose={() => {
          setAiModalOpen(false);
          setAiMinimized(false);
        }}
        onMinimize={() => setAiMinimized(true)}
        onRestore={() => setAiMinimized(false)}
        onRetry={() => runPreSubmitAiAnalysis(false)}
        onRevise={handleReviseFromAi}
        onProceedSubmit={executeActualSubmit}
      />

      {!isViewOnly && positionOptions.length > 0 && (
        <WorkflowSelectorModal
          isOpen={workflowModalOpen}
          onClose={() => setWorkflowModalOpen(false)}
          workflowMode={formData.workflowMode || "TEMPLATE"}
          customSteps={formData.customWorkflowSteps || []}
          templateWorkflow={activeBidangTemplate}
          positions={positionOptions}
          bidangName={activeBidangDisplayName}
          onApply={handleApplyWorkflow}
        />
      )}
    </div>
  );
}