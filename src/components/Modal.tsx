"use client";

import { useEffect } from "react";
import { X, AlertCircle, CheckCircle, Info, AlertTriangle } from "lucide-react";

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: "sm" | "md" | "lg";
}

export function Modal({ isOpen, onClose, title, children, size = "md" }: ModalProps) {
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 text-[#111827]"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative bg-white border border-[#e5e7eb] rounded-xl shadow-lg ${sizeClasses[size]} w-full max-h-[90vh] flex flex-col overflow-hidden`}
        onClick={(e) => e.stopPropagation()}
      >
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-[#e5e7eb] shrink-0">
            <h2 className="text-base font-semibold text-[#111827]">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  message: string;
  type?: "success" | "error" | "warning" | "info";
}

export function AlertModal({
  isOpen,
  onClose,
  title,
  message,
  type = "info",
}: AlertModalProps) {
  const icons = {
    success: <CheckCircle className="w-8 h-8 text-[#16a34a]" />,
    error: <AlertCircle className="w-8 h-8 text-[#dc2626]" />,
    warning: <AlertTriangle className="w-8 h-8 text-[#d97706]" />,
    info: <Info className="w-8 h-8 text-[#2563eb]" />,
  };

  const defaultTitles = {
    success: "Berhasil",
    error: "Terjadi Kesalahan",
    warning: "Peringatan",
    info: "Informasi",
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="shrink-0 mt-0.5">{icons[type]}</div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-semibold text-[#111827]">
              {title || defaultTitles[type]}
            </h3>
            <p className="text-sm text-[#4b5563] whitespace-pre-line">{message}</p>
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] cursor-pointer"
          >
            OK
          </button>
        </div>
      </div>
    </Modal>
  );
}

export interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: "danger" | "warning" | "info";
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  type = "info",
}: ConfirmModalProps) {
  const icons = {
    danger: <AlertCircle className="w-8 h-8 text-[#dc2626]" />,
    warning: <AlertTriangle className="w-8 h-8 text-[#d97706]" />,
    info: <Info className="w-8 h-8 text-[#2563eb]" />,
  };

  const confirmButtonClasses = {
    danger: "bg-[#dc2626] text-white hover:bg-[#b91c1c]",
    warning: "bg-[#111827] text-white hover:bg-[#1f2937]",
    info: "bg-[#111827] text-white hover:bg-[#1f2937]",
  };

  const handleConfirm = () => {
    onConfirm();
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="sm">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <div className="shrink-0 mt-0.5">{icons[type]}</div>
          <div className="space-y-1 min-w-0">
            <h3 className="text-base font-semibold text-[#111827]">
              {title || "Konfirmasi"}
            </h3>
            <p className="text-sm text-[#4b5563] whitespace-pre-line">{message}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`h-9 px-4 text-sm font-medium rounded-lg cursor-pointer ${confirmButtonClasses[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}

export interface PromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (value: string) => void;
  title?: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  confirmText?: string;
  cancelText?: string;
}

import React from "react";

export function PromptModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  defaultValue = "",
  placeholder = "",
  confirmText = "Simpan",
  cancelText = "Batal",
}: PromptModalProps) {
  const [value, setValue] = React.useState(defaultValue);

  useEffect(() => {
    if (isOpen) {
      setValue(defaultValue);
    }
  }, [isOpen, defaultValue]);

  const handleConfirm = () => {
    onConfirm(value);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title || "Input"} size="sm">
      <div className="space-y-4">
        <p className="text-sm text-[#4b5563] whitespace-pre-line">{message}</p>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleConfirm();
          }}
          placeholder={placeholder}
          className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
          autoFocus
        />
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] cursor-pointer"
          >
            {cancelText}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] cursor-pointer"
          >
            {confirmText}
          </button>
        </div>
      </div>
    </Modal>
  );
}
