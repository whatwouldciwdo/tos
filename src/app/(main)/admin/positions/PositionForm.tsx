"use client";

import { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export type BidangOption = {
  id: number;
  name: string;
};

type PositionFormProps = {
  mode: "create" | "edit";
  bidangOptions: BidangOption[];
  initialData?: {
    id?: number;
    name: string;
    code: string | null;
    bidangId: number | null;
    isGlobal: boolean;
    levelOrder: number | null;
    isActive: boolean;
  };
};

export default function PositionForm({
  mode,
  bidangOptions,
  initialData,
}: PositionFormProps) {
  const router = useRouter();
  const [name, setName] = useState(initialData?.name ?? "");
  const [code, setCode] = useState(initialData?.code ?? "");
  const [isGlobal, setIsGlobal] = useState(initialData?.isGlobal ?? false);
  const [bidangId, setBidangId] = useState<number | "">(
    initialData?.bidangId ?? ""
  );
  const [levelOrder, setLevelOrder] = useState(
    initialData?.levelOrder != null ? String(initialData.levelOrder) : ""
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
      if (!name) {
        setError("Nama jabatan wajib diisi.");
        setLoading(false);
        return;
      }

      const payload: any = {
        name,
        code: code || null,
        isGlobal,
        isActive,
        bidangId: !isGlobal && bidangId ? Number(bidangId) : null,
      };

      if (levelOrder !== "") {
        payload.levelOrder = Number(levelOrder);
      }

      const url =
        isEdit && initialData?.id
          ? `/api/admin/positions/${initialData.id}`
          : "/api/admin/positions";
      const method = isEdit && initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.message || "Terjadi kesalahan saat menyimpan jabatan.");
        setLoading(false);
        return;
      }

      router.push("/admin/positions");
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
          <label className="block text-xs font-medium text-[#374151]">Nama Jabatan</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Officer Outage"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Kode (opsional)</label>
          <input
            type="text"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={code || ""}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="Kode internal"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Bidang</label>
          <select
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] disabled:bg-[#f9fafb] disabled:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            required={!isGlobal}
            value={bidangId ?? ""}
            onChange={(e) =>
              setBidangId(e.target.value ? Number(e.target.value) : "")
            }
            disabled={isGlobal}
          >
            <option value="">Pilih bidang</option>
            {bidangOptions.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-[#374151]">Urutan Level (opsional)</label>
          <input
            type="number"
            className="w-full h-10 px-3 bg-white border border-[#e5e7eb] rounded-lg text-sm text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
            value={levelOrder ?? ""}
            onChange={(e) => setLevelOrder(e.target.value)}
            placeholder="Angka kecil = lebih bawah"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-6 text-sm text-[#374151]">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-[#111827]"
            checked={isGlobal}
            onChange={(e) => setIsGlobal(e.target.checked)}
          />
          <span>Global (tidak terikat bidang)</span>
        </label>

        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            className="h-4 w-4 rounded accent-[#111827]"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          <span>Aktif</span>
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
          {loading ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Buat Jabatan"}
        </button>
        <button
          type="button"
          onClick={() => router.push("/admin/positions")}
          className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] rounded-lg text-sm font-medium hover:bg-[#f3f4f6] cursor-pointer"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
