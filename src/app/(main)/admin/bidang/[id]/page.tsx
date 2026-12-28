import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import BidangForm from "../BidangForm";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditBidangPage({ params }: PageProps) {
  const resolvedParams = await params;
  const id = Number(resolvedParams.id);

  if (Number.isNaN(id)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-[#111827]">
        <p className="text-sm">ID bidang tidak valid.</p>
      </div>
    );
  }

  const bidang = await prisma.bidang.findUnique({ where: { id } });
  if (!bidang) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-[#111827]">
        <p className="text-sm">Bidang tidak ditemukan.</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <Link
          href="/admin/bidang"
          className="inline-flex items-center gap-1.5 text-sm text-[#4b5563] hover:text-[#111827]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Bidang</span>
        </Link>

        <div className="max-w-3xl bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e7eb]">
            <h1 className="text-base font-semibold text-[#111827]">Edit Bidang</h1>
          </div>
          <div className="p-5">
            <BidangForm
              mode="edit"
              initialData={{
                id: bidang.id,
                name: bidang.name,
                code: bidang.code || "",
                isActive: bidang.isActive,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
