/**
 * One-time idempotent backfill script to reformat legacy TOR numbers
 * into structured Document IDs: TOR-{BIDANG}-{JS|MT|JM|UM}-{TAHUN}-{URUT_4_DIGIT}
 *
 * Usage:
 *   node scripts/backfill-tor-numbers.cjs --dry-run   # preview without modifying DB
 *   node scripts/backfill-tor-numbers.cjs             # apply changes to DB
 */

require("dotenv/config");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const isDryRun = process.argv.includes("--dry-run");

function getBidangCode(bidang) {
  if (bidang && bidang.code) {
    const cleaned = String(bidang.code)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
    if (cleaned) return cleaned;
  }

  const name = String((bidang && bidang.name) || "UMUM")
    .replace(/^Bidang\s+/i, "")
    .trim()
    .toUpperCase();

  const words = name.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (
      words
        .map((w) => w[0])
        .join("")
        .replace(/[^A-Z0-9]/g, "")
        .slice(0, 5) || "TOR"
    );
  }

  return name.replace(/[^A-Z0-9]/g, "").slice(0, 4) || "TOR";
}

function getWorkTypeCode(workType) {
  const normalized = String(workType || "").trim().toLowerCase();
  if (!normalized) return "UM";
  const hasJasa = normalized.includes("jasa");
  const hasMaterial = normalized.includes("material") || normalized.includes("barang");
  if (hasJasa && hasMaterial) return "JM";
  if (hasJasa) return "JS";
  if (hasMaterial) return "MT";
  return "UM";
}

function isStructuredTorNumber(value) {
  if (!value) return false;
  return /^TOR-[A-Z0-9]+-[A-Z]{2}-\d{4}-\d{4,}$/.test(String(value).trim());
}

async function main() {
  const tors = await prisma.tor.findMany({
    include: {
      bidang: {
        select: { id: true, code: true, name: true },
      },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  // Track max sequence already taken per prefix
  const maxSeqByPrefix = new Map();
  for (const tor of tors) {
    if (isStructuredTorNumber(tor.number)) {
      const match = String(tor.number).match(/^(TOR-[A-Z0-9]+-[A-Z]{2}-\d{4}-)(\d+)$/);
      if (match) {
        const prefix = match[1];
        const seq = parseInt(match[2], 10);
        const prev = maxSeqByPrefix.get(prefix) || 0;
        if (seq > prev) maxSeqByPrefix.set(prefix, seq);
      }
    }
  }

  const updates = [];
  for (const tor of tors) {
    if (isStructuredTorNumber(tor.number)) {
      continue;
    }

    const bidangCode = getBidangCode(tor.bidang);
    const workCode = getWorkTypeCode(tor.workType);
    const rawYear =
      tor.executionYear ||
      tor.creationYear ||
      (tor.createdAt ? new Date(tor.createdAt).getFullYear() : new Date().getFullYear());
    const year =
      Number.isFinite(Number(rawYear)) && Number(rawYear) >= 2000 && Number(rawYear) <= 2100
        ? Math.trunc(Number(rawYear))
        : new Date().getFullYear();

    const prefix = `TOR-${bidangCode}-${workCode}-${year}-`;
    const nextSeq = (maxSeqByPrefix.get(prefix) || 0) + 1;
    maxSeqByPrefix.set(prefix, nextSeq);

    const newNumber = `${prefix}${String(nextSeq).padStart(4, "0")}`;
    updates.push({
      id: tor.id,
      oldNumber: tor.number || "(kosong)",
      newNumber,
      title: tor.title,
    });
  }

  console.log(
    `Total TOR: ${tors.length} | Sudah rapi: ${tors.length - updates.length} | Perlu diperbarui: ${updates.length}`
  );

  if (updates.length === 0) {
    console.log("Semua TOR sudah memiliki ID Dokumen terstruktur.");
    return;
  }

  for (const item of updates) {
    console.log(`#${item.id} | ${item.oldNumber} -> ${item.newNumber} | ${item.title}`);
  }

  if (isDryRun) {
    console.log("\n[DRY RUN] Tidak ada data yang diubah. Jalankan tanpa --dry-run untuk menerapkan.");
    return;
  }

  await prisma.$transaction(
    updates.map((item) =>
      prisma.tor.update({
        where: { id: item.id },
        data: { number: item.newNumber },
      })
    )
  );

  console.log(`\nSelesai! ${updates.length} ID Dokumen TOR berhasil diperbarui.`);
}

main()
  .catch((err) => {
    console.error("Backfill gagal:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
