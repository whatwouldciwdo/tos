import { prisma } from "@/lib/prisma";

function getBidangCode(bidang?: { code?: string | null; name?: string | null } | null): string {
  if (bidang?.code) {
    const cleaned = bidang.code.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
    if (cleaned) return cleaned;
  }

  const name = (bidang?.name || "UMUM")
    .replace(/^Bidang\s+/i, "")
    .trim()
    .toUpperCase();

  const words = name.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return words
      .map((w) => w[0])
      .join("")
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 5) || "TOR";
  }

  return name.replace(/[^A-Z0-9]/g, "").slice(0, 4) || "TOR";
}

function getWorkTypeCode(workType?: string | null): string {
  const normalized = (workType || "").trim().toLowerCase();
  if (!normalized) return "UM";
  const hasJasa = normalized.includes("jasa");
  const hasMaterial = normalized.includes("material") || normalized.includes("barang");
  if (hasJasa && hasMaterial) return "JM";
  if (hasJasa) return "JS";
  if (hasMaterial) return "MT";
  return "UM";
}

export function isStructuredTorNumber(value?: string | null): boolean {
  if (!value) return false;
  return /^TOR-[A-Z0-9]+-[A-Z]{2}-\d{4}-\d{4,}$/.test(value.trim());
}

/**
 * Generate a clean, structured, unique Document ID:
 * TOR-{KODE_BIDANG}-{JS|MT|JM|UM}-{TAHUN}-{URUT_4_DIGIT}
 * Example: TOR-HAR-JM-2026-0001, TOR-HAR-JS-2026-0002
 */
export async function generateStructuredTorNumber(params: {
  bidangId: number;
  workType?: string | null;
  year?: number | null;
}): Promise<string> {
  const bidang = await prisma.bidang.findUnique({
    where: { id: params.bidangId },
    select: { code: true, name: true },
  });

  const bidangCode = getBidangCode(bidang);
  const workCode = getWorkTypeCode(params.workType);
  const year =
    params.year && Number.isFinite(params.year) && params.year >= 2000 && params.year <= 2100
      ? Math.trunc(params.year)
      : new Date().getFullYear();

  const prefix = `TOR-${bidangCode}-${workCode}-${year}-`;

  const existing = await prisma.tor.findMany({
    where: {
      number: {
        startsWith: prefix,
      },
    },
    select: { number: true },
  });

  let maxSeq = 0;
  for (const row of existing) {
    if (!row.number) continue;
    const suffix = row.number.slice(prefix.length);
    const parsed = parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > maxSeq) {
      maxSeq = parsed;
    }
  }

  const nextSeq = String(maxSeq + 1).padStart(4, "0");
  return `${prefix}${nextSeq}`;
}
