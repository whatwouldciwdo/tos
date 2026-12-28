import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ScrollText, UserPlus, SlidersHorizontal, Building2, Briefcase, Shield, LayoutDashboard } from "lucide-react";
import PageBreadcrumb from "@/components/PageBreadcrumb";
import AdminTorCompletionSection, {
  AdminTorItem,
  AdminTorStats,
} from "./components/AdminTorCompletionSection";
import { formatDateTime, formatDuration } from "@/lib/format";
import { getTorCreatorName, getTorCreatorPosition } from "@/lib/tor-creator";

export default async function AdminPage() {
  const [users, tors] = await Promise.all([
    prisma.user.findMany({
      orderBy: { id: "asc" },
      include: {
        position: {
          include: {
            bidang: true,
            positionRoles: {
              include: { role: true },
            },
          },
        },
      },
    }),
    prisma.tor.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        bidang: true,
        creator: {
          include: { position: true },
        },
        history: {
          orderBy: { createdAt: "asc" },
        },
      },
    }),
  ]);

  const torItems: AdminTorItem[] = tors.map((tor) => {
    const submitEvent = tor.history.find((h) => h.action === "SUBMIT");
    const startTimeDate = submitEvent
      ? new Date(submitEvent.createdAt)
      : new Date(tor.createdAt);

    const finalApproveEvent = tor.history
      .filter((h) => h.action === "APPROVE")
      .pop();
    const isCompleted = Boolean(tor.isFinalApproved);

    const completedDate =
      isCompleted && finalApproveEvent
        ? new Date(finalApproveEvent.createdAt)
        : isCompleted
        ? new Date(tor.updatedAt)
        : null;

    const durationMs =
      isCompleted && completedDate
        ? Math.max(0, completedDate.getTime() - startTimeDate.getTime())
        : null;

    const durationFormatted =
      durationMs !== null
        ? formatDuration(durationMs)
        : formatDuration(Date.now() - startTimeDate.getTime());

    return {
      id: tor.id,
      number: tor.number,
      title: tor.title,
      bidangName: tor.bidang?.name || "-",
      creatorName: getTorCreatorName(tor as any),
      creatorPosition: getTorCreatorPosition(tor as any),
      statusStage: tor.statusStage,
      isFinalApproved: tor.isFinalApproved,
      createdAt: tor.createdAt.toISOString(),
      startTime: formatDateTime(startTimeDate),
      completedTime: completedDate ? formatDateTime(completedDate) : null,
      durationMs,
      durationFormatted,
      isCompleted,
    };
  });

  const completedDurations = torItems
    .filter((t) => t.isCompleted && t.durationMs !== null)
    .map((t) => t.durationMs!);

  const avgMs =
    completedDurations.length > 0
      ? completedDurations.reduce((acc, curr) => acc + curr, 0) /
        completedDurations.length
      : 0;

  const stats: AdminTorStats = {
    total: tors.length,
    completed: tors.filter((t) => t.isFinalApproved).length,
    inProgress: tors.filter(
      (t) => t.statusStage !== "DRAFT" && !t.isFinalApproved
    ).length,
    drafts: tors.filter((t) => t.statusStage === "DRAFT").length,
    avgDurationFormatted: avgMs > 0 ? formatDuration(avgMs) : "-",
  };

  return (
    <div className="min-h-screen bg-white text-[#111827]">
      <header className="hidden lg:flex h-16 px-6 bg-white border-b border-[#ececef] items-center justify-between gap-4 sticky top-0 z-20">
        <PageBreadcrumb
          items={[
            { label: "Admin", href: "/admin", icon: Shield },
            { label: "Ringkasan", icon: LayoutDashboard },
          ]}
        />
        <Link
          href="/admin/users/new"
          className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
        >
          <UserPlus className="w-4 h-4" aria-hidden="true" />
          <span>Tambah User</span>
        </Link>
      </header>

      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#111827]">Panel Administrasi</h2>
            <p className="text-xs text-[#6b7280] mt-0.5">
              Kelola pengguna, master data, pengaturan AI, dan durasi penyelesaian TOR.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/admin/ai-settings"
              className="h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              Pengaturan AI
            </Link>
            <Link
              href="/admin/logs"
              className="h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1.5"
            >
              <ScrollText className="w-3.5 h-3.5" aria-hidden="true" />
              Log Login
            </Link>
            <Link
              href="/admin/bidang"
              className="h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1.5"
            >
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              Bidang
            </Link>
            <Link
              href="/admin/positions"
              className="h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1.5"
            >
              <Briefcase className="w-3.5 h-3.5" aria-hidden="true" />
              Jabatan
            </Link>
            <Link
              href="/admin/users/new"
              className="lg:hidden h-9 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Tambah User
            </Link>
          </div>
        </div>

        <AdminTorCompletionSection stats={stats} tors={torItems} />

        <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#e5e7eb] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#111827]">
              Daftar Akun Pengguna
            </h2>
            <span className="text-xs text-[#6b7280] tabular-nums">
              {users.length} pengguna
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-xs font-medium text-[#6b7280]">
                  <th className="py-2.5 px-4 text-left">Nama</th>
                  <th className="py-2.5 px-4 text-left">Username</th>
                  <th className="py-2.5 px-4 text-left">Email</th>
                  <th className="py-2.5 px-4 text-left">Jabatan</th>
                  <th className="py-2.5 px-4 text-left">Bidang</th>
                  <th className="py-2.5 px-4 text-left">Role</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {users.map((user) => {
                  const roles = user.position?.positionRoles?.map(
                    (pr) => pr.role.name
                  );

                  return (
                    <tr
                      key={user.id}
                      className="hover:bg-[#f9fafb] transition-colors"
                    >
                      <td className="py-3 px-4 align-top">
                        <div className="font-medium text-[#111827]">{user.name}</div>
                        {!user.isActive && (
                          <div className="text-xs text-[#b91c1c] mt-0.5">Nonaktif</div>
                        )}
                      </td>
                      <td className="py-3 px-4 align-top text-xs font-mono text-[#374151]">
                        {user.username ? `@${user.username}` : "-"}
                      </td>
                      <td className="py-3 px-4 align-top text-xs text-[#4b5563]">
                        {user.email}
                      </td>
                      <td className="py-3 px-4 align-top text-xs text-[#374151]">
                        {user.position?.name ?? "-"}
                      </td>
                      <td className="py-3 px-4 align-top text-xs text-[#4b5563]">
                        {user.position?.bidang?.name ?? "-"}
                      </td>
                      <td className="py-3 px-4 align-top">
                        <div className="flex flex-wrap gap-1">
                          {user.isSuperAdmin && (
                            <span className="px-2 py-0.5 rounded-md bg-[#111827] text-white text-xs font-medium">
                              Super Admin
                            </span>
                          )}
                          {roles && roles.length > 0 ? (
                            roles.map((role) => (
                              <span
                                key={role}
                                className="px-2 py-0.5 rounded-md bg-[#f3f4f6] text-[#374151] text-xs"
                              >
                                {role.replace(/_/g, " ")}
                              </span>
                            ))
                          ) : !user.isSuperAdmin ? (
                            <span className="text-xs text-[#9ca3af]">-</span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-4 align-top text-right">
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="h-8 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#111827] hover:bg-[#f3f4f6] inline-flex items-center"
                        >
                          Edit
                        </Link>
                      </td>
                    </tr>
                  );
                })}

                {users.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-sm text-[#6b7280]"
                    >
                      Belum ada pengguna terdaftar.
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
