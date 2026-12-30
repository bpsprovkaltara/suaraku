/** Batas HTTP masuk SSO Accounts (#52): proxy dan Auth.js asli, DB uji nyata, server OIDC tiruan. */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, mock, setSystemTime } from "bun:test";
import { generateKeyPair } from "jose";
import { NextRequest } from "next/server";
import { renderToStaticMarkup } from "react-dom/server";
import { TEST_PASSWORD } from "../../prisma/test-accounts";
import { stubEnv, unstubAllEnvs } from "../helpers/bun-compat";
import { CLIENT_ID, CLIENT_SECRET, startFakeAccounts } from "../helpers/fake-accounts";
import { testDatabaseUrl } from "../helpers/integration-db";
import { ORIGIN, Peramban, tujuan, type Aplikasi } from "../helpers/peramban";
import type { prisma as PrismaKlien } from "@/infrastructure/database/prisma/client";

const accounts = await startFakeAccounts();
Object.assign(process.env, {
  DATABASE_URL: testDatabaseUrl(),
  AUTH_SECRET: "rahasia-uji-".padEnd(44, "x"),
  NEXTAUTH_URL: ORIGIN,
  ACCOUNTS_SSO_ENABLED: "true",
  ACCOUNTS_URL: accounts.origin,
  ACCOUNTS_CLIENT_ID: CLIENT_ID,
  ACCOUNTS_CLIENT_SECRET: CLIENT_SECRET,
});

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));
const navigasi = await import("next/navigation");
mock.module("next/navigation", () => ({ ...navigasi, useSearchParams: () => new URLSearchParams() }));

const JAM = 60 * 60 * 1000;
const PESAN_TIDAK_LAYAK = "Data pegawai Anda belum terdaftar atau sedang tidak aktif di aplikasi ini.";
const KLAIM = { sub: "sub-1", email: "satu@example.com", name: "Nama Google", menara_id: "menara-1" };

let prisma: typeof PrismaKlien;
let app: Aplikasi;
let peramban: Peramban;
let jumlahPengguna: number;

async function mulaiSso(p: Peramban): Promise<URL> {
  return new URL((await p.kirim("/api/auth/signin/accounts", { callbackUrl: "/beranda" })).headers.get("location")!);
}
async function masukSso(p: Peramban, klaim: Record<string, unknown> = KLAIM): Promise<Response> {
  return (await p.minta(accounts.approve(await mulaiSso(p), klaim).href))!;
}
async function masukSandi(p: Peramban, username = "andi"): Promise<Response> {
  return p.kirim("/api/auth/callback/credentials", { username, password: TEST_PASSWORD, callbackUrl: "/beranda" });
}

const nonaktifkan = () => prisma.user.update({ where: { username: "andi" }, data: { aktif: false } });
const hapusAndi = () => prisma.user.deleteMany({ where: { username: "andi" } });
const majukan = (ms: number) => setSystemTime(new Date(Date.now() + ms));

/** Buka halaman seperti peramban: ikuti pengalihan proxy dan server component sampai ada isi. */
async function buka(p: Peramban, path: string): Promise<{ path: string; html: string }> {
  const { requireUser } = await import("@/application/auth/session");
  const { default: LoginPage } = await import("@/app/login/page");
  for (let lompatan = 0; lompatan < 6; lompatan++) {
    const res = await p.minta(path);
    if (res) {
      path = tujuan(res);
      continue;
    }
    const url = new URL(path, ORIGIN);
    try {
      if (url.pathname !== "/login") {
        await requireUser();
        return { path, html: "" };
      }
      const searchParams = Promise.resolve(Object.fromEntries(url.searchParams));
      return { path, html: renderToStaticMarkup(await LoginPage({ searchParams })) };
    } catch (galat) {
      const digest = (galat as { digest?: string }).digest;
      if (!digest?.startsWith("NEXT_REDIRECT")) throw galat;
      path = digest.split(";")[2];
    }
  }
  throw new Error(`loop pengalihan, terakhir di ${path}`);
}

