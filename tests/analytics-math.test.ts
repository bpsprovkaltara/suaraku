import { describe, it, expect } from "vitest";

import {
  avgDays,
  avgDaysFromSpans,
  countByMonth,
  last6Months,
  monthKey,
} from "@/core/use-cases/tickets/analytics-math";

describe("analytics-math", () => {
  describe("last6Months", () => {
    it("mengembalikan 6 bulan berurutan berakhir di bulan now", () => {
      const { months, since } = last6Months(new Date(2026, 5, 15)); // Jun 2026
      expect(months).toHaveLength(6);
      expect(months.map((m) => m.bln)).toEqual(["Jan", "Feb", "Mar", "Apr", "Mei", "Jun"]);
      // since = start of the oldest bucket month
      expect(since.getFullYear()).toBe(2026);
      expect(since.getMonth()).toBe(0);
      expect(since.getDate()).toBe(1);
    });

    it("melintasi batas tahun dengan benar", () => {
      const { months } = last6Months(new Date(2026, 1, 10)); // Feb 2026
      expect(months.map((m) => m.key)).toEqual([
        monthKey(2025, 8), // Sep 2025
        monthKey(2025, 9),
        monthKey(2025, 10),
        monthKey(2025, 11),
        monthKey(2026, 0),
        monthKey(2026, 1),
      ]);
    });
  });

  describe("countByMonth", () => {
    it("mengelompokkan tanggal per year-month", () => {
      const m = countByMonth([
        new Date(2026, 0, 3),
        new Date(2026, 0, 28),
        new Date(2026, 1, 1),
      ]);
      expect(m.get(monthKey(2026, 0))).toBe(2);
      expect(m.get(monthKey(2026, 1))).toBe(1);
      expect(m.get(monthKey(2026, 2))).toBeUndefined();
    });

    it("set kosong → map kosong", () => {
      expect(countByMonth([]).size).toBe(0);
    });
  });

  describe("avgDays", () => {
    it("rata-rata dibulatkan 1 desimal", () => {
      const oneDay = 1000 * 60 * 60 * 24;
      expect(avgDays(oneDay * 3, 2)).toBe(1.5);
    });

    it("count 0 → 0 (tanpa divide-by-zero)", () => {
      expect(avgDays(1000, 0)).toBe(0);
    });
  });

  describe("avgDaysFromSpans", () => {
    it("menghitung rata-rata durasi span dalam hari", () => {
      const start = new Date(2026, 0, 1);
      const end2 = new Date(2026, 0, 3); // 2 hari
      const end4 = new Date(2026, 0, 5); // 4 hari
      expect(avgDaysFromSpans([{ start, end: end2 }, { start, end: end4 }])).toBe(3);
    });

    it("tanpa span → 0", () => {
      expect(avgDaysFromSpans([])).toBe(0);
    });
  });
});
