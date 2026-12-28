"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Calendar,
  CheckCircle2,
  XCircle,
  Download,
  RotateCcw,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Monitor,
  Laptop,
  Smartphone,
  Globe,
  Clock,
  AlertTriangle,
} from "lucide-react";
import { formatDateTime } from "@/lib/format";
import { Skeleton } from "@/components/Skeleton";

type LoginLog = {
  id: number;
  userId: number | null;
  username: string;
  name: string | null;
  status: "SUCCESS" | "FAILED";
  ipAddress: string | null;
  userAgent: string | null;
  failReason: string | null;
  createdAt: string;
  user?: {
    id: number;
    name: string;
    email: string;
    position?: {
      name: string;
      bidang?: { name: string };
    };
  } | null;
};

type Stats = {
  totalFiltered: number;
  totalSuccess: number;
  totalFailed: number;
};

function parseUserAgent(ua: string | null) {
  if (!ua) return { browser: "Unknown", os: "Unknown", icon: Globe };

  let os = "Unknown OS";
  let icon = Monitor;

  if (ua.includes("Windows")) {
    os = "Windows";
    icon = Laptop;
  } else if (ua.includes("Mac OS") || ua.includes("Macintosh")) {
    os = "macOS";
    icon = Laptop;
  } else if (ua.includes("Android")) {
    os = "Android";
    icon = Smartphone;
  } else if (ua.includes("iPhone") || ua.includes("iPad")) {
    os = "iOS";
    icon = Smartphone;
  } else if (ua.includes("Linux")) {
    os = "Linux";
    icon = Laptop;
  }

  let browser = "Browser";
  if (ua.includes("Edg/")) browser = "Edge";
  else if (ua.includes("Chrome/") && !ua.includes("Edg/")) browser = "Chrome";
  else if (ua.includes("Firefox/")) browser = "Firefox";
  else if (ua.includes("Safari/") && !ua.includes("Chrome/")) browser = "Safari";
  else if (ua.includes("PostmanRuntime")) browser = "Postman";

  return { browser, os, icon };
}