beforeAll(async () => {
  ({ prisma } = await import("@/infrastructure/database/prisma/client"));
  const { handlers } = await import("@/infrastructure/auth/auth");
  const { default: proxy } = await import("@/proxy");
  app = { proxy: proxy as unknown as Aplikasi["proxy"], GET: handlers.GET, POST: handlers.POST };
});

beforeEach(async () => {
  const { BcryptPasswordHasher } = await import("@/infrastructure/auth/BcryptPasswordHasher");
  await hapusAndi();
  await prisma.user.create({
    data: {
      nama: "Andi",
      username: "andi",
      email: "andi@example.com",
      passwordHash: await new BcryptPasswordHasher().hash(TEST_PASSWORD),
      roles: ["SUPERADMIN", "PEGAWAI"],
      menaraPegawaiId: "menara-1",
      mustChangePassword: true,
    },
  });
  jumlahPengguna = await prisma.user.count();
  peramban = new Peramban(app);
});

afterEach(() => {
  setSystemTime();
  unstubAllEnvs();
});

afterAll(async () => {
  await hapusAndi();
  await accounts.stop();
  await prisma.$disconnect();
});

describe("masuk lewat Accounts", () => {
  it("meminta authorization code dengan PKCE S256, state, dan nonce", async () => {
    const url = await mulaiSso(peramban);

    expect(url.origin).toBe(accounts.origin);
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      response_type: "code",
      client_id: CLIENT_ID,
      redirect_uri: `${ORIGIN}/api/auth/callback/accounts`,
      scope: "openid profile email",
      code_challenge_method: "S256",
      code_challenge: expect.any(String),
      state: expect.any(String),
      nonce: expect.any(String),
    });
  });

  it("menemukan akun dari menara_id walaupun sub dan email berubah", async () => {
    const andi = await prisma.user.findUniqueOrThrow({ where: { username: "andi" } });

    for (const klaim of [KLAIM, { ...KLAIM, sub: "sub-2", email: "dua@example.com" }]) {
      const p = new Peramban(app);
      expect(tujuan(await masukSso(p, klaim))).toBe("/beranda");
      expect((await p.sesi()).user).toMatchObject({ id: andi.id, name: "Andi", role: "PEGAWAI" });
    }
  });
});

describe("masuk ditolak tanpa sesi dan tanpa baris pengguna baru", () => {
  async function expectDitolak(res: Response, lokasi?: string) {
    if (lokasi) expect(tujuan(res)).toBe(lokasi);
    expect(peramban.cookie()).not.toContain("session-token");
    expect(await peramban.sesi()).toBeNull();
    expect(await prisma.user.count()).toBe(jumlahPengguna);
  }

  it("menara_id tidak terdaftar, walaupun email dan sub milik akun yang ada", async () => {
    const andi = await prisma.user.findUniqueOrThrow({ where: { username: "andi" } });
    const klaim = { sub: andi.id, email: andi.email, name: andi.nama, menara_id: "menara-lain" };
    const res = await masukSso(peramban, klaim);

    await expectDitolak(res, "/login?sso_error=no_access");
    expect((await buka(peramban, tujuan(res))).html).toContain(PESAN_TIDAK_LAYAK);
  });

  it("pengguna nonaktif", async () => {
    await nonaktifkan();
    await expectDitolak(await masukSso(peramban), "/login?sso_error=no_access");
  });

  for (const [nama, menaraId] of [["tidak ada", undefined], ["kosong", ""], ["bukan string", 1]] as const) {
    it(`klaim menara_id ${nama}`, async () => {
      await expectDitolak(await masukSso(peramban, { ...KLAIM, menara_id: menaraId }), "/login?sso_error=no_access");
    });
  }

  it("state callback salah", async () => {
    const url = accounts.approve(await mulaiSso(peramban), KLAIM);
    url.searchParams.set("state", "salah");
    const terbit = accounts.idTokens.length;
    await expectDitolak((await peramban.minta(url.href))!);
    expect(accounts.idTokens).toHaveLength(terbit);
  });

  for (const [nama, klaim] of [
    ["nonce", { nonce: "salah" }],
    ["issuer", { iss: "https://penerbit-lain.example" }],
    ["audience", { aud: "aplikasi-lain" }],
    ["masa berlaku", { exp: 1 }],
  ] as const) {
    it(`${nama} ID token salah`, async () => {
      const terbit = accounts.idTokens.length;
      await expectDitolak(await masukSso(peramban, { ...KLAIM, ...klaim }));
      // Ditolak karena isi tokennya, bukan karena penukaran kode gagal.
      expect(accounts.idTokens).toHaveLength(terbit + 1);
    });
  }

  it("ID token ditandatangani kunci lain", async () => {
    const { privateKey } = await generateKeyPair("RS256");
    const url = accounts.approve(await mulaiSso(peramban), KLAIM, privateKey);
    const terbit = accounts.idTokens.length;
    await expectDitolak((await peramban.minta(url.href))!);
    expect(accounts.idTokens).toHaveLength(terbit + 1);
  });
});

