import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import { NotFoundError, ValidationError } from "@/core/errors";
import { err, ok } from "@/shared-kernel/result";

const mocks = {
  auth: mock(),
  daftar: mock(),
  hapus: mock(),
  ambil: mock(),
  ubah: mock(),
  konfirmasi: mock(),
  kirim: mock(),
  konfigurasi: mock(),
};

mock.module("@/infrastructure/auth/auth", () => ({ auth: mocks.auth }));
mock.module("@/application/composition/notifikasi", () => ({
  resolveDaftarkanPerangkatPush: () => ({ execute: mocks.daftar }),
  resolveHapusPerangkatPush: () => ({ execute: mocks.hapus }),
  resolveAmbilPreferensiNotifikasi: () => ({ execute: mocks.ambil }),
  resolveUbahPreferensiNotifikasi: () => ({ execute: mocks.ubah }),
  resolveProsesKonfirmasiTiket: () => ({ execute: mocks.konfirmasi }),
  resolveKirimKirimanTertunda: () => ({ execute: mocks.kirim }),
  konfigurasiPushKlien: mocks.konfigurasi,
}));

const perangkat = await import("@/app/api/v1/perangkat-push/route");
const konfigurasi = await import("@/app/api/v1/perangkat-push/konfigurasi/route");
const preferensi = await import("@/app/api/v1/users/me/notifikasi/route");
const cron = await import("@/app/api/v1/cron/notifikasi/route");

const session = {
  user: { id: "u-1", role: "PEGAWAI", bidangId: null, bidangSlug: null, inisial: "P", name: "Pegawai" },
};
const BASE = "http://localhost:3003/api/v1";
const originalSecret = process.env.CRON_SECRET;

function jsonReq(url: string, method: string, body: unknown, headers: Record<string, string> = {}) {
  return new NextRequest(url, {
    method,
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  for (const m of Object.values(mocks)) m.mockReset();
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("/api/v1/perangkat-push", () => {
  it("menolak 401 tanpa sesi", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await perangkat.POST(jsonReq(`${BASE}/perangkat-push`, "POST", { fid: "abcdefghijkl" }))).status).toBe(401);
    expect(mocks.daftar).not.toHaveBeenCalled();
  });

  it("mendaftarkan perangkat milik pengguna yang masuk, beserta user-agent", async () => {
    mocks.auth.mockResolvedValue(session);
    mocks.daftar.mockResolvedValue(ok({ fid: "abcdefghijkl" }));
    const res = await perangkat.POST(
      jsonReq(`${BASE}/perangkat-push`, "POST", { fid: "abcdefghijkl" }, { "user-agent": "Ponsel/1.0" }),
    );
    expect(res.status).toBe(200);
    expect(mocks.daftar).toHaveBeenCalledWith("u-1", { fid: "abcdefghijkl", platform: "WEB", userAgent: "Ponsel/1.0" });
  });

  it("menolak 400 untuk fid kosong atau platform asing", async () => {
    mocks.auth.mockResolvedValue(session);
    expect((await perangkat.POST(jsonReq(`${BASE}/perangkat-push`, "POST", { fid: "x" }))).status).toBe(400);
    expect(
      (await perangkat.POST(jsonReq(`${BASE}/perangkat-push`, "POST", { fid: "abcdefghijkl", platform: "TV" }))).status,
    ).toBe(400);
    expect(mocks.daftar).not.toHaveBeenCalled();
  });

  it("meneruskan galat validasi use case sebagai 400", async () => {
    mocks.auth.mockResolvedValue(session);
    mocks.daftar.mockResolvedValue(err(new ValidationError("ID perangkat tidak valid.")));
    expect((await perangkat.POST(jsonReq(`${BASE}/perangkat-push`, "POST", { fid: "abcdefghijk!" }))).status).toBe(400);
  });

  it("menghapus perangkat lewat query fid; perangkat orang lain → 404", async () => {
    mocks.auth.mockResolvedValue(session);
    mocks.hapus.mockResolvedValueOnce(ok({ fid: "abcdefghijkl" }));
    const res = await perangkat.DELETE(new NextRequest(`${BASE}/perangkat-push?fid=abcdefghijkl`, { method: "DELETE" }));
    expect(res.status).toBe(204);
    expect(mocks.hapus).toHaveBeenCalledWith("u-1", "abcdefghijkl");

    mocks.hapus.mockResolvedValueOnce(err(new NotFoundError("Perangkat tidak ditemukan.")));
    expect(
      (await perangkat.DELETE(new NextRequest(`${BASE}/perangkat-push?fid=milik-orang-lain`, { method: "DELETE" }))).status,
    ).toBe(404);
  });

  it("konfigurasi push hanya untuk pengguna yang masuk", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await konfigurasi.GET()).status).toBe(401);
    mocks.auth.mockResolvedValue(session);
    mocks.konfigurasi.mockReturnValue(null);
    const res = await konfigurasi.GET();
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({ firebase: null });
  });
});

describe("/api/v1/users/me/notifikasi", () => {
  it("membaca dan mengubah pilihan WA milik sendiri", async () => {
    mocks.auth.mockResolvedValue(session);
    mocks.ambil.mockResolvedValue(ok({ waDimatikan: false }));
    expect((await (await preferensi.GET()).json()).data).toEqual({ waDimatikan: false });
    expect(mocks.ambil).toHaveBeenCalledWith("u-1");

    mocks.ubah.mockResolvedValue(ok({ waDimatikan: true }));
    const res = await preferensi.PATCH(jsonReq(`${BASE}/users/me/notifikasi`, "PATCH", { waDimatikan: true }));
    expect(res.status).toBe(200);
    expect(mocks.ubah).toHaveBeenCalledWith("u-1", { waDimatikan: true });
  });

  it("menolak 400 untuk isian yang bukan boolean dan 401 tanpa sesi", async () => {
    mocks.auth.mockResolvedValue(session);
    expect((await preferensi.PATCH(jsonReq(`${BASE}/users/me/notifikasi`, "PATCH", { waDimatikan: "ya" }))).status).toBe(400);
    mocks.auth.mockResolvedValue(null);
    expect((await preferensi.GET()).status).toBe(401);
  });
});

describe("POST /api/v1/cron/notifikasi", () => {
  const cronReq = (secret?: string) =>
    new NextRequest(`${BASE}/cron/notifikasi`, {
      method: "POST",
      headers: secret === undefined ? {} : { "x-cron-secret": secret },
    });

  it("menolak 401 tanpa CRON_SECRET atau dengan secret salah", async () => {
    delete process.env.CRON_SECRET;
    expect((await cron.POST(cronReq("apa-saja"))).status).toBe(401);
    process.env.CRON_SECRET = "benar";
    expect((await cron.POST(cronReq())).status).toBe(401);
    expect((await cron.POST(cronReq("salah"))).status).toBe(401);
    expect(mocks.kirim).not.toHaveBeenCalled();
  });

  it("memproses konfirmasi lalu mengirim outbox dan mengembalikan ringkasan", async () => {
    process.env.CRON_SECRET = "benar";
    mocks.konfirmasi.mockResolvedValue(ok({ diperiksa: 1, diingatkan: 1, ditutup: 0 }));
    mocks.kirim.mockResolvedValue(ok({ diproses: 2, terkirim: 2, gagal: 0, dilewati: 0, dijadwalUlang: 0 }));
    const res = await cron.POST(cronReq("benar"));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual({
      konfirmasi: { diperiksa: 1, diingatkan: 1, ditutup: 0 },
      kirim: { diproses: 2, terkirim: 2, gagal: 0, dilewati: 0, dijadwalUlang: 0 },
    });
  });
});
