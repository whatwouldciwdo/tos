"use client";

import { useEffect, useState } from "react";
import { X, Eye, EyeOff } from "lucide-react";

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  userData: {
    name: string;
    username: string;
    email: string;
    position: string;
    bidang: string;
  };
  onUpdate: (data: {
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => Promise<void>;
}

export default function ProfileModal({
  isOpen,
  onClose,
  userData,
  onUpdate,
}: ProfileModalProps) {
  const [email, setEmail] = useState(userData.email);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmingPassword, setConfirmingPassword] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setEmail(userData.email);
      setError("");
      setSuccess("");
      setConfirmingPassword(false);
    }
  }, [isOpen, userData.email]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "unset";
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async () => {
    setError("");
    setSuccess("");

    if (!email) {
      setError("Email wajib diisi.");
      return;
    }

    if (isChangingPassword) {
      if (!currentPassword) {
        setError("Password saat ini wajib diisi.");
        return;
      }
      if (!newPassword) {
        setError("Password baru wajib diisi.");
        return;
      }
      if (newPassword.length < 6) {
        setError("Password baru minimal 6 karakter.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("Konfirmasi password tidak cocok.");
        return;
      }

      if (!confirmingPassword) {
        setConfirmingPassword(true);
        return;
      }
    }

    await performUpdate();
  };

  const performUpdate = async () => {
    setIsSaving(true);
    try {
      const updateData: {
        email: string;
        currentPassword?: string;
        newPassword?: string;
      } = { email };

      if (isChangingPassword) {
        updateData.currentPassword = currentPassword;
        updateData.newPassword = newPassword;
      }

      await onUpdate(updateData);

      setSuccess("Profil berhasil diperbarui.");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setIsChangingPassword(false);
      setConfirmingPassword(false);

      setTimeout(() => {
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(err.message || "Gagal memperbarui profil.");
      setConfirmingPassword(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        className="relative bg-white border border-[#e5e7eb] rounded-xl shadow-lg w-full max-w-md max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-5 py-4 border-b border-[#e5e7eb] shrink-0">
          <h2 className="text-base font-semibold text-[#111827]">
            {confirmingPassword ? "Konfirmasi Ganti Password" : "Pengaturan Profil"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-4">
          {error && (
            <div className="px-3 py-2 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-[#b91c1c] text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="px-3 py-2 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-[#15803d] text-sm">
              {success}
            </div>
          )}

          {confirmingPassword ? (
            <p className="text-sm text-[#4b5563]">
              Yakin ingin mengganti password? Anda harus memakai password baru pada login berikutnya.
            </p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-medium text-[#6b7280] mb-1">
                  Nama
                </label>
                <input
                  type="text"
                  value={userData.name}
                  disabled
                  className="w-full h-9 px-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-sm text-[#374151] cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#6b7280] mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    value={userData.username}
                    disabled
                    className="w-full h-9 px-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-sm text-[#374151] cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6b7280] mb-1">
                    Bidang
                  </label>
                  <input
                    type="text"
                    value={userData.bidang}
                    disabled
                    className="w-full h-9 px-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-sm text-[#374151] cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6b7280] mb-1">
                  Jabatan
                </label>
                <input
                  type="text"
                  value={userData.position}
                  disabled
                  className="w-full h-9 px-3 bg-[#f9fafb] border border-[#e5e7eb] rounded-lg text-sm text-[#374151] cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#374151] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-[#e5e7eb]">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-[#111827]">
                    Ganti Password
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingPassword(!isChangingPassword);
                      setCurrentPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setError("");
                    }}
                    className="text-xs font-medium text-[#2563eb] hover:underline cursor-pointer"
                  >
                    {isChangingPassword ? "Batal ganti" : "Ubah"}
                  </button>
                </div>

                {isChangingPassword && (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Password Saat Ini
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPassword ? "text" : "password"}
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full h-9 px-3 pr-9 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Tampilkan password saat ini"
                          onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                        >
                          {showCurrentPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Password Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full h-9 px-3 pr-9 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Tampilkan password baru"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                        >
                          {showNewPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-[#374151] mb-1">
                        Konfirmasi Password Baru
                      </label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full h-9 px-3 pr-9 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
                        />
                        <button
                          type="button"
                          aria-label="Tampilkan konfirmasi password"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#111827] cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 px-5 py-3.5 border-t border-[#e5e7eb] bg-[#f9fafb] shrink-0">
          <button
            type="button"
            onClick={confirmingPassword ? () => setConfirmingPassword(false) : onClose}
            disabled={isSaving}
            className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] disabled:opacity-50 cursor-pointer"
          >
            {confirmingPassword ? "Kembali" : "Batal"}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="h-9 px-4 bg-[#111827] text-white rounded-lg text-sm font-medium hover:bg-[#1f2937] disabled:opacity-50 cursor-pointer"
          >
            {isSaving
              ? "Menyimpan..."
              : confirmingPassword
              ? "Ya, Ganti Password"
              : "Simpan Perubahan"}
          </button>
        </div>
      </div>
    </div>
  );
}
