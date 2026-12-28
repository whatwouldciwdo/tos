import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ArrowLeft, Plus } from "lucide-react";

export default async function PositionsListPage() {
  const positions = await prisma.position.findMany({
    include: { bidang: true },
    orderBy: [{ bidangId: "asc" }, { levelOrder: "asc" }],
  });

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <header className="hidden lg:flex h-14 px-6 bg-white border-b border-[#e5e7eb] items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-2 text-sm">
          <Link href="/admin" className="text-[#6b7280] hover:text-[#111827]">
            Admin
          </Link>
          <span className="text-[#d1d5db]">/</span>
          <h1 className="font-semibold text-[#111827]">Jabatan</h1>
        </div>
        <Link
          href="/admin/positions/new"
          className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah Jabatan</span>
        </Link>
      </header>

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/admin"
            className="inline-flex items-center gap-1.5 text-sm text-[#4b5563] hover:text-[#111827]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali ke Admin</span>
          </Link>
          <Link
            href="/admin/positions/new"
            className="lg:hidden h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Tambah</span>
          </Link>
        </div>

        <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e7eb] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#111827]">Daftar Jabatan</h2>
            <span className="text-xs text-[#6b7280] tabular-nums">
              {positions.length} jabatan
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-xs font-medium text-[#6b7280]">
                  <th className="py-2.5 px-4 text-left">Nama</th>
                  <th className="py-2.5 px-4 text-left">Kode</th>
                  <th className="py-2.5 px-4 text-left">Bidang</th>
                  <th className="py-2.5 px-4 text-left">Cakupan</th>
                  <th className="py-2.5 px-4 text-left">Urutan</th>
                  <th className="py-2.5 px-4 text-left">Status</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {positions.map((p) => (
                  <tr key={p.id} className="hover:bg-[#f9fafb] transition-colors">
                    <td className="py-3 px-4 font-medium text-[#111827]">{p.name}</td>
                    <td className="py-3 px-4 text-xs font-mono text-[#4b5563]">{p.code || "-"}</td>
                    <td className="py-3 px-4 text-xs text-[#4b5563]">
                      {p.isGlobal ? "-" : p.bidang?.name ?? "-"}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#374151]">
                      {p.isGlobal ? "Global" : "Bidang"}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#4b5563] tabular-nums">
                      {p.levelOrder ?? "-"}
                    </td>
                    <td className="py-3 px-4">
                      {p.isActive ? (
                        <span className="text-xs text-[#15803d] font-medium">Aktif</span>
                      ) : (
                        <span className="text-xs text-[#b91c1c] font-medium">Nonaktif</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        href={`/admin/positions/${p.id}`}
                        className="h-8 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] inline-flex items-center"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}

                {positions.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-sm text-[#6b7280]">
                      Belum ada jabatan terdaftar.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
