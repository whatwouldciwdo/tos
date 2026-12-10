import type { TabId } from "@/app/(main)/tor/create/types";
import { AiProvider, getEffectiveAiSettings } from "./config";
import { callLlm } from "./providers";

export type FindingSeverity = "critical" | "warning" | "info";

export type FindingCategory =
  | "Inkonsistensi Data & Angka"
  | "Kelengkapan & Anomali"
  | "Typo & Penulisan"
  | "Kualitas Teknis & Ruang Lingkup";

export interface AiFinding {
  category: FindingCategory;
  severity: FindingSeverity;
  title: string;
  detail: string;
  suggestion?: string;
  tabId?: TabId;
  tabLabel?: string;
}

export interface TorAnalysisResult {
  status: "valid" | "needs_revision" | "critical_issues";
  score: number;
  summary: string;
  findings: AiFinding[];
  provider: AiProvider;
  model: string;
  analyzedAt: string;
}

const TAB_LABELS: Record<TabId, string> = {
  "informasi-umum": "Tab 1: Informasi Umum",
  "pendahuluan": "Tab 2: Pendahuluan",
  "tahapan-pekerjaan": "Tab 3: Tahapan Pekerjaan",
  "usulan": "Tab 4: Usulan & RAB",
  "lembar-pengesahan": "Tab 5: Lembar Pengesahan",
  "lampiran": "Tab 6: Lampiran",
};

const VALID_TABS = new Set<TabId>(Object.keys(TAB_LABELS) as TabId[]);

const VALID_CATEGORIES: FindingCategory[] = [
  "Inkonsistensi Data & Angka",
  "Kelengkapan & Anomali",
  "Typo & Penulisan",
  "Kualitas Teknis & Ruang Lingkup",
];

