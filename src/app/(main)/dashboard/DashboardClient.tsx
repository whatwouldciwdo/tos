"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, LogOut, Shield } from "lucide-react";
import { formatDate } from "@/lib/format";

type DashboardClientProps = {
  name: string;
  positionName: string;
  bidangName: string;
  roles: string[];
  isSuperAdmin: boolean;
};

function formatRoleLabel(role: string) {
  return role
    .toLowerCase()
    .replace(/_/g, " ")
    .replace(/\b(\d+)/g, " $1")
    .trim();
}

export default function DashboardClient({
  name,
  positionName,
  bidangName,
  roles,
  isSuperAdmin,
}: DashboardClientProps) {
  const router = useRouter();

  const todayFormatted = useMemo(() => formatDate(new Date()), []);
  const initials = useMemo(
    () =>
      name
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    [name]
  );

  const handleLogout = async () => {
    try {
      await fetch("/api/logout", { method: "POST" });
    } catch (e) {
      console.error(e);
    } finally {
      router.push("/login");
    }
  };

  const canCreate = roles.includes("CREATOR");

  return (
    <div className="min-h-screen flex bg-[#f6f7f9] text-[#111827]">
      <aside className="w-16 bg-[#f3f4f6] border-r border-[#e5e7eb] flex flex-col items-center justify-between py-4">
        <div className="w-9 h-9 rounded-full bg-[#111827] flex items-center justify-center text-white text-xs font-semibold">
          {initials}
        </div>
        <div className="flex flex-col items-center gap-2">
          {canCreate && (
            <button
              type="button"
              onClick={() => router.push("/tor/create")}
              aria-label="Buat TOR"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4b5563] hover:bg-[#e5e7eb] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => router.push("/tor")}
            aria-label="Cari TOR"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4b5563] hover:bg-[#e5e7eb] cursor-pointer"
          >
            <Search className="w-4 h-4" />
          </button>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => router.push("/admin")}
              aria-label="Admin"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4b5563] hover:bg-[#e5e7eb] cursor-pointer"
            >
              <Shield className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#4b5563] hover:bg-[#fee2e2] hover:text-[#dc2626] cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
        <div className="h-4" />
      </aside>

      <main className="flex-1 p-6 max-w-[1440px] mx-auto space-y-6">
        <div className="bg-white border border-[#e5e7eb] rounded-xl p-6 flex flex-wrap justify-between items-start gap-4">
          <div className="space-y-1">
            <h1 className="text-xl font-semibold text-[#111827]">{name}</h1>
            <p className="text-sm text-[#4b5563]">{positionName}</p>
            <p className="text-xs text-[#6b7280]">{bidangName}</p>
          </div>
          <div className="text-sm font-medium text-[#374151] tabular-nums">
            {todayFormatted}
          </div>
        </div>

        <div className="bg-white border border-[#e5e7eb] rounded-xl p-6 space-y-3">
          <p className="text-sm font-semibold text-[#111827]">Role Akun</p>
          <div className="flex flex-wrap gap-2">
            {roles.map((role) => (
              <span
                key={role}
                className="px-2.5 py-1 rounded-md bg-[#f3f4f6] border border-[#e5e7eb] text-xs text-[#374151]"
              >
                {formatRoleLabel(role)}
              </span>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
