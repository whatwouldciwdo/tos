"use client";

import { saveAs } from "file-saver";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { TorFormData, TabId, TorFieldComment } from "./types";
import Tab1InformasiUmum from "./Tab1InformasiUmum";
import Tab2Pendahuluan from "./Tab2Pendahuluan";
import Tab3TahapanPekerjaan from "./Tab3TahapanPekerjaan";
import Tab4Usulan from "./Tab4Usulan";
import Tab5LembarPengesahan from "./Tab5LembarPengesahan";
import Tab6Lampiran from "./Tab6Lampiran";
import { FieldCommentProvider } from "./components/FieldCommentWrapper";
import { Edit, X, MessageSquare, ChevronDown, ChevronUp, Sparkles, Send, Loader2 } from "lucide-react";
import { AlertModal, ConfirmModal, Modal } from "@/components/Modal";
import { useAlertModal, useConfirmModal } from "@/hooks/useModal";
import { useCollaboration } from "@/hooks/useCollaboration";
import { useFieldSync } from "@/hooks/useFieldSync";
import CollabPresence from "@/components/CollabPresence";
import AiAnalysisModal from "./components/AiAnalysisModal";
import type { TorAnalysisResult } from "@/lib/ai/tor-analyzer";

// Map fields to their corresponding tab IDs for robust comment counting & navigation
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
  creatorName?: string;
  creatorPosition?: string;
  isViewOnly?: boolean;
  hasExportRole?: boolean;
  // NEW: Info pengguna yang sedang login (untuk fitur kolaborasi)
  currentUserName?: string;
  // NEW: Props untuk fitur komentar / revisi per field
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

  // Refs for auto-save and date initialization
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastSaveDataRef = useRef<string>('');
  const hasInitializedDates = useRef(false);

  // =============================================================
  // FITUR KOLABORASI REAL-TIME
  // Inisialisasi hook kolaborasi — hanya aktif jika torId ada
  // =============================================================
  const {
    ydoc,
    provider,
    connected,
    collaborators,
    updatePresence,
    userColor,
  } = useCollaboration(torId, currentUserName);

  // Update awareness saat tab aktif berganti
  useEffect(() => {
    updatePresence({ activeTab });
  }, [activeTab, updatePresence]);
  // =============================================================
  const [formData, setFormData] = useState<TorFormData>({
    title: initialData?.title || "",
    description: initialData?.description || "",
    number: initialData?.number,
    bidangId: bidangId || initialData?.bidangId,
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
    ppnRate: initialData?.ppnRate ?? 11, // Default PPN to 11%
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

  // Pre-submit AI Analysis Modal state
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

  // Check if there are unsaved changes
  const hasUnsavedChanges = useMemo(() => {
    if (!lastSaveDataRef.current) return false;
    return JSON.stringify(formData) !== lastSaveDataRef.current;
  }, [formData, lastSaved]);
  
  // Modal hooks
  const alertModal = useAlertModal();
  const confirmModal = useConfirmModal();
  
  // Per-tab editing state
  const [tabEditingState, setTabEditingState] = useState<Record<TabId, boolean>>(() => ({
    "informasi-umum": !isViewOnly,
    "pendahuluan": false,
    "tahapan-pekerjaan": false,
    "usulan": false,
    "lembar-pengesahan": false,
    // Lampiran dapat diunggah langsung saat membuat/mengedit TOR.
    // Sebelumnya false membuat kontrol upload tidak dirender sebelum tombol Edit
    // pada toolbar tab ditekan.
    "lampiran": !isViewOnly,
  }));

  // Initialize dates on client-side and set initial save state reference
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

  // Helper function to convert ISO date string to YYYY-MM-DD
  const formatDateForInput = (dateString: string | null | undefined): string => {
    if (!dateString) return "";
    try {
      // Handle both ISO strings and already formatted dates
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

  // Reload data from database
  const reloadData = useCallback(async () => {
    if (!torId) return;
    
    setIsReloading(true);
    try {
      console.log('🔄 Reloading data from database...');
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
        ppnRate: freshData.ppnRate ?? 11, // Default PPN to 11%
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
      
      // Update last saved data reference
      lastSaveDataRef.current = JSON.stringify(reloadedFormData);
      
      console.log('✅ Data reloaded successfully');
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
    // Don't save in view-only mode
    if (isViewOnly) {
      console.log('⚠️ Save skipped: view-only mode');
      return;
    }
    
    if (!isAutoSave) setIsSaving(true);

    try {
      const url = torId ? `/api/tor/${torId}` : "/api/tor";
      const method = torId ? "PUT" : "POST";
      const isCreatingNew = !torId; // Track if this is first save

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to save");
      }

      const responseData = await response.json();
      const savedTor = responseData.data || responseData;
      setLastSaved(new Date());
      
      const savedFormData = {
        title: savedTor.title || "",
        description: savedTor.description || "",
        number: savedTor.number,
        bidangId: savedTor.bidangId,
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
        ppnRate: savedTor.ppnRate ?? 11, // Default PPN to 11%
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

      // Update last saved data reference with exactly what we put in formData!
      lastSaveDataRef.current = JSON.stringify(savedFormData);
      
      // ✅ FIX: Redirect to edit mode after first save to prevent duplicates
      if (isCreatingNew) {
        console.log(`✅ TOR created with ID ${savedTor.id}, redirecting to edit mode...`);
        if (!isAutoSave) {
          alertModal.showAlert('ToR created successfully! Redirecting...', 'success');
        }
        // Redirect to edit mode - this prevents duplicate creation on subsequent saves
        router.push(`/tor/create?id=${savedTor.id}`);
        return; // Exit early, page will reload in edit mode
      }
      
      // Update form data with saved response (only for updates)
      setFormData(savedFormData);

      setLastSaved(new Date());
      console.log('✅ ToR saved successfully at:', new Date().toISOString());
      
      if (!isAutoSave) {
        alertModal.showAlert('ToR saved successfully!', 'success');
        if (activeTab !== "informasi-umum") {
          setTabEditingState(prev => ({ ...prev, [activeTab]: false }));
        }
      } else {
        console.log('💾 Auto-saved at', new Date().toLocaleTimeString());
      }
    } catch (error: any) {
      console.error("❌ Save error:", error);
      if (!isAutoSave) {
        alertModal.showAlert(error.message || "Failed to save ToR", 'error');
      }
    } finally {
      if (!isAutoSave) setIsSaving(false);
    }
  }, [torId, formData, router, activeTab, alertModal, isViewOnly, formatDateForInput]);

  // ✅ FIX: Debounced auto-save (saves 3 seconds after last change)
  useEffect(() => {
    if (!torId) return; // Only auto-save for existing TORs

    // Clear previous timeout
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Check if data has changed
    const currentData = JSON.stringify(formData);
    if (currentData === lastSaveDataRef.current) {
      return; // No changes, skip
    }

    // Set new timeout
    saveTimeoutRef.current = setTimeout(() => {
      console.log('⏰ Triggering auto-save...');
      handleSave(true);
    }, 3000); // 3 seconds after last change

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

      // Jika fitur AI dinonaktifkan oleh Admin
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
    // Validation
    if (!formData.title || !formData.background || !formData.objective) {
      alertModal.showAlert(
        "Please fill in required fields: Title, Background, and Objective",
        "warning"
      );
      return;
    }

    // Tampilkan popup pilihan (Analisa AI Dulu atau Langsung Submit), tidak otomatis auto-analyze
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
      console.log('📥 Starting export...');
      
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
      
      console.log('✅ Export successful!');
      saveAs(blob, filename);
      
      console.log('🔄 Reloading data after export...');
      await reloadData();
    } catch (error) {
      console.error('❌ Export error:', error);
      alertModal.showAlert('Failed to export ToR', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className={isViewOnly ? "text-white" : "min-h-screen neu-bg px-6 py-10 text-white"}>
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl md:text-3xl font-bold text-white">
            {isViewOnly ? "Detail Dokumen TOR" : torId ? "Edit TOR" : "Create New TOR"}
          </h1>
          {/* Presence indicator — hanya tampil jika ada torId (mode edit) */}
          {torId && (
            <CollabPresence
              collaborators={collaborators}
              connected={connected}
              currentUserName={currentUserName}
              currentUserColor={userColor}
            />
          )}
        </div>

        {/* Info Card */}
        {!isViewOnly && (
          <div className="neu-card p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
              <div className="space-y-2">
                <div className="text-xs uppercase tracking-wider text-gray-400">Nomor TOR</div>
                <div className="text-2xl font-bold text-[#42ff6b]">
                  {formData.number || "TOR-XXXX-XXX"}
                </div>
                <div className="text-lg font-medium text-gray-100">{formData.program || formData.title || "Untitled"}</div>
                <div className="text-sm text-gray-400">
                  Bidang: {bidangName || "-"} | Creator: {creatorName || "-"}
                </div>
              </div>

              <div className="sm:text-right space-y-2">
                <div className="inline-block px-3.5 py-1 neu-inset-sm text-[#42ff6b] text-xs font-semibold">
                  STATUS: {formData.statusStage || "DRAFT"}
                </div>
                <div className="text-sm text-gray-300">
                  Tgl Pembuatan: {formatDate(formData.creationDate)}
                </div>
                <div className="text-sm text-gray-300">
                  Nilai Anggaran: <span className="text-[#42ff6b] font-semibold">{formatCurrency(formData.budgetAmount || undefined, formData.budgetCurrency || undefined)}</span>
                </div>
                {/* Only show Export button when user has EXPORT role */}
                {!isViewOnly && hasExportRole && (
                  <button
                    type="button"
                    onClick={handleExport}
                    disabled={!torId || isExporting}
                    className="mt-2 px-4 py-2 neu-btn-accent text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 sm:ml-auto"
                  >
                    {isExporting ? (
                      <>
                        <svg className="animate-spin" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                        </svg>
                        Exporting...
                      </>
                    ) : (
                      <>
                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                          <polyline points="7 10 12 15 17 10" />
                          <line x1="12" y1="15" x2="12" y2="3" />
                        </svg>
                        Export Word
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>

            {lastSaved && (
              <div className="mt-4 text-xs text-gray-400 flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-[#42ff6b] rounded-full animate-pulse"></span>
                Last saved: {lastSaved.toLocaleTimeString()}
              </div>
            )}
          </div>
        )}

        {/* Field Comments / Revision Summary Banner */}
        {(fieldComments.length > 0 || canComment) && (
          <div className="neu-card border border-amber-500/30 p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 neu-inset-sm flex items-center justify-center text-amber-400 shrink-0">
                  <MessageSquare size={18} />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-amber-300">
                    Komentar & Catatan Revisi per Field{" "}
                    {fieldComments.length > 0 && (
                      <span className="ml-1.5 inline-flex items-center px-2.5 py-0.5 neu-inset-sm text-xs font-medium text-amber-300">
                        {unresolvedComments.length} perlu revisi / {fieldComments.length} total
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-gray-300 mt-0.5">
                    {canComment
                      ? "Klik tombol (+) di sebelah kanan setiap field untuk menambahkan komentar atau catatan revisi. Semua komentar akan terangkum otomatis saat Anda menekan tombol Revisi."
                      : "Klik pada daftar komentar di bawah untuk langsung menuju ke field yang perlu direvisi."}
                  </p>
                </div>
              </div>

              {fieldComments.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowCommentsSummary((prev) => !prev)}
                  className="neu-btn inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-amber-300 shrink-0"
                >
                  {showCommentsSummary ? (
                    <>
                      Sembunyikan <ChevronUp size={14} />
                    </>
                  ) : (
                    <>
                      Lihat Daftar ({fieldComments.length}) <ChevronDown size={14} />
                    </>
                  )}
                </button>
              )}
            </div>

            {showCommentsSummary && fieldComments.length > 0 && (
              <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 md:grid-cols-2 gap-3 max-h-60 overflow-y-auto">
                {fieldComments.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => jumpToFieldComment(item)}
                    className={`text-left p-3 neu-card-sm border transition flex flex-col gap-1 ${
                      item.resolved
                        ? "border-emerald-500/30 hover:border-emerald-400/50"
                        : "border-amber-500/30 hover:border-amber-400/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-white truncate">
                        [{item.tabLabel}] {item.fieldLabel}
                      </span>
                      <span
                        className={`px-2 py-0.5 neu-inset-sm text-[10px] font-medium shrink-0 ${
                          item.resolved
                            ? "text-[#42ff6b]"
                            : "text-amber-300"
                        }`}
                      >
                        {item.resolved ? "✓ Selesai" : "Perlu Revisi"}
                      </span>
                    </div>
                    <p
                      className={`text-xs line-clamp-2 ${
                        item.resolved ? "line-through text-gray-500" : "text-gray-200"
                      }`}
                    >
                      {item.comment}
                    </p>
                    <span className="text-[10px] text-gray-400">
                      Oleh {item.authorName}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab Navigation */}
        <div className="neu-inset p-2 flex gap-2 overflow-x-auto">
          {tabs.map((tab) => {
            const tabComments = fieldComments.filter(
              (c) =>
                c.tabId === tab.id ||
                Boolean(TAB_FIELD_MAP[tab.id]?.includes(c.fieldKey))
            );
            const tabUnresolved = tabComments.filter((c) => !c.resolved).length;
            return (
              <button
                key={tab.id}
                onClick={async () => {
                  if (isChangingTab) return;
                  setIsChangingTab(true);
                  // Small delay for better UX
                  await new Promise(resolve => setTimeout(resolve, 200));
                  setActiveTab(tab.id);
                  setIsChangingTab(false);
                }}
                disabled={isChangingTab}
                className={`px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2 ${
                  activeTab === tab.id
                    ? "neu-btn-accent font-semibold"
                    : "text-gray-300 hover:text-white hover:bg-white/5"
                }`}
              >
                {isChangingTab ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="animate-spin">⟳</span>
                    {tab.label}
                  </span>
                ) : (
                  tab.label
                )}
                {tabComments.length > 0 && (
                  <span
                    title={
                      tabUnresolved > 0
                        ? `${tabUnresolved} revisi pada ${tab.label}`
                        : `Semua (${tabComments.length}) revisi pada ${tab.label} selesai`
                    }
                    className={`inline-flex items-center justify-center min-w-[22px] h-[22px] px-1.5 rounded-full text-xs font-bold shrink-0 shadow-md ${
                      tabUnresolved > 0
                        ? "bg-red-600 text-white ring-2 ring-red-400/50 shadow-[0_2px_8px_rgba(220,38,38,0.55)]"
                        : "bg-emerald-600 text-white ring-2 ring-emerald-400/40"
                    }`}
                  >
                    {tabUnresolved > 0 ? tabUnresolved : "✓"}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="neu-form-scope bg-[#eef2f7] text-gray-900 rounded-2xl border border-white/20 shadow-[9px_9px_20px_#16181b,-9px_-9px_20px_#32363d] min-h-[500px]">
          {activeTab !== "informasi-umum" && !isViewOnly && (
            <div className="flex justify-end p-4 pb-0">
              <button
                onClick={async () => {
                  const isCurrentlyEditing = tabEditingState[activeTab];
                  if (isCurrentlyEditing) {
                    confirmModal.showConfirm(
                      'Batalkan perubahan? Data yang belum disimpan akan hilang.',
                      async () => {
                        await reloadData();
                        setTabEditingState(prev => ({ ...prev, [activeTab]: false }));
                      },
                      'warning'
                    );
                  } else {
                    setTabEditingState(prev => ({ ...prev, [activeTab]: true }));
                  }
                }}
                disabled={isReloading}
                className={`px-4 py-2 rounded-xl flex items-center gap-2 transition text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed ${
                  tabEditingState[activeTab]
                    ? "bg-red-100 text-red-700 hover:bg-red-200 border border-red-300 shadow-sm"
                    : "bg-blue-600 text-white hover:bg-blue-700 shadow-md"
                }`}
              >
                {isReloading ? (
                  <>
                    <span className="animate-spin">⟳</span>
                    Loading...
                  </>
                ) : tabEditingState[activeTab] ? (
                  <>
                    <X size={16} />
                    Cancel Edit
                  </>
                ) : (
                  <>
                    <Edit size={16} />
                    Edit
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
                  creatorName={creatorName}
                  creatorPosition={creatorPosition}
                  // Teruskan props kolaborasi ke semua tab
                  ydoc={ydoc}
                  awarenessProvider={provider}
                  collabUser={{ name: currentUserName, color: userColor }}
                />
              )}
            </FieldCommentProvider>
          </div>
        </div>

        {/* Action Buttons */}
        {!isViewOnly && (
          <div className="flex justify-between items-center mt-6">
            <button
              onClick={() => router.push("/tor")}
              className="neu-btn px-6 py-2.5 text-gray-300 hover:text-white font-medium"
            >
              Cancel
            </button>

            <div className="flex gap-3">
              {tabEditingState[activeTab] && activeTab !== "informasi-umum" && (
                <button
                  onClick={() => handleSave(false)}
                  disabled={isSaving}
                  className={`px-6 py-2.5 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 ${
                    hasUnsavedChanges
                      ? "neu-btn-accent"
                      : "neu-btn text-gray-300"
                  }`}
                >
                  {isSaving ? "Saving..." : "Save Draft"}
                </button>
              )}
              {activeTab === "informasi-umum" && (
                <button
                  onClick={() => handleSave(false)}
                  disabled={isSaving}
                  className={`px-6 py-2.5 rounded-xl font-semibold transition-all duration-200 disabled:opacity-50 ${
                    hasUnsavedChanges
                      ? "neu-btn-accent"
                      : "neu-btn text-gray-300"
                  }`}
                >
                  {isSaving ? "Saving..." : "Save Draft"}
                </button>
              )}

              {torId && (formData.statusStage === "DRAFT" || formData.statusStage === "REVISE") && (
                <>
                  <button
                    type="button"
                    onClick={handleManualAnalyze}
                    disabled={aiAnalyzing || submitting}
                    className="neu-btn px-5 py-2.5 text-[#42ff6b] border border-[#42ff6b]/40 font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {aiAnalyzing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    {aiAnalyzing ? "Analyzing..." : "Analyze AI"}
                  </button>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    disabled={submitting || aiAnalyzing}
                    className="neu-btn px-6 py-2.5 text-blue-400 border border-blue-500/40 font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? "Submitting..." : "Submit for Approval"}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
      
      {/* Modals */}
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

      {/* Popup Pilihan Sebelum Submit (Analisa AI Dulu atau Langsung Submit) */}
      <Modal
        isOpen={submitChoiceModalOpen}
        onClose={() => {
          if (!submitting) setSubmitChoiceModalOpen(false);
        }}
        title="Konfirmasi Submit TOR"
        size="md"
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl neu-inset-sm flex items-center justify-center text-[#42ff6b] shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <p className="text-sm text-gray-200 leading-relaxed">
                Apakah Anda ingin menjalankan <strong>Analisa AI</strong> terlebih dahulu sebelum
                mengirim TOR ini ke tahap approval?
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                AI akan membantu mengecek inkonsistensi angka &amp; RAB, kelengkapan tahapan/pengesahan,
                serta typo di Tab 1–6. Setelah disubmit, dokumen tidak dapat diedit lagi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-white/10">
            <button
              type="button"
              onClick={() => setSubmitChoiceModalOpen(false)}
              disabled={submitting}
              className="neu-btn px-4 py-2 text-xs text-gray-300 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              Batal
            </button>

            <button
              type="button"
              onClick={() => runPreSubmitAiAnalysis(true)}
              disabled={submitting}
              className="neu-btn px-4 py-2 text-xs font-semibold text-[#42ff6b] border border-[#42ff6b]/40 hover:bg-[#42ff6b]/10 flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Analisa AI Dulu
            </button>

            <button
              type="button"
              onClick={async () => {
                setSubmitChoiceModalOpen(false);
                await executeActualSubmit();
              }}
              disabled={submitting}
              className="neu-btn-accent px-4 py-2 text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              {submitting ? "Mengirim..." : "Langsung Submit"}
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
    </div>
  );
}