function stripHtml(html?: string | null): string {
  if (!html) return "";
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\r/g, "")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function truncate(text: string, max = 3500): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}... [dipotong, total ${text.length} karakter]`;
}

function formatRupiah(val: number): string {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(val);
}

function formatDate(d?: Date | string | null): string {
  if (!d) return "(kosong)";
  const dt = typeof d === "string" ? new Date(d) : d;
  if (Number.isNaN(dt.getTime())) return String(d);
  return dt.toISOString().split("T")[0];
}

function summarizeWorkStages(workStagesData: any): { text: string; isEmpty: boolean } {
  if (!workStagesData || typeof workStagesData !== "object") {
    return { text: "(belum diisi)", isEmpty: true };
  }
  const years = Array.isArray(workStagesData.years) ? workStagesData.years : [];
  const rows = Array.isArray(workStagesData.rows) ? workStagesData.rows : [];
  if (rows.length === 0) {
    return { text: "(tabel jadwal kosong - 0 baris tahapan)", isEmpty: true };
  }

  let activeCells = 0;
  const lines = rows.map((row: any, idx: number) => {
    const activeMonths: string[] = [];
    for (const yr of years) {
      const yrSchedule = row?.schedule?.[yr.id] || {};
      const months = Array.isArray(yr.months) ? yr.months : [];
      for (const [mIdxStr, isActive] of Object.entries(yrSchedule)) {
        if (isActive) {
          activeCells++;
          const mIdx = Number(mIdxStr);
          activeMonths.push(`${months[mIdx] || `Bulan-${mIdx + 1}`} ${yr.label}`);
        }
      }
    }
    return `  ${row.no ?? idx + 1}. ${row.description || "(tanpa deskripsi)"} -> Jadwal: ${
      activeMonths.length > 0 ? activeMonths.join(", ") : "(belum dicentang)"
    }`;
  });

  return {
    text: `Tahun pada Gantt: ${years.map((y: any) => y.label).join(", ") || "-"}\n${lines.join("\n")}`,
    isEmpty: activeCells === 0,
  };
}

function summarizeLampiranTable(label: string, data: any): string {
  if (!data) return `${label}: (kosong)`;
  if (Array.isArray(data)) {
    if (data.length === 0) return `${label}: (kosong - 0 baris)`;
    const preview = data.slice(0, 8).map((row) => JSON.stringify(row)).join("\n  ");
    return `${label}: ${data.length} baris.\n  ${truncate(preview, 1000)}`;
  }
  if (typeof data === "object") {
    const str = JSON.stringify(data);
    return `${label}: ${truncate(str, 1000)}`;
  }
  return `${label}: ${String(data)}`;
}

/**
 * Validasi deterministik (matematis & kelengkapan) agar AI tidak halusinasi angka.
 */
function runDeterministicChecks(tor: any): string[] {
  const notes: string[] = [];

  // 1. Cek periode tanggal
  if (tor.projectStartDate && tor.projectEndDate) {
    const start = new Date(tor.projectStartDate);
    const end = new Date(tor.projectEndDate);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      if (end < start) {
        notes.push(
          `[KRITIS - Tab 1] Tanggal selesai proyek (${formatDate(end)}) lebih awal daripada tanggal mulai (${formatDate(start)}).`
        );
      }
      if (tor.executionYear && start.getFullYear() !== Number(tor.executionYear) && end.getFullYear() !== Number(tor.executionYear)) {
        notes.push(
          `[PERINGATAN - Tab 1] Tahun Pelaksanaan (${tor.executionYear}) tidak cocok dengan rentang Tanggal Mulai-Selesai (${formatDate(start)} s.d. ${formatDate(end)}).`
        );
      }
    }
  } else {
    notes.push(`[PERINGATAN - Tab 1] Tanggal mulai dan/atau tanggal selesai proyek belum diisi.`);
  }

  // 2. Cek RAB & PPN
  const items = Array.isArray(tor.budgetItems) ? tor.budgetItems : [];
  if (items.length > 0) {
    let calcSubtotal = 0;
    for (const item of items) {
      const qty = Number(item.quantity || 0);
      const price = Number(item.unitPrice || 0);
      const total = Number(item.totalPrice || 0);
      const expectedTotal = Math.round(qty * price * 100) / 100;
      calcSubtotal += total;
      if (Math.abs(expectedTotal - total) > 1) {
        notes.push(
          `[KRITIS - Tab 4] Item RAB "${item.item}": qty (${qty}) x harga satuan (${formatRupiah(price)}) = ${formatRupiah(expectedTotal)}, tetapi tercatat ${formatRupiah(total)}.`
        );
      }
    }

    const storedSubtotal = Number(tor.subtotal || 0);
    if (storedSubtotal > 0 && Math.abs(calcSubtotal - storedSubtotal) > 1) {
      notes.push(
        `[KRITIS - Tab 4] Total item RAB (${formatRupiah(calcSubtotal)}) berbeda dengan Subtotal tersimpan (${formatRupiah(storedSubtotal)}).`
      );
    }

    const ppnRate = Number(tor.ppnRate ?? 11);
    const ppnIncluded = tor.ppnIncluded !== false;
    const storedPpn = Number(tor.ppn || 0);
    const storedGrandTotal = Number(tor.grandTotal || 0);
    const baseSub = storedSubtotal > 0 ? storedSubtotal : calcSubtotal;

    if (ppnIncluded && baseSub > 0) {
      const expectedPpn = (baseSub * ppnRate) / 100;
      const diffPpn = Math.abs(expectedPpn - storedPpn);
      if (diffPpn >= 1) {
        notes.push(
          `[PERINGATAN - Tab 4] Perhitungan PPN ${ppnRate}% dari Subtotal Rp ${formatRupiah(baseSub)} seharusnya Rp ${formatRupiah(expectedPpn)}, tetapi tercatat Rp ${formatRupiah(storedPpn)} (selisih Rp ${formatRupiah(diffPpn)}).`
        );
      }
      const expectedGrand = baseSub + storedPpn;
      if (storedGrandTotal > 0 && Math.abs(expectedGrand - storedGrandTotal) >= 1) {
        notes.push(
          `[KRITIS - Tab 4] Grand Total RAB tercatat Rp ${formatRupiah(storedGrandTotal)}, sedangkan Subtotal + PPN = Rp ${formatRupiah(expectedGrand)}.`
        );
      }
    }

    const budgetAmount = Number(tor.budgetAmount || 0);
    if (budgetAmount > 0 && storedGrandTotal > 0 && Math.abs(budgetAmount - storedGrandTotal) >= 1) {
      notes.push(
        `[PERINGATAN - Tab 1 & Tab 4] Nilai Anggaran di Tab 1 (Rp ${formatRupiah(budgetAmount)}) berbeda dengan Grand Total RAB di Tab 4 (Rp ${formatRupiah(storedGrandTotal)}).`
      );
    }
  } else {
    notes.push(`[PERINGATAN - Tab 4] Tabel RAB (budgetItems) masih kosong.`);
  }

  // 3. Cek tabel jadwal tahapan
  const wsSummary = summarizeWorkStages(tor.workStagesData);
  if (wsSummary.isEmpty) {
    notes.push(`[PERINGATAN - Tab 3] Tabel Jadwal Tahapan Pekerjaan (Gantt) masih kosong atau belum ada bulan yang ditandai.`);
  }

  // 4. Cek lembar pengesahan
  const sigs = Array.isArray(tor.approvalSignatures) ? tor.approvalSignatures : [];
  if (sigs.length === 0) {
    notes.push(`[PERINGATAN - Tab 5] Lembar Pengesahan belum memiliki daftar penandatangan.`);
  } else {
    const incomplete = sigs.filter((s: any) => !s?.name?.trim() || !s?.position?.trim());
    if (incomplete.length > 0) {
      notes.push(`[PERINGATAN - Tab 5] Terdapat ${incomplete.length} baris pada Lembar Pengesahan yang Nama atau Jabatannya masih kosong.`);
    }
  }

  return notes;
}

function buildTorDocumentSnapshot(tor: any): string {
  const wsSummary = summarizeWorkStages(tor.workStagesData);

  const items = Array.isArray(tor.budgetItems) ? tor.budgetItems : [];
  const rabLines =
    items.length > 0
      ? items
          .map(
            (it: any, idx: number) =>
              `  ${idx + 1}. ${it.item} (${it.description || "-"}) | Qty: ${Number(it.quantity)} ${it.unit} | Harga Satuan: ${formatRupiah(Number(it.unitPrice))} | Total: ${formatRupiah(Number(it.totalPrice))}`
          )
          .join("\n")
      : "  (kosong)";

  const directors = Array.isArray(tor.directorProposals)
    ? tor.directorProposals.map((d: any) => d?.name).filter(Boolean).join(", ")
    : tor.directorProposal || "(kosong)";

  const fieldDirectors = Array.isArray(tor.fieldDirectorProposals)
    ? tor.fieldDirectorProposals.map((d: any) => d?.name).filter(Boolean).join(", ")
    : Array.isArray(tor.fieldDirectorProposal)
    ? tor.fieldDirectorProposal.join(", ")
    : "(kosong)";

  const sigs = Array.isArray(tor.approvalSignatures) ? tor.approvalSignatures : [];
  const sigLines =
    sigs.length > 0
      ? sigs
          .map(
            (s: any, idx: number) =>
              `  ${idx + 1}. ${s.role || "-"} | Nama: ${s.name || "(kosong)"} | Jabatan: ${s.position || "(kosong)"} | Tanggal: ${s.date || "(kosong)"}`
          )
          .join("\n")
      : "  (kosong)";

  const attachments = Array.isArray(tor.attachments) ? tor.attachments : [];
  const attachmentLines =
    attachments.length > 0
      ? attachments.map((a: any, idx: number) => `  ${idx + 1}. ${a.name || a.filename} (${a.type || "file"})`).join("\n")
      : "  (tidak ada file lampiran diunggah)";

  const deterministicNotes = runDeterministicChecks(tor);

  return `
