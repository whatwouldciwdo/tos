"use client";

import Image from "next/image";
import { FormEvent, useEffect, useState } from "react";
import { Eye, EyeOff, HelpCircle, History } from "lucide-react";
import { Modal } from "@/components/Modal";
import { APP_VERSION, CHANGELOG, ChangelogEntry } from "@/lib/changelog";

const LOGIN_SLIDES = [
  {
    src: "/login-slides/slide-1.webp",
    alt: "Unit Pembangkit PLTGU Cilegon",
  },
  {
    src: "/login-slides/slide-2.webp",
    alt: "Kawasan PT PLN Indonesia Power UBP Cilegon",
  },
  {
    src: "/login-slides/slide-3.webp",
    alt: "Area Pembangkit dan Saluran Pendingin PLTGU Cilegon",
  },
  {
    src: "/login-slides/slide-4.webp",
    alt: "Tangki HSD Fuel Oil PLTGU Cilegon",
  },
];

const CHANGE_BADGE_STYLE: Record<
  ChangelogEntry["changes"][number]["type"],
  { label: string; className: string }
> = {
  fitur: {
    label: "Fitur",
    className: "bg-[#f0fdf4] text-[#15803d] border-[#bbf7d0]",
  },
  peningkatan: {
    label: "Peningkatan",
    className: "bg-[#eff6ff] text-[#1d4ed8] border-[#bfdbfe]",
  },
  perbaikan: {
    label: "Perbaikan",
    className: "bg-[#fffbeb] text-[#b45309] border-[#fde68a]",
  },
};

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isSlidePaused, setIsSlidePaused] = useState(false);

  useEffect(() => {
    if (isSlidePaused) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % LOGIN_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isSlidePaused]);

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
    <main className="min-h-screen bg-[#b3b9c5] flex items-center justify-center p-4 sm:p-8 text-[#1f2937]">
      <div
        className="w-full max-w-[1040px] rounded-[32px] p-3.5 sm:p-4 shadow-[0_28px_70px_rgba(15,23,42,0.18)] grid grid-cols-1 lg:grid-cols-12 gap-2 min-h-[630px]"
        style={{
          background:
            "linear-gradient(155deg, #f3f3f4 0%, #f5f4ef 46%, #f8efc7 100%)",
        }}
      >
        {/* Left column: login form */}
        <section className="lg:col-span-5 flex flex-col justify-between px-6 sm:px-9 py-6">
          {/* Center login form with enlarged centered TOS logo */}
          <div className="my-auto py-4 w-full max-w-[300px] mx-auto">
            <div className="text-center space-y-1">
              <div className="flex justify-center mb-4">
                <div className="w-[76px] h-[76px] rounded-2xl overflow-hidden bg-white shadow-sm border border-[#e6e4dc] flex items-center justify-center">
                  <Image
                    src="/pln-tos-logo.jpg"
                    alt="Logo TOS"
                    width={76}
                    height={76}
                    priority
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
              <h1 className="text-[28px] leading-tight font-normal tracking-tight text-[#1f2937]">
                Masuk ke Akun
              </h1>
              <p className="text-xs text-[#6b7280]">
                TOR Online System UBP Cilegon
              </p>
            </div>

            <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[11px] text-[#787878] pl-3.5 mb-1.5"
                >
                  Username
                </label>
                <input
                  id="login-username"
                  type="text"
                  placeholder="Masukkan username"
                  className="w-full h-11 px-5 bg-white/85 border border-white rounded-full text-sm text-[#1f2937] placeholder:text-[#9ca3af] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:bg-white focus:border-[#e6d178] focus:outline-none transition-colors"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  autoComplete="username"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[11px] text-[#787878] pl-3.5 mb-1.5"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Masukkan password"
                    className="w-full h-11 pl-5 pr-11 bg-white/85 border border-white rounded-full text-sm text-[#1f2937] placeholder:text-[#9ca3af] shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus:bg-white focus:border-[#e6d178] focus:outline-none transition-colors"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={
                      showPassword ? "Sembunyikan password" : "Lihat password"
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#6b7280] hover:text-[#1f2937] cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      <Eye className="w-4 h-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="px-4 py-2.5 rounded-2xl bg-[#fef2f2]/95 border border-[#fecaca] text-xs text-[#b91c1c]">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 mt-1 bg-[#fcdb59] hover:bg-[#f5cf3d] text-[#1f2937] text-sm font-medium rounded-full shadow-[0_3px_12px_rgba(245,207,61,0.35)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {loading ? "Memproses..." : "Masuk"}
              </button>
            </form>

            {/* Secondary pill actions matching reference balance */}
            <div className="mt-3.5 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setChangelogOpen(true)}
                className="h-10 px-3 rounded-full border border-[#d6d3c4] bg-white/25 hover:bg-white/60 text-xs font-medium text-[#374151] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <History className="w-3.5 h-3.5 text-[#4b5563]" aria-hidden="true" />
                <span>Rilis v{APP_VERSION}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowHelp((v) => !v)}
                className="h-10 px-3 rounded-full border border-[#d6d3c4] bg-white/25 hover:bg-white/60 text-xs font-medium text-[#374151] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <HelpCircle
                  className="w-3.5 h-3.5 text-[#4b5563]"
                  aria-hidden="true"
                />
                <span>Bantuan</span>
              </button>
            </div>

            {showHelp && (
              <p className="mt-3 text-[11px] text-center text-[#57534e] bg-white/65 border border-[#e5e2d3] rounded-2xl px-3.5 py-2 leading-relaxed">
                Untuk pendaftaran akun baru atau reset password, silakan hubungi
                Administrator Bidang / Enjiniring.
              </p>
            )}
          </div>

          {/* Bottom footer links */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#787878]">
            <span>
              Belum punya akun?{" "}
              <button
                type="button"
                onClick={() => setShowHelp(true)}
                className="underline underline-offset-2 text-[#374151] hover:text-[#111827] cursor-pointer"
              >
                Hubungi Admin
              </button>
            </span>
            <button
              type="button"
              onClick={() => setChangelogOpen(true)}
              className="underline underline-offset-2 text-[#4b5563] hover:text-[#111827] cursor-pointer"
            >
              Catatan Rilis
            </button>
          </div>
        </section>

        {/* Right column: auto-scroll WebP photo slider */}
        <section
          className="hidden lg:block lg:col-span-7 relative rounded-[24px] overflow-hidden bg-[#1f2937] min-h-[590px]"
          onMouseEnter={() => setIsSlidePaused(true)}
          onMouseLeave={() => setIsSlidePaused(false)}
          aria-label="Galeri PLTGU Cilegon"
        >
          <div
            className="flex h-full w-full transition-transform duration-700 ease-in-out"
            style={{ transform: `translateX(-${activeSlide * 100}%)` }}
          >
            {LOGIN_SLIDES.map((slide, idx) => (
              <div
                key={slide.src}
                className="relative h-full w-full min-w-full shrink-0"
              >
                <Image
                  src={slide.src}
                  alt={slide.alt}
                  fill
                  unoptimized
                  priority={idx === 0}
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  className="object-cover object-center"
                />
              </div>
            ))}
          </div>

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-black/30 backdrop-blur-sm">
            {LOGIN_SLIDES.map((slide, idx) => (
              <button
                key={slide.src}
                type="button"
                onClick={() => setActiveSlide(idx)}
                aria-label={`Tampilkan gambar ${idx + 1}`}
                aria-current={activeSlide === idx ? "true" : undefined}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  activeSlide === idx
                    ? "w-5 bg-[#fcdb59]"
                    : "w-1.5 bg-white/60 hover:bg-white/90"
                }`}
              />
            ))}
          </div>
        </section>
      </div>

      <Modal
        isOpen={changelogOpen}
        onClose={() => setChangelogOpen(false)}
        title={`Riwayat Pembaruan (v${APP_VERSION})`}
        size="lg"
      >
        <div className="space-y-3">
          {CHANGELOG.map((entry) => (
            <div
              key={entry.version}
              className="p-4 rounded-lg bg-[#f9fafb] border border-[#e5e7eb] space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold text-[#111827]">
                    v{entry.version}
                  </span>
                  {entry.isLatest && (
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-[#f0fdf4] text-[#15803d] border border-[#bbf7d0]">
                      Terbaru
                    </span>
                  )}
                  <span className="text-xs font-medium text-[#374151]">
                    {entry.title}
                  </span>
                </div>
                <span className="text-xs text-[#6b7280]">{entry.date}</span>
              </div>

              <ul className="space-y-1.5">
                {entry.changes.map((item, idx) => {
                  const badge = CHANGE_BADGE_STYLE[item.type];
                  return (
                    <li
                      key={`${entry.version}-${idx}`}
                      className="flex items-start gap-2 text-xs text-[#374151] leading-relaxed"
                    >
                      <span
                        className={`px-1.5 py-0.5 rounded border text-xs font-medium shrink-0 ${badge.className}`}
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
