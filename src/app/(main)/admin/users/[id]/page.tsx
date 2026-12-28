import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import UserForm, { type PositionOption } from "../UserForm";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditUserPage({ params }: PageProps) {
  const resolvedParams = await params;
  const id = Number(resolvedParams.id);

  if (Number.isNaN(id)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-[#111827]">
        <p className="text-sm">ID user tidak valid.</p>
      </div>
    );
  }

  const user = await prisma.user.findUnique({
    where: { id },
    include: { position: { include: { bidang: true } } },
  });

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-[#111827]">
        <p className="text-sm">User tidak ditemukan.</p>
      </div>
    );
  }

  const positions = await prisma.position.findMany({
    where: { isActive: true },
    include: { bidang: true },
    orderBy: [{ bidangId: "asc" }, { levelOrder: "asc" }],
  });

  const positionOptions: PositionOption[] = positions.map((p) => ({
    id: p.id,
    label: p.bidang ? `${p.bidang.name} - ${p.name}` : p.name,
  }));

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm text-[#4b5563] hover:text-[#111827]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Kembali ke Admin</span>
        </Link>

        <div className="max-w-3xl bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e7eb]">
            <h1 className="text-base font-semibold text-[#111827]">Edit User</h1>
          </div>
          <div className="p-5">
            <UserForm
              mode="edit"
              positions={positionOptions}
              initialData={{
                id: user.id,
                name: user.name,
                username: user.username || "",
                email: user.email,
                positionId: user.positionId,
                isSuperAdmin: user.isSuperAdmin,
                isActive: user.isActive,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
