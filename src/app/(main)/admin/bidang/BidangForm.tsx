"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

type BidangFormProps = {
  mode: "create" | "edit";
  initialData?: {
    id?: number;
    name: string;
    code: string;
    isActive: boolean;
  };
};

export default function BidangForm({ mode, initialData }: BidangFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name ?? "");
  const [code, setCode] = useState(initialData?.code ?? "");
  const [isActive, setIsActive] = useState(initialData?.isActive ?? true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEdit = mode === "edit";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (!name || !code) {
        setError("Nama dan kode wajib diisi.");
        setLoading(false);
        return;
      }

      const url =
        isEdit && initialData?.id
          ? `/api/admin/bidang/${initialData.id}`
          : "/api/admin/bidang";
      const method = isEdit && initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, isActive }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Terjadi kesalahan saat menyimpan bidang.");
        setLoading(false);
        return;
      }

      router.push("/admin/bidang");
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Nama Bidang</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Bidang Outage"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Kode</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Contoh: OUTAGE"
          />
        </div>
      </div>

      <label className="inline-flex items-center gap-2 text-sm text-[#374151] cursor-pointer">
        <input
          type="checkbox"
          className="h-4 w-4 rounded accent-[#111827]"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
        />
        <span>Aktif</span>
      </label>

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
          {loading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Bidang"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/bidang")}
          className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] cursor-pointer"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
