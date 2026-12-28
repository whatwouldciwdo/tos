"use client";

import Link from "next/link";
import Image from "next/image";
import { Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-[#111827] px-6">
      <div className="max-w-md w-full bg-white border border-[#e5e7eb] rounded-xl p-8 text-center space-y-5">
        <div className="flex justify-center">
          <Image
            src="/pln-tos-logo.jpg"
            alt="TOR Online System"
            width={64}
            height={64}
            className="object-contain rounded-lg border border-[#e5e7eb]"
          />
        </div>

        <div className="space-y-1.5">
          <p className="text-sm font-mono font-medium text-[#6b7280]">404</p>
          <h1 className="text-xl font-semibold text-[#111827]">
            Halaman tidak ditemukan
          </h1>
          <p className="text-sm text-[#6b7280]">
            Halaman mungkin telah dipindahkan, dihapus, atau alamat URL tidak sesuai.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 justify-center pt-2">
          <Link
            href="/tor"
            className="h-9 px-4 bg-[#111827] text-white text-sm font-medium rounded-lg hover:bg-[#1f2937] inline-flex items-center gap-1.5"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={() => window.history.back()}
            className="h-9 px-4 bg-white border border-[#e5e7eb] text-[#374151] text-sm font-medium rounded-lg hover:bg-[#f3f4f6] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Kembali</span>
          </button>
        </div>
      </div>
    </div>
  );
}
