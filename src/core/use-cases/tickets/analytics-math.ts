// Pure date/aggregation helpers for service analytics. Extracted from the
// Prisma repository so this regression-prone arithmetic is unit-testable without
// a database. No framework or Prisma coupling.

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const BULAN_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

export type MonthBucket = { year: number; month: number; bln: string; key: string };

export function monthKey(year: number, month: number): string {
  return `${year}-${month}`;
}

// The six calendar months ending with `now`'s month (oldest first), plus the
// start-of-month Date six buckets back — used as the `gte` bound for queries.
export function last6Months(now: Date): { months: MonthBucket[]; since: Date } {
  const months: MonthBucket[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({
      year: d.getFullYear(),
      month: d.getMonth(),
      bln: BULAN_ID[d.getMonth()],
      key: monthKey(d.getFullYear(), d.getMonth()),
    });
  }
  const since = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  return { months, since };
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