=== RINGKASAN CEK OTOMATIS SISTEM (FAKTA MATEMATIKA & KELENGKAPAN) ===
${deterministicNotes.length > 0 ? deterministicNotes.map((n) => `- ${n}`).join("\n") : "- Tidak ada anomali matematis dasar yang terdeteksi otomatis."}

=== TAB 1: INFORMASI UMUM ===
- Nomor TOR: ${tor.number || "(draft)"}
- Bidang: ${tor.bidang?.name || "-"}
- Pembuat: ${tor.creator?.name || "-"} (${tor.creator?.position?.name || "-"})
- Tanggal Pembuatan: ${formatDate(tor.creationDate)}
- Tahun Pembuatan: ${tor.creationYear ?? "(kosong)"}
- Jenis Anggaran: ${tor.budgetType || "(kosong)"}
- Jenis Pekerjaan: ${tor.workType || "(kosong)"}
- Program / Judul Program: ${tor.program || "(kosong)"}
- Tahun RKA: ${tor.rkaYear ?? "(kosong)"}
- Tanggal Mulai Proyek: ${formatDate(tor.projectStartDate)}
- Tanggal Selesai Proyek: ${formatDate(tor.projectEndDate)}
- Tahun Pelaksanaan: ${tor.executionYear ?? "(kosong)"}
- Mata Uang: ${tor.budgetCurrency || "IDR"}
- Nilai Anggaran (Tab 1): ${tor.budgetAmount != null ? formatRupiah(Number(tor.budgetAmount)) : "(kosong)"}

