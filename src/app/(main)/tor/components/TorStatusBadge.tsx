"use client";

interface TorStatusBadgeProps {
  status: string;
  isFinalApproved?: boolean;
  className?: string;
}

const statusConfig: Record<string, { label: string; className: string }> = {
  DRAFT: {
    label: "Draft",
    className: "bg-[#f3f4f6] text-[#4b5563] border-[#e5e7eb]",
  },
  APPROVAL_1: {
    label: "Approval 1",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  APPROVAL_2: {
    label: "Approval 2",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  APPROVAL_3: {
    label: "Approval 3",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  APPROVAL_4: {
    label: "Approval 4",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  APPROVAL_4_1: {
    label: "Final Approval",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  REVISE: {
    label: "Perlu Revisi",
    className: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
  },
  APPROVED: {
    label: "Disetujui",
    className: "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]",
  },
  REJECTED: {
    label: "Ditolak",
    className: "bg-[#fef2f2] text-[#b91c1c] border-[#fecaca]",
  },
};

export default function TorStatusBadge({
  status,
  isFinalApproved = false,
  className = "",
}: TorStatusBadgeProps) {
  const effectiveStatus = isFinalApproved ? "APPROVED" : status;
  const config = statusConfig[effectiveStatus] || {
    label: status.replace(/_/g, " "),
    className: "bg-[#f3f4f6] text-[#4b5563] border-[#e5e7eb]",
  };

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium border whitespace-nowrap ${config.className} ${className}`}
    >
      {config.label}
    </span>
  );
}
