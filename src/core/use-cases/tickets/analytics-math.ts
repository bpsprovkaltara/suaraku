// Pure date/aggregation helpers for service analytics. Extracted from the
// Prisma repository so this regression-prone arithmetic is unit-testable without
// a database. No framework or Prisma coupling.

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// Full Indonesian month names for the monthly report label.
export const BULAN_ID_FULL = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// A single calendar month expressed as an exclusive half-open range [start, end).
// All dates are LOCAL time (matches lastNMonths/countByMonth conventions).
export type MonthRange = { start: Date; end: Date; bulan: number; tahun: number };

/**
 * Returns the last FULL calendar month relative to `now` (local time).
 * Example: now = 2026-06-23 → Mei 2026 → start=2026-05-01, end=2026-06-01 (exclusive).
 */
export function lastFullMonth(now: Date): MonthRange {
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed; this is the current month
  // Previous month (0-indexed)
  const prevMonth = month === 0 ? 11 : month - 1;
  const prevYear = month === 0 ? year - 1 : year;
  const start = new Date(prevYear, prevMonth, 1);
  const end = new Date(year, month, 1); // exclusive upper bound = 1st of current month
  return { start, end, bulan: prevMonth, tahun: prevYear };
}

/**
 * Returns the CURRENT (in-progress) calendar month relative to `now` (local
 * time) as a half-open range [start, end). Used as the upper bound for report
 * pickers so a report can be exported before month-end without waiting.
 * Example: now = 2026-06-23 → Juni 2026 → start=2026-06-01, end=2026-07-01.
 */
export function currentMonth(now: Date): MonthRange {
  return monthRange(now.getMonth(), now.getFullYear());
}

/**
 * Builds a MonthRange for an arbitrary calendar month (local time).
 * `bulan` is 0-indexed; values outside 0–11 are rejected to avoid silent wrapping.
 * Example: monthRange(8, 2026) → Sep 2026 → start=2026-09-01, end=2026-10-01 (exclusive).
 */
export function monthRange(bulan: number, tahun: number): MonthRange {
  if (!Number.isInteger(bulan) || bulan < 0 || bulan > 11) {
      throw new RangeError(`bulan harus 0–11, dapat ${bulan}`);
  }
  if (!Number.isInteger(tahun)) {
      throw new RangeError(`tahun harus integer, dapat ${tahun}`);
  }
  const start = new Date(tahun, bulan, 1);
  const end = new Date(tahun, bulan + 1, 1); // JS auto-wraps month 11+1 → Jan next year
  return { start, end, bulan, tahun };
}

/**
 * Returns the month BEFORE the given MonthRange (local time).
 * Example: May 2026 → April 2026.
 */
export function priorMonth(range: MonthRange): MonthRange {
  const { bulan, tahun } = range;
  const prevMonth = bulan === 0 ? 11 : bulan - 1;
  const prevYear = bulan === 0 ? tahun - 1 : tahun;
  const start = new Date(prevYear, prevMonth, 1);
  const end = new Date(tahun, bulan, 1); // exclusive upper bound = start of `range`
  return { start, end, bulan: prevMonth, tahun: prevYear };
}

export type MonthBucket = { year: number; month: number; bln: string; key: string };

export function monthKey(year: number, month: number): string {
  return `${year}-${month}`;
}

// The `count` calendar months ending with `now`'s month (oldest first), plus the
// start-of-month Date `count - 1` buckets back — used as the `gte` bound for queries.
export function lastNMonths(
  now: Date,
  count: number,
): { months: MonthBucket[]; since: Date } {
  const months: MonthBucket[] = [];
  for (let i = count - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      bln: BULAN_ID[d.getMonth()],
      key: monthKey(d.getFullYear(), d.getMonth()),
    });
  }
  const since = new Date(now.getFullYear(), now.getMonth() - (count - 1), 1);
  return { months, since };
}

// Backward-compatible alias for the six-month window.
export function last6Months(now: Date): { months: MonthBucket[]; since: Date } {
  return lastNMonths(now, 6);
}

// Count dates into year-month buckets.
export function countByMonth(dates: Date[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const d of dates) {
    const k = monthKey(d.getFullYear(), d.getMonth());
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

// Average duration in days, rounded to 1 decimal. Returns 0 for an empty set.
export function avgDays(totalMs: number, count: number): number {
  if (count <= 0) return 0;
  return Math.round((totalMs / count / MS_PER_DAY) * 10) / 10;
}

export function avgDaysFromSpans(spans: { start: Date; end: Date }[]): number {
  let totalMs = 0;
  for (const s of spans) totalMs += s.end.getTime() - s.start.getTime();
  return avgDays(totalMs, spans.length);
}