describe("wajib ganti kata sandi lokal", () => {
  it("dilewati untuk sesi SSO di proxy, halaman, dan API", async () => {
    const { requireRole } = await import("@/application/auth/session");
    const { requireSession } = await import("@/interface-adapters/http/guard");
    await masukSso(peramban);

    expect(await peramban.minta("/tiket-saya")).toBeNull();
    expect((await requireRole("PEGAWAI")).name).toBe("Andi");
    expect((await requireSession()).mustChangePassword).toBe(false);
    // Tetap dilewati setelah klaim dibaca ulang dari database.
    majukan(61_000);
    expect(await peramban.minta("/tiket-saya")).toBeNull();
    expect((await requireSession()).mustChangePassword).toBe(false);
  });

  it("tetap menahan sesi kata sandi ke halaman akun", async () => {
    await masukSandi(peramban);

    expect(tujuan(await peramban.minta("/tiket-saya"))).toBe("/akun");
    expect((await peramban.minta("/api/v1/tickets"))!.status).toBe(403);
    expect((await buka(peramban, "/login")).path).toBe("/akun");
  });
});

describe("umur dan isi sesi SSO", () => {
  /** Baca sesi langsung dari handler Auth.js, tanpa proxy membersihkan cookie lebih dulu. */
  async function sesiTanpaProxy() {
    const req = new NextRequest(new URL("/api/auth/session", ORIGIN), { headers: { cookie: peramban.cookie() } });
    return (await app.GET(req)).json();
  }

  it("berakhir 12 jam setelah masuk walaupun terus dipakai", async () => {
    setSystemTime(new Date());
    await masukSso(peramban);

    for (let jam = 1; jam < 12; jam++) {
      majukan(JAM);
      expect(await peramban.minta("/tiket-saya")).toBeNull();
      // Klien mencoba memperpanjang sendiri.
      expect((await peramban.perbaruiSesi({ ssoExpiresAt: Date.now() + 99 * JAM })).user.name).toBe("Andi");
    }
    majukan(JAM - 1000);
    expect(await peramban.minta("/tiket-saya")).toBeNull();

    majukan(1000);
    expect(await sesiTanpaProxy()).toBeNull();
    expect(tujuan(await peramban.minta("/tiket-saya"))).toBe("/login?next=%2Ftiket-saya");
    expect(await peramban.sesi()).toBeNull();
  });

  it("tidak membatasi sesi kata sandi", async () => {
    await masukSandi(peramban);
    majukan(13 * JAM);
    expect((await peramban.sesi()).user.name).toBe("Andi");
  });

  it("bisa berpindah ke peran yang dimiliki saja", async () => {
    await masukSso(peramban);
    expect((await peramban.perbaruiSesi({ role: "PIMPINAN" })).user.role).toBe("PEGAWAI");
    expect((await peramban.perbaruiSesi({ role: "SUPERADMIN" })).user.role).toBe("SUPERADMIN");
    expect((await peramban.sesi()).user.role).toBe("SUPERADMIN");
  });

  it("menyimpan ID token hanya di cookie terenkripsi", async () => {
    const { decode } = await import("next-auth/jwt");
    const { auth } = await import("@/infrastructure/auth/auth");
    await masukSso(peramban);
    const idToken = accounts.idTokens.at(-1)!;

    const nama = "authjs.session-token";
    // Auth.js memecah cookie besar menjadi `<nama>.0`, `<nama>.1`, dan seterusnya.
    const nilai = [...peramban.cookie().matchAll(/authjs\.session-token(?:\.\d+)?=([^;]*)/g)].map((m) => m[1]).join("");
    const token = await decode({ token: nilai, secret: process.env.AUTH_SECRET!, salt: nama });
    expect(token).toMatchObject({ authMethod: "sso", idToken });

    expect(peramban.cookie()).not.toContain(idToken);
    expect(JSON.stringify(await peramban.sesi())).not.toContain(idToken);
    expect(JSON.stringify(await auth())).not.toContain(idToken);
  });
});

