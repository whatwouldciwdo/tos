import type * as Y from "yjs";

export interface DirectorProposal {
  id: string;
  name: string; // Nama jabatan Direksi Pekerjaan
}

export interface FieldDirectorProposal {
  id: string;
  name: string; // Nama jabatan Direksi Lapangan
}

export interface ApprovalSignature {
  id: string;
  role: string;  // "Dibuat oleh", "Diperiksa oleh", "Disetujui oleh"
  name: string;
  position: string;
  date: string;
}

export interface ColumnConfig {
  key: string;
  label: string;
  width?: string;
}

export interface TechnicalParticular {
  id: string;
  [key: string]: string;
}

export interface InspectionTestingPlan {
  id: string;
  [key: string]: string;
}

export interface DocumentRequestSheet {
  id: string;
  [key: string]: string;
}

export interface PerformanceGuarantee {
  id: string;
  [key: string]: string;
}

export type WorkflowMode = "TEMPLATE" | "CUSTOM";

export interface CustomWorkflowStepItem {
  stepNumber: number;
  positionId: number;
  positionName: string;
  label: string;
  userName?: string | null;
  statusStage?: string;
  isLastStep?: boolean;
}

export interface PositionOption {
  id: number;
  name: string;
  userName?: string | null;
  bidangId: number | null;
  bidangName: string | null;
  isGlobal: boolean;
}

export interface BidangWorkflowTemplate {
  bidangId: number;
  workflowName: string;
  steps: CustomWorkflowStepItem[];
}

export interface TorFormData {
  id?: number;
  number?: string;
  title: string;
  description?: string;
  bidangId?: number;
  workflowMode?: WorkflowMode;
  customWorkflowSteps?: CustomWorkflowStepItem[];
  
  // Tab 1: Informasi Umum
  creationDate?: string;
  creationYear?: number;
  budgetType?: string;
  workType?: string;
  program?: string;
  rkaYear?: number;
  projectStartDate?: string;
  projectEndDate?: string;
  executionYear?: number;
  materialJasaValue?: number;
  budgetCurrency?: string | null;
  budgetAmount?: number | null;
  coverImage?: string | null;
  
  // Tab 2: Pendahuluan
  introduction?: string;
  background?: string;
  objective?: string;
  scope?: string;
  warranty?: string;
  acceptanceCriteria?: string;
  
  // Tab 3: Tahapan Pekerjaan
  duration?: number;
  durationUnit?: string;
  technicalSpec?: string;
  workStages?: WorkStagesTable;
  workStagesExplanation?: string;
  deliveryRequirements?: string;
  handoverPoint?: string;
  handoverMechanism?: string;
  generalProvisions?: string;
  deliveryPoint?: string; // Deprecated: use handoverPoint
  deliveryMechanism?: string; // Deprecated: use handoverMechanism
  
  // Tab 4: Usulan
  directorProposals?: DirectorProposal[];
  fieldDirectorProposals?: FieldDirectorProposal[];
  vendorRequirements?: string; // TiptapEditor HTML
  procurementMethod?: string; // TiptapEditor HTML
  paymentTerms?: string; // TiptapEditor HTML
  penaltyRules?: string; // TiptapEditor HTML
  otherRequirements?: string; // TiptapEditor HTML
  riskAssessment?: string; // TiptapEditor HTML
  revisionTermOfReference?: string;
  subtotal?: number;
  ppn?: number;
  ppnRate?: number; // Percentage, e.g. 11 for 11%
  ppnIncluded?: boolean;
  pph?: number;
  grandTotal?: number;
  
  // Tab 5: Lembar Pengesahan
  approvalSignatures?: ApprovalSignature[];
  
  // Deprecated: kept for backward compatibility
  directorProposal?: string;
  fieldDirectorProposal?: string;
  
  // Tab 6: Lampiran
  technicalParticulars?: TechnicalParticular[];
  inspectionTestingPlans?: InspectionTestingPlan[];
  documentRequestSheets?: DocumentRequestSheet[];
  performanceGuarantees?: PerformanceGuarantee[];
  attachments?: TorAttachment[];
  fieldComments?: TorFieldComment[];
  
  budgetItems?: BudgetItem[];
  
  statusStage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TorFieldComment {
  id: string;
  fieldKey: string;
  fieldLabel: string;
  tabId: TabId;
  tabLabel: string;
  comment: string;
  authorId: number;
  authorName: string;
  authorPosition: string;
  stepNumber?: number;
  statusStage?: string;
  resolved?: boolean;
  resolvedAt?: string;
  resolvedByName?: string;
  createdAt: string;
}

export interface TorAttachment {
  id: string;
  name: string;
  url: string;
  filename: string;
  type: string;
  size: number;
}

export interface BudgetItem {
  id?: number;
  item: string;
  description?: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  totalPrice: number;
  orderIndex?: number;
}

export interface WorkStagesTable {
  years: WorkStageYear[];
  rows: WorkStageRow[];
}

export interface WorkStageYear {
  id: string;
  label: string; // e.g. "2025", "2026"
  months: string[];
}

export interface WorkStageRow {
  id: string;
  no: number;
  description: string;
  schedule: Record<string, Record<number, boolean>>; // yearId -> monthIndex (0-11) -> isActive
}

export interface Tor extends TorFormData {
  id: number;
  number: string;
  bidang?: {
    id: number;
    name: string;
    code?: string;
  };
  creator?: {
    id: number;
    name: string;
    position?: {
      name: string;
    };
  };
  currentStepNumber: number;
  statusStage: string;
  isFinalApproved: boolean;
  isExported: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TabId = 
  | "informasi-umum"
  | "pendahuluan"
  | "tahapan-pekerjaan"
  | "usulan"
  | "lembar-pengesahan"
  | "lampiran";

export interface Tab {
  id: TabId;
  label: string;
  component: React.ComponentType<TabProps>;
}

export interface BidangOption {
  id: number;
  name: string;
  code?: string | null;
}

export interface TabProps {
  formData: TorFormData;
  onChange: (data: Partial<TorFormData>) => void;
  errors?: Record<string, string>;
  isEditing?: boolean;
  // Optional; tabs work normally when omitted
  ydoc?: Y.Doc | null;
  awarenessProvider?: any;
  collabUser?: { name: string; color: string };
  torId?: number;
  bidangId?: number;
  bidangOptions?: BidangOption[];
  canSelectBidang?: boolean;
  creatorName?: string;
  creatorPosition?: string;
  effectiveWorkflowSteps?: CustomWorkflowStepItem[];
}