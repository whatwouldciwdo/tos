import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import PositionForm, { type BidangOption } from "../PositionForm";

export default async function NewPositionPage() {
  const bidangList = await prisma.bidang.findMany({
    where: { isActive: true },
    orderBy: { id: "asc" },
  });

  const bidangOptions: BidangOption[] = bidangList.map((b) => ({
    id: b.id,
    name: b.name,
  }));

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <Link
          href="/admin/positions"
          className="inline-flex items-center gap-1.5 text-sm text-[#4b5563] hover:text-[#111827]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Jabatan</span>
        </Link>

        <div className="max-w-3xl bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e7eb]">
            <h1 className="text-base font-semibold text-[#111827]">Tambah Jabatan</h1>
          </div>
          <div className="p-5">
            <PositionForm mode="create" bidangOptions={bidangOptions} />
          </div>
        </div>
      </div>
    </div>
  );
}
