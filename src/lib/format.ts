const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
];

function parseDate(value: Date | string | null | undefined): Date | null {
  if (!value) return null;
  const d = typeof value === "string" ? new Date(value) : value;
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: Date | string | null | undefined): string {
  const d = parseDate(value);
  if (!d) return "-";
  const day = String(d.getDate()).padStart(2, "0");
  const month = MONTHS_SHORT[d.getMonth()];
  const year = d.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateTime(value: Date | string | null | undefined): string {
  const d = parseDate(value);
  if (!d) return "-";
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(d);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const monthIndex = Math.max(0, Math.min(11, Number(get("month")) - 1));
  return `${get("day")} ${MONTHS_SHORT[monthIndex]} ${get("year")}, ${get("hour")}:${get("minute")}`;
}

export function formatCurrency(
  amount: number | string | null | undefined,
  currency = "IDR"
): string {
  if (amount === null || amount === undefined || amount === "") return "-";
  const num = Number(amount);
  if (!Number.isFinite(num)) return "-";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: currency || "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDuration(ms: number): string {
  const safe = Math.max(0, ms);
  const totalMinutes = Math.floor(safe / (1000 * 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const days = Math.floor(hours / 24);
  const remHours = hours % 24;

  if (totalMinutes < 60) {
    return `${Math.max(1, totalMinutes)} mnt`;
  }
  if (days === 0) {
    return minutes > 0 ? `${hours} jam ${minutes} mnt` : `${hours} jam`;
  }
  return remHours > 0 ? `${days} hari ${remHours} jam` : `${days} hari`;
}

export function formatRelativeTime(value: Date | string | null | undefined): string {
  const d = parseDate(value);
  if (!d) return "-";
  const diffMs = Date.now() - d.getTime();
  if (diffMs < 0) return formatDateTime(d);
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "Baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return formatDate(d);
}