function toDateInputValue(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<LoginLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<Stats>({
    totalFiltered: 0,
    totalSuccess: 0,
    totalFailed: 0,
  });

  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [status, setStatus] = useState<string>("ALL");
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(25);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [exporting, setExporting] = useState<boolean>(false);

  useEffect(() => {
    const today = new Date();
    const past7 = new Date();
    past7.setDate(today.getDate() - 7);
    setStartDate(toDateInputValue(past7));
    setEndDate(toDateInputValue(today));
  }, []);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (status && status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      params.set("page", String(page));
      params.set("limit", String(limit));

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengambil data audit log");

      const data = await res.json();
      setLogs(data.logs || []);
      setTotalPages(data.pagination?.totalPages || 1);
      if (data.stats) setStats(data.stats);
    } catch (err) {
      console.error("Fetch audit logs error:", err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, status, search, page, limit]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const applyPreset = (preset: "today" | "yesterday" | "last7" | "last30" | "thisMonth" | "all") => {
    const now = new Date();
    setPage(1);
    switch (preset) {
      case "today": {
        const d = toDateInputValue(now);
        setStartDate(d);
        setEndDate(d);
        break;
      }
      case "yesterday": {
        const y = new Date();
        y.setDate(now.getDate() - 1);
        const yd = toDateInputValue(y);
        setStartDate(yd);
        setEndDate(yd);
        break;
      }
      case "last7": {
        const p7 = new Date();
        p7.setDate(now.getDate() - 7);
        setStartDate(toDateInputValue(p7));
        setEndDate(toDateInputValue(now));
        break;
      }
      case "last30": {
        const p30 = new Date();
        p30.setDate(now.getDate() - 30);
        setStartDate(toDateInputValue(p30));
        setEndDate(toDateInputValue(now));
        break;
      }
      case "thisMonth": {
        const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
        setStartDate(toDateInputValue(firstDay));
        setEndDate(toDateInputValue(now));
        break;
      }
      case "all": {
        setStartDate("");
        setEndDate("");
        break;
      }
    }
  };

  const handleResetFilters = () => {
    const today = new Date();
    const past7 = new Date();
    past7.setDate(today.getDate() - 7);
    setStartDate(toDateInputValue(past7));
    setEndDate(toDateInputValue(today));
    setStatus("ALL");
    setSearch("");
    setPage(1);
    setLimit(25);
  };

  const handleExportCSV = async () => {
    try {
      setExporting(true);
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (status && status !== "ALL") params.set("status", status);
      if (search.trim()) params.set("search", search.trim());
      params.set("exportAll", "true");

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`);
      if (!res.ok) throw new Error("Gagal mengekspor data");
      const data = await res.json();
      const exportLogs: LoginLog[] = data.logs || [];

      if (exportLogs.length === 0) {
        alert("Tidak ada data untuk diekspor.");
        return;
      }

      const headers = [
        "ID",
        "Waktu",
        "Username",
        "Nama User",
        "Email",
        "Jabatan",
        "Bidang",
        "Status",
        "IP Address",
        "User Agent",
        "Keterangan",
      ];

      const rows = exportLogs.map((l) => [
        l.id,
        `"${formatDateTime(l.createdAt)}"`,
        `"${l.username}"`,
        `"${l.name || l.user?.name || "-"}"`,
        `"${l.user?.email || "-"}"`,
        `"${l.user?.position?.name || "-"}"`,
        `"${l.user?.position?.bidang?.name || "-"}"`,
        `"${l.status}"`,
        `"${l.ipAddress || "-"}"`,
        `"${(l.userAgent || "-").replace(/"/g, '""')}"`,
        `"${l.failReason || (l.status === "SUCCESS" ? "Login Berhasil" : "-")}"`,
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csvContent));
      link.setAttribute(
        "download",
        `audit_log_login_${startDate || "awal"}_sampai_${endDate || "kini"}.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Export error:", err);
      alert("Terjadi kesalahan saat mengekspor CSV.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-[#111827]">
      <header className="hidden lg:flex h-14 px-6 bg-white border-b border-[#e5e7eb] items-center justify-between gap-4 sticky top-0 z-20">
        <div className="flex items-center gap-2 text-sm">
          <Link href="/admin" className="text-[#6b7280] hover:text-[#111827]">
            Admin
          </Link>
          <span className="text-[#d1d5db]">/</span>
          <h1 className="font-semibold text-[#111827]">Log Login</h1>
        </div>
        <button
          type="button"
          onClick={handleExportCSV}
          disabled={exporting || loading || logs.length === 0}
          className="h-9 px-3.5 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>{exporting ? "Mengekspor..." : "Ekspor CSV"}</span>
        </button>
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
          <button
            type="button"
            onClick={handleExportCSV}
            disabled={exporting || loading || logs.length === 0}
            className="lg:hidden h-9 px-3 bg-[#111827] text-white text-xs font-medium rounded-lg inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{exporting ? "Mengekspor..." : "CSV"}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#6b7280]">Total Percobaan</p>
              <p className="text-2xl font-semibold text-[#111827] mt-1 tabular-nums">
                {stats.totalFiltered}
              </p>
            </div>
            <Clock className="w-5 h-5 text-[#6b7280]" aria-hidden="true" />
          </div>

          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#6b7280]">Berhasil</p>
              <p className="text-2xl font-semibold text-[#16a34a] mt-1 tabular-nums">
                {stats.totalSuccess}
              </p>
            </div>
            <CheckCircle2 className="w-5 h-5 text-[#16a34a]" aria-hidden="true" />
          </div>

          <div className="bg-white border border-[#e5e7eb] rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#6b7280]">Gagal</p>
              <p className="text-2xl font-semibold text-[#dc2626] mt-1 tabular-nums">
                {stats.totalFailed}
              </p>
            </div>
            <AlertTriangle className="w-5 h-5 text-[#dc2626]" aria-hidden="true" />
          </div>
        </div>

        <section className="bg-white border border-[#e5e7eb] rounded-xl p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#111827]">Filter</h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["today", "Hari Ini"],
                  ["yesterday", "Kemarin"],
                  ["last7", "7 Hari"],
                  ["last30", "30 Hari"],
                  ["thisMonth", "Bulan Ini"],
                  ["all", "Semua"],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => applyPreset(id)}
                  className="h-7 px-2.5 bg-white border border-[#e5e7eb] rounded-md text-xs text-[#374151] hover:bg-[#f3f4f6] cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-3 space-y-1">
              <label className="text-xs font-medium text-[#374151] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#6b7280]" aria-hidden="true" />
                Dari Tanggal
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3 space-y-1">
              <label className="text-xs font-medium text-[#374151] flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-[#6b7280]" aria-hidden="true" />
                Sampai Tanggal
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label className="text-xs font-medium text-[#374151]">Status</label>
              <select
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value);
                  setPage(1);
                }}
                className="w-full h-9 px-3 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#111827] focus:border-[#111827] focus:outline-none"
              >
                <option value="ALL">Semua</option>
                <option value="SUCCESS">Berhasil</option>
                <option value="FAILED">Gagal</option>
              </select>
            </div>

            <div className="md:col-span-3 space-y-1">
              <label className="text-xs font-medium text-[#374151]">Pencarian</label>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9ca3af] pointer-events-none" aria-hidden="true" />
                <input
                  type="search"
                  placeholder="Username, nama, atau IP..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  className="w-full h-9 pl-8 pr-3 bg-white border border-[#e5e7eb] rounded-lg text-xs text-[#111827] placeholder:text-[#9ca3af] focus:border-[#111827] focus:outline-none"
                />
              </div>
            </div>

            <div className="md:col-span-1 flex items-end">
              <button
                type="button"
                onClick={handleResetFilters}
                title="Reset filter"
                className="w-full h-9 bg-white border border-[#e5e7eb] rounded-lg text-xs font-medium text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        <section className="bg-white border border-[#e5e7eb] rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#e5e7eb] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-[#111827]">Aktivitas Login</h2>
              <span className="text-xs text-[#6b7280] tabular-nums">
                ({logs.length} dari {stats.totalFiltered})
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6b7280]">
              <span>Baris:</span>
              <select
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
                className="h-8 px-2 bg-white border border-[#e5e7eb] rounded-md text-xs text-[#111827]"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-[#e5e7eb] bg-[#f9fafb] text-xs font-medium text-[#6b7280]">
                  <th className="py-2.5 px-4 text-left">Waktu</th>
                  <th className="py-2.5 px-4 text-left">Username</th>
                  <th className="py-2.5 px-4 text-left">Pengguna</th>
                  <th className="py-2.5 px-4 text-left">Status</th>
                  <th className="py-2.5 px-4 text-left">IP Address</th>
                  <th className="py-2.5 px-4 text-left">Perangkat</th>
                  <th className="py-2.5 px-4 text-left">Keterangan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e5e7eb]">
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <tr key={`skel-${i}`}>
                      <td colSpan={7} className="py-3 px-4">
                        <Skeleton className="h-5 w-full" />
                      </td>
                    </tr>
                  ))
                ) : logs.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-[#6b7280]">
                      Tidak ada catatan log yang cocok dengan filter.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const ua = parseUserAgent(log.userAgent);
                    const DeviceIcon = ua.icon;
                    const isSuccess = log.status === "SUCCESS";

                    return (
                      <tr key={log.id} className="hover:bg-[#f9fafb] transition-colors">
                        <td className="py-3 px-4 align-top text-xs text-[#374151] whitespace-nowrap tabular-nums">
                          {formatDateTime(log.createdAt)}
                        </td>
                        <td className="py-3 px-4 align-top text-xs font-mono text-[#111827]">
                          @{log.username}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="text-xs font-medium text-[#111827]">
                            {log.name || log.user?.name || "Tidak terdaftar"}
                          </div>
                          {log.user?.position && (
                            <div className="text-xs text-[#6b7280]">
                              {log.user.position.name}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          {isSuccess ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#f0fdf4] border border-[#bbf7d0] text-xs font-medium text-[#15803d]">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              Berhasil
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#fef2f2] border border-[#fecaca] text-xs font-medium text-[#b91c1c]">
                              <XCircle className="w-3 h-3" aria-hidden="true" />
                              Gagal
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top font-mono text-xs text-[#4b5563] whitespace-nowrap">
                          {log.ipAddress || "-"}
                        </td>
                        <td className="py-3 px-4 align-top text-xs text-[#4b5563]">
                          <div className="flex items-center gap-1.5" title={log.userAgent || ""}>
                            <DeviceIcon className="w-3.5 h-3.5 text-[#6b7280] shrink-0" aria-hidden="true" />
                            <span>
                              {ua.browser} / {ua.os}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 align-top text-xs">
                          {isSuccess ? (
                            <span className="text-[#6b7280]">Login berhasil</span>
                          ) : (
                            <span className="text-[#b91c1c]">
                              {log.failReason || "Autentikasi gagal"}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading && logs.length > 0 && (
            <div className="px-5 py-3 border-t border-[#e5e7eb] bg-[#f9fafb] flex flex-wrap items-center justify-between gap-3 text-xs text-[#6b7280]">
              <div className="tabular-nums">
                Halaman <strong className="text-[#111827]">{page}</strong> dari{" "}
                <strong className="text-[#111827]">{totalPages}</strong> ({stats.totalFiltered} data)
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="h-8 px-2.5 bg-white border border-[#e5e7eb] rounded-md text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page >= totalPages}
                  className="h-8 px-2.5 bg-white border border-[#e5e7eb] rounded-md text-[#374151] hover:bg-[#f3f4f6] inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                >
                  <span>Berikutnya</span>
                  <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
