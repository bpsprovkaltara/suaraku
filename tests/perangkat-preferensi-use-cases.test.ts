import { describe, expect, it } from "bun:test";

import type { IPerangkatPushRepository, PlatformPerangkat } from "@/core/repositories/IPerangkatPushRepository";
import type { IPreferensiNotifikasiRepository } from "@/core/repositories/IPreferensiNotifikasiRepository";
import { DaftarkanPerangkatPush, HapusPerangkatPush } from "@/core/use-cases/notifications/PerangkatPush";
import {
  AmbilPreferensiNotifikasi,
  UbahPreferensiNotifikasi,
} from "@/core/use-cases/notifications/PreferensiNotifikasi";
import { assertErr, assertOk } from "./helpers/assert-result";

function perangkatRepo() {
  const disimpan: { userId: string; fid: string; platform: PlatformPerangkat; userAgent: string | null }[] = [];
  const repo: IPerangkatPushRepository = {
    simpan: async (d) => {
      disimpan.push(d);
    },
    hapusMilik: async (userId, fid) => userId === "u-1" && fid === "fid-milik-u1",
    hapus: async () => undefined,
    listByUser: async () => [],
  };
  return { repo, disimpan };
}

describe("DaftarkanPerangkatPush", () => {
  it("menyimpan fid yang dirapikan dan memotong user-agent panjang", async () => {
    const { repo, disimpan } = perangkatRepo();
    const res = await new DaftarkanPerangkatPush(repo).execute("u-1", {
      fid: "  cR_7xYz-ABCDEFGHIJ  ",
      platform: "WEB",
      userAgent: "x".repeat(500),
    });
    assertOk(res);
    expect(disimpan[0]).toMatchObject({ userId: "u-1", fid: "cR_7xYz-ABCDEFGHIJ", platform: "WEB" });
    expect(disimpan[0]!.userAgent).toHaveLength(300);
  });

  it("menolak fid berisi karakter asing", async () => {
    const { repo, disimpan } = perangkatRepo();
    assertErr(await new DaftarkanPerangkatPush(repo).execute("u-1", { fid: "<script>alert(1)", platform: "WEB", userAgent: null }));
    expect(disimpan).toHaveLength(0);
  });
});

describe("HapusPerangkatPush", () => {
  it("hanya menghapus perangkat milik sendiri", async () => {
    const { repo } = perangkatRepo();
    const milik = await new HapusPerangkatPush(repo).execute("u-1", "fid-milik-u1");
    assertOk(milik);
    expect(milik.value).toEqual({ fid: "fid-milik-u1" });
    const orangLain = await new HapusPerangkatPush(repo).execute("u-2", "fid-milik-u1");
    assertErr(orangLain);
    expect(orangLain.error.message).toBe("Perangkat tidak ditemukan.");
  });
});

describe("Preferensi notifikasi", () => {
  const data = new Map([["u-1", { waDimatikan: false }]]);
  const repo: IPreferensiNotifikasiRepository = {
    ambil: async (id) => data.get(id) ?? null,
    ubah: async (id, d) => {
      data.set(id, d);
      return d;
    },
  };

  it("membaca dan mengubah pilihan WA", async () => {
    const ambil = await new AmbilPreferensiNotifikasi(repo).execute("u-1");
    assertOk(ambil);
    expect(ambil.value).toEqual({ waDimatikan: false });
    const ubah = await new UbahPreferensiNotifikasi(repo).execute("u-1", { waDimatikan: true });
    assertOk(ubah);
    expect(data.get("u-1")).toEqual({ waDimatikan: true });
  });

  it("pengguna yang tidak ada → NotFound", async () => {
    const ambil = await new AmbilPreferensiNotifikasi(repo).execute("x");
    assertErr(ambil);
    expect(ambil.error.message).toBe("Pengguna tidak ditemukan.");
    const ubah = await new UbahPreferensiNotifikasi(repo).execute("x", { waDimatikan: true });
    assertErr(ubah);
    expect(data.has("x")).toBe(false);
  });
});
