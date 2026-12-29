import type { DateFormatOption, WeekStart } from "@/types/sento";

export const MANILA_TIMEZONE = "Asia/Manila";
const MANILA_OFFSET_SUFFIX = "+08:00";

const phpCurrencyFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const phpCompactFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  notation: "compact",
  maximumFractionDigits: 1,
});

export function formatPHP(value: number | string): string {
  const numericValue = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(numericValue)) {
    return "₱0.00";
  }
  return phpCurrencyFormatter.format(numericValue);
}

export function formatCompactPHP(value: number): string {
  if (!Number.isFinite(value)) return "₱0";
  if (Math.abs(value) < 1000) {
    return `₱${Math.round(value).toLocaleString("en-PH")}`;
  }
  return phpCompactFormatter.format(value);
}

export function formatSignedPHP(value: number): string {
  if (!Number.isFinite(value) || value === 0) {
    return formatPHP(0);
  }
  const absFormatted = formatPHP(Math.abs(value));
  return value > 0 ? `+${absFormatted}` : `-${absFormatted}`;
}

export function getManilaDateString(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: MANILA_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";

  return `${year}-${month}-${day}`;
}

export function getManilaNowParts(now: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  dateStr: string;
} {
  const dateStr = getManilaDateString(now);
  const [y, m, d] = dateStr.split("-").map(Number);
  return { year: y, month: m, day: d, dateStr };
}

export function parseManilaDateStart(dateString: string): Date {
  return new Date(`${dateString}T00:00:00.000${MANILA_OFFSET_SUFFIX}`);
}

export function parseManilaDateEnd(dateString: string): Date {
  return new Date(`${dateString}T23:59:59.999${MANILA_OFFSET_SUFFIX}`);
}

export function parseManilaDateToUtc(dateString: string): Date {
  return parseManilaDateStart(dateString);
}

export function addDaysToDateString(dateString: string, deltaDays: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = utcDate.getUTCFullYear();
  const m = String(utcDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(utcDate.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getDayOfWeekFromDateString(dateString: string): number {
  // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

export function diffDaysInclusive(startDateStr: string, endDateStr: string): number {
  const [sy, sm, sd] = startDateStr.split("-").map(Number);
  const [ey, em, ed] = endDateStr.split("-").map(Number);
  const startMs = Date.UTC(sy, sm - 1, sd);
  const endMs = Date.UTC(ey, em - 1, ed);
  return Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1);
}

export function getWeekRange(
  referenceDateStr: string,
  weekStartsOn: WeekStart = "MONDAY"
): { startDateStr: string; endDateStr: string } {
  const dow = getDayOfWeekFromDateString(referenceDateStr);
  const offset = weekStartsOn === "MONDAY" ? (dow === 0 ? 6 : dow - 1) : dow;
  const startDateStr = addDaysToDateString(referenceDateStr, -offset);
  const endDateStr = addDaysToDateString(startDateStr, 6);
  return { startDateStr, endDateStr };
}

export function getMonthRange(
  year: number,
  month: number
): { startDateStr: string; endDateStr: string; daysInMonth: number } {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const monthStr = String(month).padStart(2, "0");
  const startDateStr = `${year}-${monthStr}-01`;
  const endDateStr = `${year}-${monthStr}-${String(daysInMonth).padStart(2, "0")}`;
  return { startDateStr, endDateStr, daysInMonth };
}

export function getPreviousMonth(
  year: number,
  month: number
): { year: number; month: number } {
  if (month === 1) {
    return { year: year - 1, month: 12 };
  }
  return { year, month: month - 1 };
}

export function enumerateDateStrings(
  startDateStr: string,
  endDateStr: string
): string[] {
  const result: string[] = [];
  let cursor = startDateStr;
  let guard = 0;
  while (cursor <= endDateStr && guard < 400) {
    result.push(cursor);
    cursor = addDaysToDateString(cursor, 1);
    guard++;
  }
  return result;
}

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function formatMonthYear(year: number, month: number): string {
  return `${LONG_MONTHS[month - 1] ?? "January"} ${year}`;
}

export function formatShortMonthYear(year: number, month: number): string {
  return `${SHORT_MONTHS[month - 1] ?? "Jan"} ${year}`;
}

export function formatDateString(
  dateStr: string,
  format: DateFormatOption | "short" | "weekdayShort" | "long" = "MMM d, yyyy"
): string {
  const [yStr, mStr, dStr] = dateStr.split("-");
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  if (!y || !m || !d) return dateStr;

  if (format === "yyyy-MM-dd") {
    return dateStr;
  }
  if (format === "dd/MM/yyyy") {
    return `${dStr}/${mStr}/${yStr}`;
  }
  if (format === "MM/dd/yyyy") {
    return `${mStr}/${dStr}/${yStr}`;
  }
  if (format === "short") {
    return `${SHORT_MONTHS[m - 1]} ${d}`;
  }
  if (format === "weekdayShort") {
    const dow = getDayOfWeekFromDateString(dateStr);
    return `${SHORT_WEEKDAYS[dow]} ${d}`;
  }
  if (format === "long") {
    const dow = getDayOfWeekFromDateString(dateStr);
    const fullWeekdays = [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ];
    return `${fullWeekdays[dow]}, ${LONG_MONTHS[m - 1]} ${d}, ${y}`;
  }
  return `${SHORT_MONTHS[m - 1]} ${d}, ${y}`;
}

export function formatManilaDate(
  date: Date | string,
  style: "short" | "medium" | "long" | DateFormatOption = "medium"
): string {
  const dateStr =
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : getManilaDateString(typeof date === "string" ? new Date(date) : date);

  if (style === "medium") {
    return formatDateString(dateStr, "MMM d, yyyy");
  }
  return formatDateString(dateStr, style);
}

export function formatDateRangeLabel(startDateStr: string, endDateStr: string): string {
  if (startDateStr === endDateStr) {
    return formatDateString(startDateStr, "MMM d, yyyy");
  }
  const [sy] = startDateStr.split("-");
  const [ey] = endDateStr.split("-");
  if (sy === ey) {
    return `${formatDateString(startDateStr, "short")} – ${formatDateString(
      endDateStr,
      "MMM d, yyyy"
    )}`;
  }
  return `${formatDateString(startDateStr, "MMM d, yyyy")} – ${formatDateString(
    endDateStr,
    "MMM d, yyyy"
  )}`;
}

export function isValidDateString(value: string | undefined | null): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}
