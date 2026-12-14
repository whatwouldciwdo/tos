export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  isLatest?: boolean;
  changes: {
    type: "fitur" | "peningkatan" | "perbaikan";
    text: string;
  }[];
}

export const APP_VERSION = "1.4.0";

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "1.4.0",
    date: "Desember 2026",
    title: "AI Pre-Submit Analysis & Multi-Provider AI",
    isLatest: true,
    changes: [
      {
        type: "fitur",
        text: "Tombol Analyze AI untuk validasi otomatis Tab 1–6 (inkonsistensi angka/RAB, kelengkapan, dan typo) dengan panel sticky minimize saat revisi.",
      },
      {
        type: "fitur",
        text: "Popup konfirmasi sebelum submit dengan pilihan Analisa AI Dulu atau Langsung Submit.",
      },
      {
        type: "fitur",
        text: "Menu Pengaturan AI di panel Super Admin (dukungan Google Gemini, OpenAI/ChatGPT, Claude, dan LLM Lokal).",
      },
      {
        type: "peningkatan",
        text: "Daftar TOR di dashboard kini tampil minimalis (terlipat secara default) dan menampilkan detail flow approval saat diklik.",
      },
      {
        type: "perbaikan",
        text: "Perbaikan stabilitas indikator kolaborasi real-time dan pembersihan codebase.",
      },
    ],
  },
  {
    version: "1.3.0",
    date: "November 2026",
    title: "Bulk Import RAB, Analitik Admin & Cloudflare R2",
    changes: [
      {
        type: "fitur",
        text: "Copy-paste RAB massal langsung dari Excel dan Spreadsheet.",
      },
      {
        type: "fitur",
        text: "Ringkasan jumlah TOR keseluruhan dan tabel durasi penyelesaian TOR untuk Admin.",
      },
      {
        type: "peningkatan",
        text: "Sinkronisasi lampiran otomatis dua arah dengan Cloudflare R2 serta akses online via Cloudflare Tunnel.",
      },
    ],
  },
  {
    version: "1.2.0",
    date: "Oktober 2026",
    title: "Dark Neumorphism UI, Komentar Revisi & Audit Log",
    changes: [
      {
        type: "peningkatan",
        text: "Pembaruan antarmuka Dark Neumorphism di seluruh halaman dan sidebar yang dapat diperkecil.",
      },
      {
        type: "fitur",
        text: "Komentar revisi per-field dengan indikator badge merah pada tab dan field terkait.",
      },
      {
        type: "fitur",
        text: "Filter tab My Drafts pada daftar TOR serta Audit Log Login di panel Super Admin.",
      },
    ],
  },
  {
    version: "1.1.0",
    date: "Juni – September 2026",
    title: "Kolaborasi Real-Time & Infrastruktur Terpusat",
    changes: [
      {
        type: "fitur",
        text: "Kolaborasi penyuntingan dokumen TOR secara real-time menggunakan Yjs dan WebSocket.",
      },
      {
        type: "fitur",
        text: "Dukungan multi-mata uang dan perhitungan PPN otomatis pada RAB.",
      },
      {
        type: "peningkatan",
        text: "Deployment Docker dan migrasi ke database PostgreSQL terpusat.",
      },
    ],
  },
  {
    version: "1.0.0",
    date: "Desember 2025",
    title: "Rilis Awal TOR Online System (TOS)",
    changes: [
      {
        type: "fitur",
        text: "Form penyusunan TOR terstruktur Tab 1–6 (Informasi Umum, Pendahuluan, Tahapan, Usulan/RAB, Pengesahan, dan Lampiran).",
      },
      {
        type: "fitur",
        text: "Template lampiran teknis (TPG Arrester, Battery, AVR), alur approval multi-tahap per bidang, dan export dokumen DOCX.",
      },
    ],
  },
];
