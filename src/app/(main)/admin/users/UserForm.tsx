"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export type PositionOption = {
  id: number;
  label: string;
};

type UserFormProps = {
  mode: "create" | "edit";
  positions: PositionOption[];
  initialData?: {
    id?: number;
    name: string;
    username: string;
    email: string;
    positionId: number | null;
    isSuperAdmin: boolean;
    isActive: boolean;
  };
};

export default function UserForm({ mode, positions, initialData }: UserFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name ?? "");
  const [username, setUsername] = useState(initialData?.username ?? "");
  const [email, setEmail] = useState(initialData?.email ?? "");
  const [password, setPassword] = useState("");
  const [positionId, setPositionId] = useState<number | "">(
    initialData?.positionId ?? ""
  );
  const [isSuperAdmin, setIsSuperAdmin] = useState(
    initialData?.isSuperAdmin ?? false
  );
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = mode === "edit";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!name || !username || !email || !positionId) {
        setError("Nama, username, email, dan jabatan wajib diisi.");
        setLoading(false);
        return;
      }

      const payload: any = {
        name,
        username,
        email,
        positionId: Number(positionId),
        isSuperAdmin,
        isActive,
      };

      if (password.trim()) {
        payload.password = password;
      }

      const url =
        isEdit && initialData?.id
          ? `/api/admin/users/${initialData.id}`
          : "/api/admin/users";
      const method = isEdit && initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Terjadi kesalahan saat menyimpan user.");
        setLoading(false);
        return;
      }

      router.push("/admin");
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5 md:col-span-2">
          <label className="block text-xs font-medium text-[#374151]">Nama</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nama lengkap"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Username</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="username"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Email</label>
          <input
            type="email"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@plnindonesiapower.com"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">
            Password {isEdit && <span className="text-[#6b7280]">(kosongkan jika tidak diubah)</span>}
          </label>
          <input
            type="password"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={isEdit ? "Kosongkan jika tetap" : "Minimal 6 karakter"}
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Jabatan</label>
          <select
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] focus:border-[#111827] focus:outline-none"
            value={positionId}
            onChange={(e) =>
              setPositionId(e.target.value ? Number(e.target.value) : "")
            }
          >
            <option value="" disabled>
              Pilih jabatan
            </option>
            {positions.map((pos) => (
              <option key={pos.id} value={pos.id}>
                {pos.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex flex-wrap gap-6 text-sm text-[#374151]">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-[#111827]"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Aktif</span>
        </label>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-[#111827]"
            checked={isSuperAdmin}
            onChange={(e) => setIsSuperAdmin(e.target.checked)}
          />
          <span>Super Admin</span>
        </label>
      </div>

      {error && (
        <div className="px-3 py-2 rounded-lg bg-[#fef2f2] border border-[#fecaca] text-xs text-[#b91c1c]">
          {error}
        </div>
      )}

      <div className="flex gap-2 pt-3 border-t border-[#e5e7eb]">
        <button
          type="submit"
          disabled={loading}
          className="h-9 px-4 bg-[#111827] text-white rounded-lg text-sm font-medium hover:bg-[#1f2937] disabled:opacity-50 cursor-pointer"
        >
          {loading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat User"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] cursor-pointer"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