describe("pengguna dinonaktifkan saat sesinya terbuka", () => {
  for (const [nama, masuk] of [["SSO", masukSso], ["kata sandi", masukSandi]] as const) {
    it(`sesi ${nama} gugur dalam 60 detik dan berhenti di halaman masuk dengan pesan`, async () => {
      const { requireSession } = await import("@/interface-adapters/http/guard");
      setSystemTime(new Date());
      await masuk(peramban);
      await nonaktifkan();
      majukan(60_000);

      // JWT di cookie masih terbaca proxy: semua pintu harus berhenti di /login.
      for (const path of ["/tiket-saya", "/", "/login"]) {
        const halaman = await buka(peramban, path);
        expect(halaman.path).toStartWith("/login");
        expect(halaman.html).toContain(PESAN_TIDAK_LAYAK);
      }
      await expect(requireSession()).rejects.toThrow("Tidak terautentikasi.");
      expect((await peramban.sesi()).user).toBeUndefined();
      // Sesudah klien menulis ulang cookie, pesannya tetap ada.
      expect((await buka(peramban, "/tiket-saya")).html).toContain(PESAN_TIDAK_LAYAK);
    });
  }

  it("sesi yang sudah gugur tidak hidup lagi saat akunnya diaktifkan kembali", async () => {
    await masukSso(peramban);
    await nonaktifkan();
    majukan(60_000);
    expect((await peramban.sesi()).user).toBeUndefined();

    await prisma.user.update({ where: { username: "andi" }, data: { aktif: true } });
    majukan(60_000);
    expect((await peramban.sesi()).user).toBeUndefined();
    expect((await peramban.perbaruiSesi({ role: "PEGAWAI" })).user).toBeUndefined();

    await masukSso(peramban);
    expect((await peramban.sesi()).user.name).toBe("Andi");
  });

  it("/login memeriksa database walaupun klaim JWT belum waktunya dibaca ulang", async () => {
    await masukSso(peramban);
    await nonaktifkan();
    const halaman = await buka(peramban, "/login");
    expect(halaman.path).toBe("/login");
    expect(halaman.html).toContain(PESAN_TIDAK_LAYAK);
  });

  it("/login tetap mengalihkan pengguna aktif ke beranda perannya dan tampil bersih bagi tamu", async () => {
    const tamu = await buka(peramban, "/login");
    expect(tamu.html).toContain("Masuk ke Suaraku");
    expect(tamu.html).not.toContain(PESAN_TIDAK_LAYAK);

    await masukSso(peramban);
    expect((await buka(peramban, "/login")).path).toBe("/tiket-saya");
  });
});

describe("saklar SSO mati", () => {
  it("hanya menyediakan masuk kata sandi", async () => {
    stubEnv("ACCOUNTS_SSO_ENABLED", "false");
    const { handlers }: typeof import("@/infrastructure/auth/auth") = await import(
      `@/infrastructure/auth/auth?saklar=${"mati"}`
    );
    const p = new Peramban({ ...app, GET: handlers.GET, POST: handlers.POST });

    expect(Object.keys(await (await p.minta("/api/auth/providers"))!.json())).toEqual(["credentials"]);
    expect(tujuan(await p.kirim("/api/auth/signin/accounts", {}))).toStartWith("/api/auth/error");
    expect(tujuan(await masukSandi(p))).toBe("/beranda");
    expect((await p.sesi()).user).toMatchObject({ name: "Andi", role: "PEGAWAI", mustChangePassword: true });
    expect((await buka(peramban, "/login?sso_error=no_access")).html).not.toContain(PESAN_TIDAK_LAYAK);
  });
});