=== TAB 2: PENDAHULUAN ===
- Judul TOR: ${tor.title || "(kosong)"}
- Deskripsi Singkat: ${truncate(stripHtml(tor.description), 1500) || "(kosong)"}
- Pendahuluan (Introduction): ${truncate(stripHtml(tor.introduction), 2500) || "(kosong)"}
- Latar Belakang (Background): ${truncate(stripHtml(tor.background), 3000) || "(kosong)"}
- Tujuan (Objective): ${truncate(stripHtml(tor.objective), 2500) || "(kosong)"}
- Ruang Lingkup (Scope): ${truncate(stripHtml(tor.scope), 3500) || "(kosong)"}
- Garansi (Warranty): ${truncate(stripHtml(tor.warranty), 2000) || "(kosong)"}
- Kriteria Diterima (Acceptance Criteria): ${truncate(stripHtml(tor.acceptanceCriteria), 2500) || "(kosong)"}

=== TAB 3: TAHAPAN PEKERJAAN ===
- Durasi: ${tor.duration ? `${tor.duration} ${tor.durationUnit || ""}` : "(kosong)"}
- Spesifikasi Teknis: ${truncate(stripHtml(tor.technicalSpec), 2500) || "(kosong)"}
- Tabel Jadwal Tahapan (Gantt):
${wsSummary.text}
- Penjelasan Tahapan Pekerjaan: ${truncate(stripHtml(tor.workStagesExplanation), 2500) || "(kosong)"}
- Persyaratan Pengiriman: ${truncate(stripHtml(tor.deliveryRequirements), 2000) || "(kosong)"}
- Titik Serah Terima: ${truncate(stripHtml(tor.handoverPoint || tor.deliveryPoint), 1500) || "(kosong)"}
- Mekanisme Serah Terima: ${truncate(stripHtml(tor.handoverMechanism || tor.deliveryMechanism), 2000) || "(kosong)"}

