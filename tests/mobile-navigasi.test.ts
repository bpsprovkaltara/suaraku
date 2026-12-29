import { describe, expect, it } from "bun:test";

import {
  isMobileTabActive,
  laporBelumLengkap,
  MOBILE_BASE_PATH,
  MOBILE_LAPOR_PATH,
  mobileNotificationHref,
  mobileTicketHref,
  pisahkanLampiran,
  tujuanSetelahKirim,
} from "@/presentation/lib/mobile";

describe("isMobileTabActive", () => {
  it("Beranda aktif di /m dan di detail tiket", () => {
    expect(isMobileTabActive("/m", MOBILE_BASE_PATH)).toBe(true);
    expect(isMobileTabActive("/m/tiket/TKT-2026-0001", MOBILE_BASE_PATH)).toBe(true);
    expect(isMobileTabActive("/m/lapor", MOBILE_BASE_PATH)).toBe(false);
  });

  it("Lapor aktif hanya di /m/lapor dan sub-path-nya", () => {
    expect(isMobileTabActive("/m/lapor", MOBILE_LAPOR_PATH)).toBe(true);
    expect(isMobileTabActive("/m/laporan", MOBILE_LAPOR_PATH)).toBe(false);
    expect(isMobileTabActive(null, MOBILE_LAPOR_PATH)).toBe(false);
  });
});

describe("tautan tiket ponsel", () => {
  it("meng-encode kode tiket", () => {
    expect(mobileTicketHref("TKT 1/2")).toBe("/m/tiket/TKT%201%2F2");
  });

  it("notifikasi tanpa tiket tidak berpindah halaman", () => {
    expect(mobileNotificationHref(null)).toBeNull();
    expect(mobileNotificationHref("TKT-2026-0001")).toBe("/m/tiket/TKT-2026-0001");
  });

  it("menandai laporan baru dan unggahan yang gagal", () => {
    expect(tujuanSetelahKirim("TKT-2026-0001", false)).toBe("/m/tiket/TKT-2026-0001?baru=1");
    expect(tujuanSetelahKirim("TKT-2026-0001", true)).toBe("/m/tiket/TKT-2026-0001?baru=1&unggahGagal=1");
  });
});

describe("laporBelumLengkap", () => {
  const lengkap = { kategoriSlug: "sarpras", judul: "AC bocor", deskripsi: "AC ruang rapat meneteskan air sejak pagi." };

  it("menerima laporan lengkap", () => {
    expect(laporBelumLengkap(lengkap)).toBeNull();
  });

  it("meminta kategori lebih dulu", () => {
    expect(laporBelumLengkap({ ...lengkap, kategoriSlug: "" })).toMatch(/kategori/i);
  });

  it("menolak judul dan deskripsi yang terlalu pendek setelah spasi dibuang", () => {
    expect(laporBelumLengkap({ ...lengkap, judul: "  AC  " })).toMatch(/Judul minimal 5/);
    expect(laporBelumLengkap({ ...lengkap, deskripsi: "bocor        " })).toMatch(/Deskripsi minimal 15/);
  });
});

describe("pisahkanLampiran", () => {
  it("memisahkan foto dari dokumen dan tidak menganggap SVG sebagai foto", () => {
    const { foto, berkas } = pisahkanLampiran([
      { id: "1", mime: "image/jpeg" },
      { id: "2", mime: "application/pdf" },
      { id: "3", mime: "image/svg+xml" },
      { id: "4", mime: "image/png" },
    ]);
    expect(foto.map((a) => a.id)).toEqual(["1", "4"]);
    expect(berkas.map((a) => a.id)).toEqual(["2", "3"]);
  });
});
