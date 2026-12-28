import { describe, expect, it } from "bun:test";

import {
  FOTO_SISI_MAKS,
  namaFotoKamera,
  namaFotoKeluaran,
  tipeFotoKeluaran,
  ukuranFoto,
} from "@/presentation/lib/siapkan-foto";

describe("ukuranFoto", () => {
  it("membatasi sisi terpanjang foto lanskap", () => {
    expect(ukuranFoto(4000, 3000)).toEqual({ width: FOTO_SISI_MAKS, height: 1440 });
  });

  it("membatasi sisi terpanjang foto potret", () => {
    expect(ukuranFoto(3024, 4032)).toEqual({ width: 1440, height: FOTO_SISI_MAKS });
  });

  it("tidak memperbesar foto kecil", () => {
    expect(ukuranFoto(800, 600)).toEqual({ width: 800, height: 600 });
  });

  it("tidak pernah menghasilkan sisi nol", () => {
    expect(ukuranFoto(10000, 1)).toEqual({ width: FOTO_SISI_MAKS, height: 1 });
  });
});

describe("tipeFotoKeluaran", () => {
  it("menggambar ulang JPEG dan WebP sebagai JPEG", () => {
    expect(tipeFotoKeluaran("image/jpeg")).toBe("image/jpeg");
    expect(tipeFotoKeluaran("image/webp")).toBe("image/jpeg");
  });

  it("menggambar ulang PNG sebagai PNG", () => {
    expect(tipeFotoKeluaran("image/png")).toBe("image/png");
  });

  it("membiarkan GIF dan dokumen apa adanya", () => {
    expect(tipeFotoKeluaran("image/gif")).toBeNull();
    expect(tipeFotoKeluaran("application/pdf")).toBeNull();
  });
});

describe("nama berkas foto", () => {
  it("mengganti ekstensi sesuai tipe keluaran", () => {
    expect(namaFotoKeluaran("IMG_0001.webp", "image/jpeg")).toBe("IMG_0001.jpg");
    expect(namaFotoKeluaran("layar.png", "image/png")).toBe("layar.png");
    expect(namaFotoKeluaran(".jpeg", "image/jpeg")).toBe("foto.jpg");
  });

  it("memberi nama bertanggal untuk foto kamera", () => {
    expect(namaFotoKamera(new Date(2026, 11, 28, 9, 5, 7))).toBe("foto-20261228-090507.jpg");
  });
});