=== TAB 4: USULAN & RAB ===
- Usulan Direksi Pekerjaan: ${directors}
- Usulan Direksi Lapangan: ${fieldDirectors}
- Persyaratan Penyedia / Vendor: ${truncate(stripHtml(tor.vendorRequirements), 2500) || "(kosong)"}
- Metode Pengadaan: ${truncate(stripHtml(tor.procurementMethod), 1500) || "(kosong)"}
- Tata Cara Pembayaran: ${truncate(stripHtml(tor.paymentTerms), 2000) || "(kosong)"}
- Aturan Denda / Penalti: ${truncate(stripHtml(tor.penaltyRules), 1500) || "(kosong)"}
- Persyaratan Lainnya: ${truncate(stripHtml(tor.otherRequirements), 1500) || "(kosong)"}
- Risk Assessment: ${truncate(stripHtml(tor.riskAssessment), 2000) || "(kosong)"}
- Revisi Term of Reference: ${truncate(stripHtml(tor.revisionTermOfReference), 1000) || "(kosong)"}
- Rincian RAB:
${rabLines}
- Ringkasan RAB: Subtotal=${tor.subtotal != null ? formatRupiah(Number(tor.subtotal)) : "(kosong)"} | PPN Included=${tor.ppnIncluded !== false ? "Ya" : "Tidak"} (${tor.ppnRate ?? 11}%) | PPN=${tor.ppn != null ? formatRupiah(Number(tor.ppn)) : "(kosong)"} | Grand Total=${tor.grandTotal != null ? formatRupiah(Number(tor.grandTotal)) : "(kosong)"}

=== TAB 5: LEMBAR PENGESAHAN ===
${sigLines}

=== TAB 6: LAMPIRAN ===
- ${summarizeLampiranTable("TPG (Technical Particulars & Guarantees)", tor.technicalParticulars)}
- ${summarizeLampiranTable("ITP (Inspection & Testing Plan)", tor.inspectionTestingPlans)}
- ${summarizeLampiranTable("DRS (Document Request Sheet)", tor.documentRequestSheets)}
- ${summarizeLampiranTable("PGRS (Performance Guarantee Requirement Sheet)", tor.performanceGuarantees)}
- Daftar File Lampiran Diunggah:
${attachmentLines}
`.trim();
}

function parseJsonFromLlm(rawText: string): any {
  const trimmed = rawText.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    // Try extracting ```json ... ``` block
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    // Try finding first { ... } object
    const firstBrace = trimmed.indexOf("{");
    const lastBrace = trimmed.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
    }
    throw new Error("Respons AI tidak dalam format JSON yang valid.");
  }
}

export async function analyzeTorDocument(tor: any): Promise<TorAnalysisResult> {
  const settings = await getEffectiveAiSettings();

  if (!settings.isEnabled) {
    throw new Error("Fitur analisa AI sebelum submit sedang dinonaktifkan oleh Admin.");
  }

  const systemPrompt = `Anda adalah Auditor & Reviewer Senior Dokumen TOR (Term of Reference) Pengadaan Barang/Jasa di lingkungan PT PLN Indonesia Power.
Tugas Anda adalah melakukan validasi menyeluruh terhadap isi dokumen TOR (Tab 1 sampai Tab 6) SEBELUM dokumen disubmit ke alur approval.

Fokus pemeriksaan Anda:
1. "Inkonsistensi Data & Angka":
   - Kesesuaian perhitungan RAB, Subtotal, PPN (termasuk selisih pembulatan), Grand Total, dan Nilai Anggaran di Tab 1.
   - Kesesuaian tanggal mulai/selesai, tahun RKA, tahun pelaksanaan, durasi di teks vs tabel jadwal tahapan (Gantt).
   - Konsistensi istilah teknis/pekerjaan di judul, pendahuluan, ruang lingkup, dan tahapan.
2. "Kelengkapan & Anomali":
   - Bagian penting yang masih kosong (tabel jadwal, pengesahan, lampiran, kriteria diterima, garansi, metode pengadaan, pembayaran, dll).
   - Anomali pada persyaratan penyedia, aturan denda, atau ruang lingkup yang tidak selaras dengan jenis pekerjaan (Jasa / Material).
3. "Typo & Penulisan":
   - Salah ketik bahasa Indonesia maupun istilah bahasa Inggris (contoh: "permitte", "Comsumable", "reccomendation", "assesment").
   - Ketidaksesuaian penulisan angka dan terbilang (contoh: "180 (seratus) hari kalender" yang seharusnya "seratus delapan puluh").
4. "Kualitas Teknis & Ruang Lingkup":
   - Kejelasan ruang lingkup, deliverable, dan kriteria penerimaan agar tidak menimbulkan multi-tafsir saat pengadaan.

