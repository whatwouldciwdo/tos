"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  Home,
  Files,
  RotateCcw,
  CheckCircle2,
  Clock,
  FileCheck2,
  Shield,
  SlidersHorizontal,
  ScrollText,
  Building2,
  Briefcase,
  LogOut,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  Menu,
  X,
} from "lucide-react";
import ProfileModal from "@/components/ProfileModal";

export interface SidebarCounts {
  mine?: number;
  approve?: number;
  drafts?: number;
  revise?: number;
  done?: number;
}

type SidebarProps = {
  userName: string;
  userEmail?: string;
  userUsername?: string;
  userPosition?: string;
  userBidang?: string;
  isSuperAdmin: boolean;
  isPbjReviewer?: boolean;
  canCreate?: boolean;
  counts?: SidebarCounts;
};

export default function Sidebar({
  userName,
  userEmail = "",
  userUsername = "",
  userPosition = "",
  userBidang = "",
  isSuperAdmin,
  isPbjReviewer = false,
  canCreate = true,
  counts,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [docsOpen, setDocsOpen] = useState(true);
  const [adminOpen, setAdminOpen] = useState(true);

  const [profileData, setProfileData] = useState({
    name: userName,
    username: userUsername,
    email: userEmail,
    position: userPosition,
    bidang: userBidang,
  });

  useEffect(() => {
    setProfileData({
      name: userName,
      username: userUsername,
      email: userEmail,
      position: userPosition,
      bidang: userBidang,
    });
  }, [userName, userUsername, userEmail, userPosition, userBidang]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tos-sidebar-collapsed");
      if (saved === "true") {
        setCollapsed(true);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams]);

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tos-sidebar-collapsed", String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const initials = useMemo(
    () =>
      (profileData.name || "U")
        .split(" ")
        .filter(Boolean)
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase(),
    [profileData.name]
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

  const handleProfileUpdate = async (data: {
    email?: string;
    currentPassword?: string;
    newPassword?: string;
  }) => {
    const response = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || "Gagal memperbarui profil");
    }

    const result = await response.json();
    setProfileData({
      name: result.user.name,
      username: result.user.username,
      email: result.user.email,
      position: result.user.position?.name || "",
      bidang: result.user.position?.bidang?.name || "",
    });
  };

  const viewParam = searchParams?.get("view");
  const statusParam = searchParams?.get("status");
  const pbjTabParam = searchParams?.get("pbjTab");
  const isTorDashboard = pathname === "/tor";
  const isTorListPage = pathname === "/tor/list";
  const isPbjMode = isPbjReviewer && !isSuperAdmin;

  const isDashboardActive =
    isTorDashboard &&
    (!viewParam || viewParam === "mine") &&
    (!pbjTabParam || pbjTabParam === "all");
  const isAllTorActive =
    isTorListPage && (!statusParam || statusParam === "all");
  const isReviseActive = isTorListPage && statusParam === "revise";
  const isDoneActive = isTorListPage && statusParam === "done";
  const isDraftActive =
    (isTorListPage && statusParam === "draft") ||
    (isTorDashboard && viewParam === "drafts");
  const isApproveActive = isTorDashboard && viewParam === "approve";

  const torBranchItems = isPbjMode
    ? [
        {
          label: "Menunggu Review",
          href: "/tor?pbjTab=pending",
          icon: Clock,
          active:
            (isTorDashboard && pbjTabParam === "pending") ||
            (isTorListPage && statusParam === "pending"),
          count: counts?.approve,
        },
        {
          label: "Tervalidasi PBJ",
          href: "/tor?pbjTab=reviewed",
          icon: CheckCircle2,
          active:
            (isTorDashboard && pbjTabParam === "reviewed") ||
            (isTorListPage && statusParam === "reviewed"),
          count: counts?.done,
        },
        {
          label: "Direvisi PBJ",
          href: "/tor?pbjTab=revised",
          icon: RotateCcw,
          active:
            (isTorDashboard && pbjTabParam === "revised") ||
            (isTorListPage && statusParam === "revised"),
          count: counts?.revise,
        },
      ]
    : [
        {
          label: "Revisi",
          href: "/tor/list?status=revise",
          icon: RotateCcw,
          active: isReviseActive,
          count: counts?.revise,
        },
        {
          label: "TOR Selesai",
          href: "/tor/list?status=done",
          icon: CheckCircle2,
          active: isDoneActive,
          count: counts?.done,
        },
        {
          label: "Draft",
          href: "/tor/list?status=draft",
          icon: Clock,
          active: isDraftActive,
          count: counts?.drafts,
        },
      ];

  const adminItems = [
    {
      label: "Ringkasan Admin",
      href: "/admin",
      icon: Shield,
      active: pathname === "/admin",
      tileClass: "bg-[#18181b] text-white",
    },
    {
      label: "Pengaturan AI",
      href: "/admin/ai-settings",
      icon: SlidersHorizontal,
      active: pathname?.startsWith("/admin/ai-settings"),
      tileClass: "bg-[#2563eb] text-white",
    },
    {
      label: "Bidang",
      href: "/admin/bidang",
      icon: Building2,
      active: pathname?.startsWith("/admin/bidang"),
      tileClass: "bg-[#ea580c] text-white",
    },
    {
      label: "Jabatan",
      href: "/admin/positions",
      icon: Briefcase,
      active: pathname?.startsWith("/admin/positions"),
      tileClass: "bg-[#16a34a] text-white",
    },
    {
      label: "Log Login",
      href: "/admin/logs",
      icon: ScrollText,
      active: pathname?.startsWith("/admin/logs"),
      tileClass: "bg-[#475569] text-white",
    },
  ];

  const renderSidebarBody = (isCompact: boolean, isMobile = false) => (
    <div className="flex flex-col h-full bg-white text-[#111827] select-none">
      {/* Header brand + collapse square button */}
      <div
        className={`h-16 px-4 flex items-center shrink-0 ${
          isCompact ? "justify-center" : "justify-between gap-2"
        }`}
      >
        {!isCompact && (
          <Link href="/tor" className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg overflow-hidden border border-[#e5e7eb] bg-white flex items-center justify-center shrink-0">
              <Image
                src="/pln-tos-logo.jpg"
                alt="TOS"
                width={28}
                height={28}
                className="w-full h-full object-cover"
              />
            </div>
            <span className="text-[17px] font-semibold tracking-tight text-[#111827] truncate">
              TOR System
            </span>
          </Link>
        )}

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="w-8 h-8 rounded-lg bg-white border border-[#e5e7eb] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center text-[#6b7280] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={isCompact ? "Perluas sidebar" : "Perkecil sidebar"}
            title={isCompact ? "Perluas sidebar" : "Perkecil sidebar"}
            className="w-8 h-8 rounded-lg bg-white border border-[#e5e7eb] shadow-[0_1px_2px_rgba(0,0,0,0.04)] flex items-center justify-center text-[#6b7280] hover:text-[#111827] transition-colors cursor-pointer shrink-0"
          >
            {isCompact ? (
              <ChevronsRight className="w-4 h-4" />
            ) : (
              <ChevronsLeft className="w-4 h-4" />
            )}
          </button>
        )}
      </div>

      {/* Scrollable navigation */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        {/* Primary top links */}
        <nav aria-label="Utama" className="space-y-1">
          <Link
            href="/tor"
            title="Dashboard"
            className={`h-10 rounded-xl flex items-center gap-3 text-[14px] transition-colors ${
              isCompact ? "justify-center px-0" : "px-3"
            } ${
              isDashboardActive
                ? "bg-[#ececef] text-[#111827] font-medium"
                : "text-[#18181b] hover:bg-[#f0f0f3]"
            }`}
          >
            <Home
              className={`w-[18px] h-[18px] shrink-0 ${
                isDashboardActive ? "text-[#111827]" : "text-[#71717a]"
              }`}
              strokeWidth={1.8}
              aria-hidden="true"
            />
            {!isCompact && (
              <span className="truncate">
                {isPbjMode ? "Dashboard PBJ" : "Dashboard"}
              </span>
            )}
          </Link>
        </nav>

        {/* Section: Dokumen TOR (with Fintrack curved tree branches) */}
        <div className="space-y-1.5">
          {!isCompact && (
            <button
              type="button"
              onClick={() => setDocsOpen((prev) => !prev)}
              className="px-3 py-1 flex items-center gap-1.5 text-[12.5px] font-medium text-[#71717a] hover:text-[#18181b] transition-colors cursor-pointer"
            >
              <span>{isPbjMode ? "Review PBJ" : "Dokumen TOR"}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  docsOpen ? "rotate-0" : "-rotate-90"
                }`}
                aria-hidden="true"
              />
            </button>
          )}

          {(docsOpen || isCompact) && (
            <div className="space-y-0.5">
              {/* Parent: Semua TOR */}
              <Link
                href="/tor/list"
                title={isPbjMode ? "Semua Masuk PBJ" : "Semua TOR"}
                className={`h-10 rounded-xl flex items-center justify-between gap-2 text-[14px] transition-colors ${
                  isCompact ? "justify-center px-0" : "px-3"
                } ${
                  isAllTorActive
                    ? "bg-[#ececef] text-[#111827] font-medium"
                    : "text-[#18181b] hover:bg-[#f0f0f3]"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Files
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isAllTorActive ? "text-[#111827]" : "text-[#71717a]"
                    }`}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  {!isCompact && (
                    <span className="truncate">
                      {isPbjMode ? "Semua Masuk PBJ" : "Semua TOR"}
                    </span>
                  )}
                </span>
                {!isCompact && typeof counts?.mine === "number" && (
                  <span className="text-[13px] text-[#71717a] tabular-nums">
                    {counts.mine}
                  </span>
                )}
              </Link>

              {/* Curved tree sub-items (only when expanded) */}
              {!isCompact && (
                <div className="relative pl-5 pt-0.5 space-y-0.5">
                  {/* Vertical trunk line */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[21px] top-0 bottom-5 w-px bg-[#e4e4e7]"
                  />
                  {torBranchItems.map((sub) => {
                    const SubIcon = sub.icon;
                    return (
                      <div key={sub.href} className="relative pl-4">
                        {/* Curved branch connector */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute left-[1px] top-0 h-[21px] w-3.5 border-l border-b border-[#e4e4e7] rounded-bl-lg"
                        />
                        <Link
                          href={sub.href}
                          className={`h-9 px-2.5 rounded-xl flex items-center justify-between gap-2 text-[13.5px] transition-colors ${
                            sub.active
                              ? "bg-[#ececef] text-[#111827] font-medium"
                              : "text-[#18181b] hover:bg-[#f0f0f3]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <SubIcon
                              className={`w-4 h-4 shrink-0 ${
                                sub.active ? "text-[#111827]" : "text-[#71717a]"
                              }`}
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span className="truncate">{sub.label}</span>
                          </span>
                          {typeof sub.count === "number" && (
                            <span className="text-[13px] text-[#71717a] tabular-nums">
                              {sub.count}
                            </span>
                          )}
                        </Link>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Sibling below tree: Perlu Persetujuan (hidden in PBJ mode since PBJ has dedicated Menunggu Review) */}
              {!isPbjMode && (
                <Link
                  href="/tor?view=approve"
                  title="Perlu Persetujuan"
                  className={`h-10 rounded-xl flex items-center justify-between gap-2 text-[14px] transition-colors ${
                    isCompact ? "justify-center px-0" : "px-3 mt-1"
                  } ${
                    isApproveActive
                      ? "bg-[#ececef] text-[#111827] font-medium"
                      : "text-[#18181b] hover:bg-[#f0f0f3]"
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <FileCheck2
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isApproveActive ? "text-[#111827]" : "text-[#71717a]"
                      }`}
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    {!isCompact && (
                      <span className="truncate">Perlu Persetujuan</span>
                    )}
                  </span>
                  {!isCompact && counts?.approve && counts.approve > 0 ? (
                    <span className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[12.5px] text-[#71717a] tabular-nums">
                        {counts.approve}
                      </span>
                      <span
                        className="w-2 h-2 rounded-full bg-[#ef4444]"
                        aria-hidden="true"
                      />
                    </span>
                  ) : null}
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Section: Administrasi (with colored rounded-square icon tiles matching reference) */}
        {isSuperAdmin && (
          <div className="space-y-1.5">
            {!isCompact && (
              <button
                type="button"
                onClick={() => setAdminOpen((prev) => !prev)}
                className="px-3 py-1 flex items-center gap-1.5 text-[12.5px] font-medium text-[#71717a] hover:text-[#18181b] transition-colors cursor-pointer"
              >
                <span>Administrasi</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    adminOpen ? "rotate-0" : "-rotate-90"
                  }`}
                  aria-hidden="true"
                />
              </button>
            )}

            {(adminOpen || isCompact) && (
              <nav aria-label="Administrasi" className="space-y-1">
                {adminItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      title={item.label}
                      className={`h-10 rounded-xl flex items-center gap-3 text-[14px] transition-colors ${
                        isCompact ? "justify-center px-0" : "px-3"
                      } ${
                        item.active
                          ? "bg-[#ececef] text-[#111827] font-medium"
                          : "text-[#18181b] hover:bg-[#f0f0f3]"
                      }`}
                    >
                      <span
                        className={`w-6 h-6 rounded-[7px] flex items-center justify-center shrink-0 shadow-[0_1px_2px_rgba(0,0,0,0.08)] ${item.tileClass}`}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={2} aria-hidden="true" />
                      </span>
                      {!isCompact && <span className="truncate">{item.label}</span>}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>
        )}
      </div>

      {/* Footer: user profile & logout */}
      <div className="p-3 border-t border-[#ececef] space-y-1 shrink-0 bg-white">
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          title={profileData.name}
          className={`w-full h-10 rounded-xl flex items-center gap-2.5 text-left hover:bg-[#f0f0f3] transition-colors cursor-pointer ${
            isCompact ? "justify-center px-0" : "px-2.5"
          }`}
        >
          <span className="w-7 h-7 rounded-lg bg-[#18181b] text-white text-xs font-semibold flex items-center justify-center shrink-0">
            {initials}
          </span>
          {!isCompact && (
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium text-[#111827] truncate">
                {profileData.name}
              </span>
              <span className="block text-[11px] text-[#71717a] truncate">
                {profileData.bidang !== "-"
                  ? profileData.bidang
                  : profileData.position}
              </span>
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={handleLogout}
          title="Keluar"
          className={`w-full h-9 rounded-xl flex items-center gap-2.5 text-[13.5px] text-[#52525b] hover:bg-[#fef2f2] hover:text-[#dc2626] transition-colors cursor-pointer ${
            isCompact ? "justify-center px-0" : "px-2.5"
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!isCompact && <span>Keluar</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile fixed top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-[#e5e7eb] z-30 flex items-center justify-between px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu navigasi"
            className="w-9 h-9 -ml-1.5 rounded-lg flex items-center justify-center text-[#374151] hover:bg-[#f3f4f6] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/tor" className="flex items-center gap-2 min-w-0">
            <Image
              src="/pln-tos-logo.jpg"
              alt="TOR Online System"
              width={26}
              height={26}
              className="rounded-md object-contain shrink-0"
            />
            <span className="text-sm font-semibold text-[#111827] truncate">
              TOR System
            </span>
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          aria-label="Profil pengguna"
          className="w-8 h-8 rounded-lg bg-[#18181b] text-white text-xs font-semibold flex items-center justify-center shrink-0 cursor-pointer"
        >
          {initials}
        </button>
      </div>

      {/* Desktop spacer matching exact sidebar width */}
      <div
        aria-hidden="true"
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          collapsed ? "w-[68px]" : "w-[256px]"
        }`}
      />

      {/* Desktop single clean sidebar */}
      <aside
        className={`hidden lg:block fixed top-0 left-0 h-screen z-40 border-r border-[#ececef] transition-[width] duration-200 ${
          collapsed ? "w-[68px]" : "w-[256px]"
        }`}
      >
        {renderSidebarBody(collapsed, false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full border-r border-[#ececef] z-10">
            {renderSidebarBody(false, true)}
          </div>
        </div>
      )}

      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        userData={profileData}
        onUpdate={handleProfileUpdate}
      />
    </>
  );
}
