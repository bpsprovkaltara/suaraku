import { describe, expect, it } from "bun:test";

import {
  aksiPengingat,
  hitungTenggat,
  labelDurasiJam,
  sisaMs,
  slaSaatStatusBerubah,
  statusSla,
  type TicketSla,
} from "@/core/services/tickets/sla-policy";

const T0 = new Date("2026-12-01T00:00:00.000Z");
const jam = (n: number) => new Date(T0.getTime() + n * 60 * 60 * 1000);

function sla(overrides: Partial<TicketSla> = {}): TicketSla {
  return { mulaiAt: T0, tenggatAt: jam(10), tertundaSejak: null, diselesaikanAt: null, ...overrides };
}

describe("hitungTenggat", () => {
  it("menambah slaJam jam ke waktu dibuat", () => {
    expect(hitungTenggat(T0, 24)?.toISOString()).toBe("2026-12-02T00:00:00.000Z");
  });

  it("null untuk kategori tanpa SLA atau nilai tidak sah", () => {
    expect(hitungTenggat(T0, null)).toBeNull();
    expect(hitungTenggat(T0, 0)).toBeNull();
    expect(hitungTenggat(T0, 1.5)).toBeNull();
  });
});

describe("statusSla", () => {
  it("AMAN, lalu MENDEKATI saat sisa ≤ 20% jendela, lalu TERLAMPAUI", () => {
    expect(statusSla("DIPROSES", sla(), jam(7))).toBe("AMAN");
    expect(statusSla("DIPROSES", sla(), jam(8))).toBe("MENDEKATI");
    expect(statusSla("BARU", sla(), jam(10))).toBe("MENDEKATI");
    expect(statusSla("BARU", sla(), jam(10.01))).toBe("TERLAMPAUI");
  });

  it("DIJEDA selama TERTUNDA, memakai sisa saat jeda dimulai", () => {
    const s = sla({ tertundaSejak: jam(5) });
    expect(statusSla("TERTUNDA", s, jam(30))).toBe("DIJEDA");
    expect(sisaMs("TERTUNDA", s, jam(30))).toBe(5 * 60 * 60 * 1000);
  });

  it("TERTUNDA yang sudah lewat tenggat sebelum dijeda tetap TERLAMPAUI", () => {
    expect(statusSla("TERTUNDA", sla({ tertundaSejak: jam(12) }), jam(13))).toBe("TERLAMPAUI");
  });

  it("tiket selesai dinilai dari waktu penyelesaian", () => {
    expect(statusSla("SELESAI", sla({ diselesaikanAt: jam(9) }), jam(50))).toBe("TERPENUHI");
    expect(statusSla("DITUTUP", sla({ diselesaikanAt: jam(11) }), jam(50))).toBe("TERLAMBAT");
  });
});

describe("slaSaatStatusBerubah", () => {
  const base = { status: "DIPROSES" as const, tenggatAt: jam(10), tertundaSejak: null, diselesaikanAt: null };

  it("masuk TERTUNDA mencatat awal jeda", () => {
    expect(slaSaatStatusBerubah(base, "TERTUNDA", jam(3))).toEqual({ tertundaSejak: jam(3) });
  });

  it("keluar TERTUNDA menggeser tenggat sepanjang jeda", () => {
    const patch = slaSaatStatusBerubah(
      { ...base, status: "TERTUNDA", tertundaSejak: jam(3) },
      "DIPROSES",
      jam(7),
    );
    expect(patch).toEqual({ tenggatAt: jam(14), tertundaSejak: null });
  });

  it("tiket tanpa SLA tidak mendapat tenggat saat keluar TERTUNDA", () => {
    const patch = slaSaatStatusBerubah(
      { ...base, status: "TERTUNDA", tenggatAt: null, tertundaSejak: jam(3) },
      "DIPROSES",
      jam(7),
    );
    expect(patch).toEqual({ tertundaSejak: null });
  });

  it("SELESAI pertama mencatat waktu penyelesaian, yang berikutnya tidak menimpa", () => {
    expect(slaSaatStatusBerubah(base, "SELESAI", jam(9))).toEqual({ diselesaikanAt: jam(9) });
    expect(slaSaatStatusBerubah({ ...base, diselesaikanAt: jam(2) }, "SELESAI", jam(9))).toEqual({});
  });
});

describe("aksiPengingat", () => {
  const open = {
    status: "DIPROSES" as const,
    mulaiAt: T0,
    tenggatAt: jam(10),
    slaMendekatiAt: null,
    slaTerlampauiAt: null,
    slaPengingatKe: 0,
    slaPengingatAt: null,
  };

  it("tidak ada aksi saat masih aman", () => {
    expect(aksiPengingat(open, jam(5))).toBeNull();
  });

  it("MENDEKATI sekali saat sisa ≤ 20%", () => {
    expect(aksiPengingat(open, jam(8.5))).toBe("MENDEKATI");
    expect(aksiPengingat({ ...open, slaMendekatiAt: jam(8.5) }, jam(9))).toBeNull();
  });

  it("TERLAMPAUI sekali, lalu PENGINGAT tiap 24 jam sampai 3 kali", () => {
    expect(aksiPengingat(open, jam(11))).toBe("TERLAMPAUI");
    const lewat = { ...open, slaTerlampauiAt: jam(11), slaPengingatAt: jam(11) };
    expect(aksiPengingat(lewat, jam(34))).toBeNull();
    expect(aksiPengingat(lewat, jam(35))).toBe("PENGINGAT");
    expect(aksiPengingat({ ...lewat, slaPengingatKe: 3, slaPengingatAt: jam(80) }, jam(200))).toBeNull();
  });

  it("tidak ada aksi untuk tiket tertunda atau selesai", () => {
    expect(aksiPengingat({ ...open, status: "TERTUNDA" }, jam(20))).toBeNull();
    expect(aksiPengingat({ ...open, status: "SELESAI" }, jam(20))).toBeNull();
  });
});

describe("labelDurasiJam", () => {
  it("menampilkan jam, hari, atau gabungan", () => {
    expect(labelDurasiJam(8)).toBe("8 jam");
    expect(labelDurasiJam(48)).toBe("2 hari");
    expect(labelDurasiJam(36)).toBe("1 hari 12 jam");
  });
});