${settings.customInstructions ? `INSTRUKSI TAMBAHAN DARI ADMIN UNIT:\n${settings.customInstructions}\n` : ""}
ATURAN OUTPUT:
- Balas HANYA dengan JSON valid (tanpa teks tambahan di luar JSON) mengikuti skema berikut:
{
  "status": "valid" | "needs_revision" | "critical_issues",
  "score": <integer 0-100>,
  "summary": "<ringkasan eksekutif 2-4 kalimat dalam Bahasa Indonesia yang jelas tentang kesiapan dokumen TOR ini>",
  "findings": [
    {
      "category": "Inkonsistensi Data & Angka" | "Kelengkapan & Anomali" | "Typo & Penulisan" | "Kualitas Teknis & Ruang Lingkup",
      "severity": "critical" | "warning" | "info",
      "title": "<judul singkat temuan>",
      "detail": "<penjelasan spesifik dengan mengutip data/teks/angka yang ditemukan pada dokumen>",
      "suggestion": "<saran perbaikan konkret>",
      "tabId": "informasi-umum" | "pendahuluan" | "tahapan-pekerjaan" | "usulan" | "lembar-pengesahan" | "lampiran"
    }
  ]
}
- Jangan mengada-ada angka atau teks yang tidak ada di dokumen.
- Jika terdapat temuan pada "RINGKASAN CEK OTOMATIS SISTEM", pastikan temuan tersebut ikut dimasukkan dan dijelaskan dengan jelas.
- Gunakan Bahasa Indonesia yang formal, ringkas, dan mudah dipahami.`;

  const userPrompt = `Silakan analisa dokumen TOR berikut secara menyeluruh:\n\n${buildTorDocumentSnapshot(tor)}`;

  const llmResponse = await callLlm({
    provider: settings.provider,
    model: settings.model,
    apiKey: settings.apiKey,
    baseUrl: settings.baseUrl,
    temperature: settings.temperature,
    systemPrompt,
    userPrompt,
    expectJson: true,
    timeoutMs: 75000,
  });

  const parsed = parseJsonFromLlm(llmResponse.text);

  const rawFindings = Array.isArray(parsed?.findings) ? parsed.findings : [];
  const findings: AiFinding[] = rawFindings
    .filter((f: any) => f && (f.title || f.detail))
    .map((f: any) => {
      const category: FindingCategory = VALID_CATEGORIES.includes(f.category)
        ? f.category
        : "Kelengkapan & Anomali";
      const severity: FindingSeverity =
        f.severity === "critical" || f.severity === "warning" || f.severity === "info"
          ? f.severity
          : "warning";
      const tabId: TabId | undefined = VALID_TABS.has(f.tabId) ? f.tabId : undefined;

      return {
        category,
        severity,
        title: String(f.title || "Temuan Validasi").trim(),
        detail: String(f.detail || "").trim(),
        suggestion: f.suggestion ? String(f.suggestion).trim() : undefined,
        tabId,
        tabLabel: tabId ? TAB_LABELS[tabId] : undefined,
      };
    });

  const rawScore = Number(parsed?.score);
  const score = Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 75;

  const status: TorAnalysisResult["status"] =
    parsed?.status === "valid" ||
    parsed?.status === "needs_revision" ||
    parsed?.status === "critical_issues"
      ? parsed.status
      : findings.some((f) => f.severity === "critical")
      ? "critical_issues"
      : findings.length > 0
      ? "needs_revision"
      : "valid";

  return {
    status,
    score,
    summary:
      String(parsed?.summary || "").trim() ||
      (findings.length === 0
        ? "Dokumen TOR terlihat lengkap dan konsisten serta siap dilanjutkan ke tahap approval."
        : "Terdapat beberapa temuan yang disarankan untuk diperiksa atau diperbaiki sebelum dokumen disubmit."),
    findings,
    provider: llmResponse.provider,
    model: llmResponse.model,
    analyzedAt: new Date().toISOString(),
  };
}
