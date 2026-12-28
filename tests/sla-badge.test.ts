import { describe, expect, it } from "bun:test";

import { labelSelisih, slaLabel } from "@/presentation/components/sla-badge";

const T0 = new Date("2026-12-01T00:00:00.000Z");
const jam = (n: number) => new Date(T0.getTime() + n * 60 * 60 * 1000);
const sla = { mulaiAt: T0, tenggatAt: jam(10), tertundaSejak: null, diselesaikanAt: null };

describe("labelSelisih", () => {
  it("menit, jam, lalu hari, dibulatkan ke bawah", () => {
    expect(labelSelisih(30 * 1000)).toBe("1 menit");
    expect(labelSelisih(59 * 60 * 1000)).toBe("59 menit");
    expect(labelSelisih(-(6 * 60 + 5) * 60 * 1000)).toBe("6 jam");
    expect(labelSelisih(47.9 * 60 * 60 * 1000)).toBe("47 jam");
    expect(labelSelisih(73 * 60 * 60 * 1000)).toBe("3 hari");
  });
});

describe("slaLabel", () => {
  it("menyusun teks lencana untuk tiap status SLA", () => {
    expect(slaLabel("DIPROSES", sla, jam(2))).toEqual({ status: "AMAN", label: "Sisa 8 jam" });
    expect(slaLabel("BARU", sla, jam(9))).toEqual({ status: "MENDEKATI", label: "Sisa 1 jam" });
    expect(slaLabel("BARU", sla, jam(13))).toEqual({ status: "TERLAMPAUI", label: "Lewat 3 jam" });
    expect(slaLabel("TERTUNDA", { ...sla, tertundaSejak: jam(4) }, jam(40))).toEqual({
      status: "DIJEDA",
      label: "Dijeda · sisa 6 jam",
    });
    expect(slaLabel("SELESAI", { ...sla, diselesaikanAt: jam(5) }, jam(40))).toEqual({
      status: "TERPENUHI",
      label: "Tepat waktu",
    });
    expect(slaLabel("DITUTUP", { ...sla, diselesaikanAt: jam(12) }, jam(40))).toEqual({
      status: "TERLAMBAT",
      label: "Melewati tenggat",
    });
  });
});
