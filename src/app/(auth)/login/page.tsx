"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { History } from "lucide-react";
import { Modal } from "@/components/Modal";
import { APP_VERSION, CHANGELOG, ChangelogEntry } from "@/lib/changelog";

const CHANGE_BADGE_STYLE: Record<
  ChangelogEntry["changes"][number]["type"],
  { label: string; className: string }
> = {
  fitur: {
    label: "Fitur",
    className: "bg-[#42ff6b]/15 text-[#42ff6b] border-[#42ff6b]/30",
  },
  peningkatan: {
    label: "Peningkatan",
    className: "bg-blue-500/15 text-blue-300 border-blue-500/30",
  },
  perbaikan: {
    label: "Perbaikan",
    className: "bg-yellow-500/15 text-yellow-300 border-yellow-500/30",
  },
};

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changelogOpen, setChangelogOpen] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error?.message || data.message || "Login gagal");
        setLoading(false);
        return;
      }

      window.location.href = "/dashboard";
    } catch (err) {
      console.error(err);
      setError("Terjadi kesalahan jaringan");
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex neu-bg text-white">
      <section className="relative hidden md:block w-[35%] max-w-md shadow-[8px_0_24px_rgba(0,0,0,0.45)]">
        <Image
          src="/login-bg.jpg"
          alt="Login background"
          fill
          priority
          className="object-cover"
        />
        <div className="absolute inset-y-0 right-0 w-[2px] bg-[#42ff6b] shadow-[0_0_12px_rgba(66,255,107,0.6)]" />
        <div className="absolute inset-y-0 left-0 flex items-center">
          <p className="ml-10 text-5xl font-semibold tracking-[0.2em] [writing-mode:vertical-rl] rotate-180 drop-shadow-lg">
            Login
          </p>
        </div>
      </section>

      <section className="flex-1 flex items-center justify-center px-6 md:px-16 py-10">
        <div className="w-full max-w-md neu-card p-8 md:p-10 space-y-8">
          <div className="flex flex-col items-center text-center">
            <div className="mb-6 p-3 neu-inset rounded-2xl">
              <Image
                src="/pln-tos-logo.jpg"
                alt="TOR Logo"
                width={150}
                height={150}
                className="object-contain rounded-xl"
              />
            </div>
            
            <h1 className="text-3xl md:text-4xl font-serif font-semibold bg-gradient-to-r from-white via-[#42ff6b] to-white bg-clip-text text-transparent animate-gradient bg-[length:200%_auto]">
              Tor Online System
            </h1>
            <p className="mt-2 text-sm text-gray-400">
              Let&apos;s log you in quickly
            </p>
          </div>

          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <input
                type="text"
                placeholder="username"
                className="w-full neu-inset px-4 py-3.5 text-sm text-white outline-none focus:ring-1 focus:ring-[#42ff6b]/50 placeholder:text-gray-400"
                style={{ color: "#ffffff" }}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
              />
            </div>
            <div>
              <input
                type="password"
                placeholder="password"
                className="w-full neu-inset px-4 py-3.5 text-sm text-white outline-none focus:ring-1 focus:ring-[#42ff6b]/50 placeholder:text-gray-400"
                style={{ color: "#ffffff" }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
            </div>

            {error && (
              <div className="neu-inset-sm px-3.5 py-2.5 border border-red-500/30">
                <p className="text-xs text-red-400">{error}</p>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full neu-btn-accent px-4 py-3.5 text-sm font-bold tracking-wider disabled:opacity-60"
              >
                {loading ? "Logging in..." : "LOGIN"}
              </button>
            </div>
          </form>

          <div className="flex flex-col items-center gap-3 pt-2">
            <div className="flex flex-col items-center gap-1 text-xs md:flex-row md:justify-center md:gap-2">
              <span className="text-gray-400">don&apos;t have an account?</span>
              <button type="button" className="text-[#42ff6b] hover:underline font-medium">
                Please Contact Administrator
              </button>
            </div>

            <button
              type="button"
              onClick={() => setChangelogOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full neu-inset-sm text-[11px] text-gray-400 hover:text-[#42ff6b] transition-colors cursor-pointer"
            >
              <History className="w-3 h-3" />
              <span className="font-mono font-semibold text-gray-300">v{APP_VERSION}</span>
              <span className="text-gray-500">•</span>
              <span>Changelog</span>
            </button>
          </div>
        </div>
      </section>

      <Modal
        isOpen={changelogOpen}
        onClose={() => setChangelogOpen(false)}
        title={`Riwayat Pembaruan (v${APP_VERSION})`}
        size="lg"
      >
        <div className="space-y-4">
          {CHANGELOG.map((entry) => (
            <div
              key={entry.version}
              className={`neu-inset-sm p-4 rounded-xl border space-y-2.5 ${
                entry.isLatest ? "border-[#42ff6b]/35" : "border-white/5"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-white">
                    v{entry.version}
                  </span>
                  {entry.isLatest && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#42ff6b]/20 text-[#42ff6b] border border-[#42ff6b]/40">
                      Terbaru
                    </span>
                  )}
                  <span className="text-xs font-medium text-gray-300">
                    — {entry.title}
                  </span>
                </div>
                <span className="text-[11px] text-gray-400">{entry.date}</span>
              </div>

              <ul className="space-y-1.5 pt-0.5">
                {entry.changes.map((item, idx) => {
                  const badge = CHANGE_BADGE_STYLE[item.type];
                  return (
                    <li
                      key={`${entry.version}-${idx}`}
                      className="flex items-start gap-2 text-xs text-gray-300 leading-relaxed"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0 mt-0.5 ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span>{item.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </Modal>
    </main>
  );
}
