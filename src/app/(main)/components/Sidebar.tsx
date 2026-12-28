"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import {
  LayoutGrid,
  FileText,
  FileCheck2,
  FileEdit,
  Plus,
  Search,
  Shield,
  SlidersHorizontal,
  ScrollText,
  Building2,
  Briefcase,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User as UserIcon,
  Menu,
  X,
} from "lucide-react";
import ProfileModal from "@/components/ProfileModal";

export interface SidebarCounts {
  mine?: number;
  approve?: number;
  drafts?: number;
}

type SidebarProps = {
  userName: string;
  userEmail?: string;
  userUsername?: string;
  userPosition?: string;
  userBidang?: string;
  isSuperAdmin: boolean;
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
  canCreate = true,
  counts,
}: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState(searchParams?.get("q") || "");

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
    setSearchValue(searchParams?.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("tos-sidebar-panel-open");
      if (saved === "false") {
        setIsPanelOpen(false);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!isPanelOpen) setIsPanelOpen(true);
        setTimeout(() => searchInputRef.current?.focus(), 50);
      }
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isPanelOpen, mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname, searchParams]);

  const togglePanel = () => {
    setIsPanelOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("tos-sidebar-panel-open", String(next));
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

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchValue.trim();
    const params = new URLSearchParams();
    const currentStatus = searchParams?.get("status");
    if (pathname === "/tor/list" && currentStatus) params.set("status", currentStatus);
    if (q) params.set("q", q);
    const queryString = params.toString();
    router.push(queryString ? `/tor/list?${queryString}` : "/tor/list");
    setMobileOpen(false);
  };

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
  const isTorDashboard = pathname === "/tor";
  const isTorListPage = pathname === "/tor/list";
  const isAdminSection = pathname?.startsWith("/admin");

  const torLinks = [
    {
      label: "Dashboard",
      href: "/tor",
      icon: LayoutGrid,
      active: isTorDashboard && (!viewParam || viewParam === "mine"),
    },
    {
      label: "Semua TOR",
      href: "/tor/list",
      icon: FileText,
      active: isTorListPage && statusParam !== "draft",
      count: counts?.mine,
    },
    {
      label: "Perlu Persetujuan",
      href: "/tor?view=approve",
      icon: FileCheck2,
      active: isTorDashboard && viewParam === "approve",
      count: counts?.approve && counts.approve > 0 ? counts.approve : undefined,
      exception: Boolean(counts?.approve && counts.approve > 0),
    },
    {
      label: "Draft Saya",
      href: "/tor/list?status=draft",
      icon: FileEdit,
      active:
        (isTorListPage && statusParam === "draft") ||
        (isTorDashboard && viewParam === "drafts"),
      count: counts?.drafts && counts.drafts > 0 ? counts.drafts : undefined,
    },
  ];

  const adminLinks = [
    {
      label: "Ringkasan Admin",
      href: "/admin",
      icon: Shield,
      active: pathname === "/admin",
    },
    {
      label: "Pengaturan AI",
      href: "/admin/ai-settings",
      icon: SlidersHorizontal,
      active: pathname?.startsWith("/admin/ai-settings"),
    },
    {
      label: "Log Login",
      href: "/admin/logs",
      icon: ScrollText,
      active: pathname?.startsWith("/admin/logs"),
    },
    {
      label: "Bidang",
      href: "/admin/bidang",
      icon: Building2,
      active: pathname?.startsWith("/admin/bidang"),
    },
    {
      label: "Jabatan",
      href: "/admin/positions",
      icon: Briefcase,
      active: pathname?.startsWith("/admin/positions"),
    },
  ];

  const railLinks = [
    {
      label: "Dashboard",
      href: "/tor",
      icon: LayoutGrid,
      active: isTorDashboard,
    },
    {
      label: "Semua TOR",
      href: "/tor/list",
      icon: FileText,
      active:
        isTorListPage ||
        (pathname?.startsWith("/tor/") &&
          pathname !== "/tor/create" &&
          !isTorListPage),
    },
    ...(canCreate
      ? [
          {
            label: "Buat TOR",
            href: "/tor/create",
            icon: Plus,
            active: pathname === "/tor/create",
          },
        ]
      : []),
    ...(isSuperAdmin
      ? [
          {
            label: "Admin",
            href: "/admin",
            icon: Shield,
            active: isAdminSection,
          },
        ]
      : []),
  ];

  const renderPanelContent = (isMobile = false) => (
    <div className="flex flex-col h-full bg-white text-[#111827]">
      <div className="h-14 px-4 flex items-center justify-between border-b border-[#e5e7eb] shrink-0">
        <span className="text-sm font-semibold text-[#111827] truncate">
          {isAdminSection ? "Admin" : "TOR System"}
        </span>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Tutup menu"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={togglePanel}
            aria-label="Perkecil panel navigasi"
            title="Perkecil panel navigasi"
            className="w-8 h-8 rounded-md flex items-center justify-center text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#111827] cursor-pointer"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="p-3 flex-1 overflow-y-auto space-y-5">
        <form onSubmit={handleSearchSubmit}>
          <label htmlFor={isMobile ? "sidebar-search-mobile" : "sidebar-search"} className="sr-only">
            Cari TOR
          </label>
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-[#9ca3af] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              ref={isMobile ? undefined : searchInputRef}
              id={isMobile ? "sidebar-search-mobile" : "sidebar-search"}
              type="search"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
              placeholder="Cari TOR"
              className="w-full h-9 pl-8 pr-11 text-sm bg-white border border-[#e5e7eb] rounded-lg text-[#111827] placeholder:text-[#9ca3af] hover:border-[#d1d5db] focus:border-[#111827] focus:outline-none"
            />
            <span
              aria-hidden="true"
              className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium text-[#6b7280] bg-[#f3f4f6] rounded absolute right-2 top-1/2 -translate-y-1/2"
            >
              Ctrl K
            </span>
          </div>
        </form>

        <nav aria-label="Navigasi utama" className="space-y-1">
          {torLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`h-9 px-2.5 rounded-lg flex items-center justify-between gap-2 text-sm transition-colors ${
                  item.active
                    ? "bg-[#f3f4f6] text-[#111827] font-medium"
                    : "text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827]"
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      item.active ? "text-[#111827]" : "text-[#9ca3af]"
                    }`}
                    aria-hidden="true"
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.count === "number" && (
                  <span
                    className={`px-1.5 py-0.5 text-xs tabular-nums rounded ${
                      item.exception
                        ? "bg-[#fef3c7] text-[#92400e] font-medium"
                        : "text-[#6b7280]"
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {canCreate && (
          <div className="pt-3 border-t border-[#f3f4f6]">
            <Link
              href="/tor/create"
              className="h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827] transition-colors"
            >
              <Plus className="w-4 h-4 text-[#9ca3af]" aria-hidden="true" />
              <span>Buat TOR Baru</span>
            </Link>
          </div>
        )}

        {isSuperAdmin && (
          <div className="pt-3 border-t border-[#f3f4f6] space-y-1">
            <div className="px-2.5 pb-1 text-xs font-medium text-[#9ca3af]">
              Administrasi
            </div>
            <nav aria-label="Navigasi admin" className="space-y-1">
              {adminLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm transition-colors ${
                      item.active
                        ? "bg-[#f3f4f6] text-[#111827] font-medium"
                        : "text-[#4b5563] hover:bg-[#f9fafb] hover:text-[#111827]"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.active ? "text-[#111827]" : "text-[#9ca3af]"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        )}
      </div>

      <div className="p-3 border-t border-[#e5e7eb] space-y-1 shrink-0">
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          className="w-full h-10 px-2.5 rounded-lg flex items-center gap-2.5 text-left hover:bg-[#f3f4f6] transition-colors cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-[#111827] text-white text-xs font-medium flex items-center justify-center shrink-0">
            {initials}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-[#111827] truncate">
              {profileData.name}
            </span>
            <span className="block text-xs text-[#6b7280] truncate">
              {profileData.bidang !== "-" ? profileData.bidang : profileData.position}
            </span>
          </span>
        </button>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full h-9 px-2.5 rounded-lg flex items-center gap-2.5 text-sm text-[#4b5563] hover:bg-[#fef2f2] hover:text-[#dc2626] transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Keluar</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile trigger button (fixed top-left inside mobile header bar) */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-white border-b border-[#e5e7eb] z-30 flex items-center justify-between px-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Buka menu navigasi"
            className="w-10 h-10 -ml-2 rounded-lg flex items-center justify-center text-[#374151] hover:bg-[#f3f4f6] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/tor" className="flex items-center gap-2 min-w-0">
            <Image
              src="/pln-tos-logo.jpg"
              alt="TOR Online System"
              width={28}
              height={28}
              className="rounded-md object-contain shrink-0"
            />
            <span className="text-sm font-semibold text-[#111827] truncate">
              TOR Online System
            </span>
          </Link>
        </div>
        <button
          type="button"
          onClick={() => setShowProfileModal(true)}
          aria-label="Profil pengguna"
          className="w-8 h-8 rounded-full bg-[#111827] text-white text-xs font-medium flex items-center justify-center shrink-0 cursor-pointer"
        >
          {initials}
        </button>
      </div>

      {/* Desktop spacer matching exact dual-rail width to avoid layout shift */}
      <div
        aria-hidden="true"
        className={`hidden lg:block shrink-0 transition-[width] duration-200 ${
          isPanelOpen ? "w-[296px]" : "w-14"
        }`}
      />

      {/* Desktop dual-rail sidebar */}
      <aside className="hidden lg:flex fixed top-0 left-0 h-screen z-40">
        {/* Icon rail */}
        <div className="w-14 h-full bg-[#f3f4f6] border-r border-[#e5e7eb] flex flex-col items-center justify-between py-3 shrink-0">
          <div className="flex flex-col items-center gap-2">
            <Link
              href="/tor"
              aria-label="TOR Online System"
              className="w-9 h-9 rounded-lg overflow-hidden border border-[#e5e7eb] bg-white flex items-center justify-center mb-1"
            >
              <Image
                src="/pln-tos-logo.jpg"
                alt="TOR Online System"
                width={32}
                height={32}
                className="object-contain"
              />
            </Link>

            {railLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                    item.active
                      ? "bg-[#e5e7eb] text-[#111827]"
                      : "text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827]"
                  }`}
                >
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </Link>
              );
            })}

            {!isPanelOpen && (
              <button
                type="button"
                onClick={togglePanel}
                title="Buka panel navigasi"
                aria-label="Buka panel navigasi"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] mt-1 cursor-pointer"
              >
                <PanelLeftOpen className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setShowProfileModal(true)}
              title="Pengaturan Profil"
              aria-label="Pengaturan Profil"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6b7280] hover:bg-[#e5e7eb]/70 hover:text-[#111827] cursor-pointer"
            >
              <UserIcon className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar"
              className="w-9 h-9 rounded-lg flex items-center justify-center text-[#6b7280] hover:bg-[#fee2e2] hover:text-[#dc2626] cursor-pointer"
            >
              <LogOut className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Secondary navigation panel */}
        {isPanelOpen && (
          <div className="w-60 h-full border-r border-[#e5e7eb] shrink-0">
            {renderPanelContent(false)}
          </div>
        )}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/30"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="relative w-72 max-w-[85vw] h-full bg-white border-r border-[#e5e7eb] z-10">
            {renderPanelContent(true)}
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
