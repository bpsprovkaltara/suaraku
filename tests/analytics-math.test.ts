import { describe, it, expect } from "bun:test";

import {
  avgDays,
  avgDaysFromSpans,
  countByMonth,
  last6Months,
  lastFullMonth,
  monthKey,
  monthRange,
  priorMonth,
} from "@/core/services/tickets/analytics-math";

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

  describe("monthRange", () => {
    it("membangun half-open range untuk bulan/tahun tertentu", () => {
      const r = monthRange(8, 2026); // Sep 2026
      expect(r.bulan).toBe(8);
      expect(r.tahun).toBe(2026);
      expect(r.start).toEqual(new Date(2026, 8, 1));
      expect(r.end).toEqual(new Date(2026, 9, 1)); // exclusive
    });

    it("melintasi batas tahun untuk bulan Desember", () => {
      const r = monthRange(11, 2026); // Des 2026
      expect(r.start).toEqual(new Date(2026, 11, 1));
      expect(r.end).toEqual(new Date(2027, 0, 1)); // exclusive = 1 Jan next year
    });

    it("setara dengan lastFullMonth untuk bulan yang sama", () => {
      const now = new Date(2026, 5, 23); // Jun 2026 → last full = Mei
      const lfm = lastFullMonth(now);
      const mr = monthRange(lfm.bulan, lfm.tahun);
      expect(mr.start).toEqual(lfm.start);
      expect(mr.end).toEqual(lfm.end);
    });

    it.each([-1, 12, 1.5])("menolak bulan di luar 0–11 (%#)", (bad) => {
      expect(() => monthRange(bad as number, 2026)).toThrow(RangeError);
    });

    it("menolak tahun non-integer", () => {
      expect(() => monthRange(5, 2026.5)).toThrow(RangeError);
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

  describe("lastFullMonth", () => {
    it("Jun 23 2026 → Mei 2026 (bulan=4, tahun=2026)", () => {
      const range = lastFullMonth(new Date(2026, 5, 23)); // 5 = June (0-indexed)
      // start = 2026-05-01 (local)
      expect(range.start.getFullYear()).toBe(2026);
      expect(range.start.getMonth()).toBe(4); // May
      expect(range.start.getDate()).toBe(1);
      // end = 2026-06-01 (exclusive)
      expect(range.end.getFullYear()).toBe(2026);
      expect(range.end.getMonth()).toBe(5); // June
      expect(range.end.getDate()).toBe(1);
      // bulan/tahun
      expect(range.bulan).toBe(4); // May (0-indexed)
      expect(range.tahun).toBe(2026);
    });

    it("Jan 2026 → Desember 2025 (year rollover)", () => {
      const range = lastFullMonth(new Date(2026, 0, 15)); // 0 = January
      expect(range.start.getFullYear()).toBe(2025);
      expect(range.start.getMonth()).toBe(11); // December
      expect(range.start.getDate()).toBe(1);
      expect(range.end.getFullYear()).toBe(2026);
      expect(range.end.getMonth()).toBe(0); // January
      expect(range.end.getDate()).toBe(1);
      expect(range.bulan).toBe(11); // December (0-indexed)
      expect(range.tahun).toBe(2025);
    });
  });

  describe("priorMonth", () => {
    it("Mei 2026 → April 2026", () => {
      const mei = lastFullMonth(new Date(2026, 5, 23)); // Mei 2026
      const apr = priorMonth(mei);
      expect(apr.start.getFullYear()).toBe(2026);
      expect(apr.start.getMonth()).toBe(3); // April
      expect(apr.start.getDate()).toBe(1);
      expect(apr.end.getFullYear()).toBe(2026);
      expect(apr.end.getMonth()).toBe(4); // May
      expect(apr.end.getDate()).toBe(1);
      expect(apr.bulan).toBe(3); // April (0-indexed)
      expect(apr.tahun).toBe(2026);
    });

    it("Januari 2026 → Desember 2025 (year rollover)", () => {
      const jan = lastFullMonth(new Date(2026, 1, 10)); // Januari 2026
      const des = priorMonth(jan);
      expect(des.start.getFullYear()).toBe(2025);
      expect(des.start.getMonth()).toBe(11); // December
      expect(des.tahun).toBe(2025);
      expect(des.bulan).toBe(11);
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
