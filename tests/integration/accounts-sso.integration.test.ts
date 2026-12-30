/** Batas HTTP masuk SSO Accounts (#52, #53): proxy dan Auth.js asli, DB uji nyata, server OIDC tiruan. */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, mock, setSystemTime, spyOn } from "bun:test";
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
  for (let lompatan = 0; lompatan < 8; lompatan++) {
    const res = await p.minta(path);
    if (res) {
      path = tujuan(res);
      const luar = new URL(path, ORIGIN);
      if (luar.origin !== ORIGIN) {
        if (luar.searchParams.get("prompt") !== "none") return { path, html: "" };
        path = tujuan(Response.redirect(accounts.jawabSenyap(luar)));
      }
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
  const { GET, POST } = await import("@/app/api/auth/[...nextauth]/route");
  const { default: proxy } = await import("@/proxy");
  const { GET: mulai } = await import("@/app/auth/sso/start/route");
  const { GET: keluar } = await import("@/app/auth/sso/logout/route");
  app = {
    proxy: proxy as unknown as Aplikasi["proxy"],
    GET,
    POST,
    rute: { "/auth/sso/start": mulai, "/auth/sso/logout": keluar },
  };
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
  Object.assign(accounts.keadaan, { sesi: null, macet: false, rusak: null });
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

describe("pemeriksaan senyap", () => {
  const TAUTAN = "/tiket/T-1?tab=riwayat&q=a%26b";
  const mulai = (next: string, mode = "silent") => `/auth/sso/start?mode=${mode}&next=${encodeURIComponent(next)}`;
  const keLogin = (next: string, galat?: string) =>
    `/login?${new URLSearchParams({ ...(galat && { sso_error: galat }), next })}`;
  /** Mulai masuk lalu kembalikan alamat authorize di Accounts. */
  const keAccounts = async (p: Peramban, next = TAUTAN, mode?: string) =>
    new URL(tujuan(await p.minta(mulai(next, mode))));

  it("memasukkan pengguna yang sudah masuk di Accounts ke halaman tujuan beserta query-nya", async () => {
    accounts.keadaan.sesi = KLAIM;
    expect((await buka(peramban, TAUTAN)).path).toBe(TAUTAN);
    expect((await peramban.sesi()).user.name).toBe("Andi");
    expect(peramban.cookie()).not.toMatch(/sso_(ctx|probe)/);
  });

  it("memasukkan pengguna dari halaman masuk ke beranda perannya", async () => {
    accounts.keadaan.sesi = KLAIM;
    expect(await buka(peramban, "/login")).toMatchObject({ path: "/beranda" });
    expect((await buka(peramban, keLogin(TAUTAN))).path).toBe(TAUTAN);
  });

  it("berhenti bersih di halaman masuk dan tidak mengulang selama 60 detik", async () => {
    setSystemTime(new Date());
    const halaman = await buka(peramban, TAUTAN);
    expect(halaman.path).toBe(keLogin(TAUTAN));
    expect(halaman.html).toContain("Masuk ke Suaraku");
    expect(halaman.html).not.toContain('role="alert"');

    majukan(59_000);
    expect(await peramban.minta("/login")).toBeNull();
    majukan(1_000);
    expect(tujuan(await peramban.minta("/login"))).toBe("/auth/sso/start?mode=silent");
  });

  it("hanya mode silent yang memakai prompt=none", async () => {
    expect((await keAccounts(peramban)).searchParams.get("prompt")).toBe("none");
    expect((await keAccounts(new Peramban(app), TAUTAN, "redirect")).searchParams.has("prompt")).toBe(false);
  });

  for (const error of ["interaction_required", "account_selection_required", "consent_required"]) {
    it(`${error} tampil tanpa pesan galat`, async () => {
      const url = accounts.tolak(await keAccounts(peramban), error);
      expect(tujuan(await peramban.minta(url.href))).toBe(keLogin(TAUTAN));
    });
  }

  it("access_denied menjelaskan kegagalan dan tetap membawa tujuan", async () => {
    const url = accounts.tolak(await keAccounts(peramban), "access_denied");
    const lokasi = tujuan(await peramban.minta(url.href));
    expect(lokasi).toBe(keLogin(TAUTAN, "sso_denied"));
    const halaman = await buka(peramban, lokasi);
    expect(halaman.path).toBe(lokasi);
    expect(halaman.html).toContain("Proses masuk melalui SSO dibatalkan atau kedaluwarsa.");
  });

  it("tidak berputar bila peramban menolak semua cookie", async () => {
    const url = accounts.tolak(await keAccounts(new Peramban(app)), "login_required");
    expect(tujuan(await peramban.minta(url.href))).toBe("/login?sso_error=sso_denied");
  });

  for (const query of ["logged_out=1", "local=1", "sso_error=no_access", "sso_error=toString", "error=Configuration"]) {
    it(`tidak berjalan di /login?${query}`, async () => {
      accounts.keadaan.sesi = KLAIM;
      expect((await buka(peramban, `/login?${query}`)).path).toBe(`/login?${query}`);
    });
  }

  it("tidak dipicu halaman depan, API, permintaan non-GET, atau prefetch", async () => {
    expect(await peramban.minta("/")).toBeNull();
    expect((await peramban.minta("/api/v1/tickets"))!.status).toBe(401);
    expect(await peramban.minta("/login", { method: "POST", body: "{}" })).toBeNull();
    const bukanNavigasi: Record<string, string>[] = [
      { "sec-fetch-dest": "empty" },
      { "sec-fetch-dest": "document", "sec-purpose": "prefetch" },
    ];
    for (const headers of bukanNavigasi) {
      expect((await peramban.minta(mulai("/"), { headers }))!.status).toBe(204);
    }
    expect(peramban.cookie()).not.toMatch(/sso_|authjs\.(state|pkce|nonce)/);
  });

  it("tidak menghapus pesan akun nonaktif", async () => {
    await masukSso(peramban);
    await nonaktifkan();
    majukan(60_000);
    await peramban.sesi();
    accounts.keadaan.sesi = KLAIM;
    const halaman = await buka(peramban, TAUTAN);
    expect(halaman.path).toBe(keLogin(TAUTAN));
    expect(halaman.html).toContain(PESAN_TIDAK_LAYAK);
  });

  for (const next of [
    "https://jahat.example/x",
    "//jahat.example",
    "/\\jahat.example",
    "/\t/jahat.example",
    "/.//jahat.example",
    "javascript:alert(1)",
    "/login?next=/login",
    "/x/../auth/sso/logout",
  ]) {
    it(`menolak tujuan ${JSON.stringify(next)}`, async () => {
      const url = accounts.approve(await keAccounts(peramban, next), KLAIM);
      expect(tujuan(await peramban.minta(url.href))).toBe("/beranda");
      // Pengguna yang sudah masuk juga tidak diteruskan ke sana.
      expect((await buka(peramban, keLogin(next))).path).toBe("/tiket-saya");
    });
  }

  it("mengembalikan pengguna dalam 5 detik bila Accounts tidak menjawab", async () => {
    accounts.keadaan.macet = true;
    const awal = performance.now();
    const lokasi = tujuan(await peramban.minta(mulai(TAUTAN)));
    expect(performance.now() - awal).toBeLessThan(5000);
    expect(lokasi).toBe(keLogin(TAUTAN, "sso_unavailable"));
    expect((await buka(peramban, lokasi)).html).toContain("Layanan SSO sedang tidak dapat dihubungi.");
    // Kata sandi lokal tetap berfungsi.
    expect(tujuan(await masukSandi(peramban))).toBe("/beranda");
  }, 10_000);

  it("mengembalikan pengguna dalam 5 detik bila Accounts berhenti menjawab saat callback", async () => {
    const url = accounts.approve(await keAccounts(peramban), KLAIM);
    accounts.keadaan.macet = true;
    const awal = performance.now();
    expect(tujuan(await peramban.minta(url.href))).toBe(keLogin(TAUTAN, "sso_unavailable"));
    expect(performance.now() - awal).toBeLessThan(5000);
  }, 10_000);

  it("menyebut gangguan layanan tanpa mengulang bila penukaran kode macet", async () => {
    const url = accounts.approve(await keAccounts(peramban), KLAIM);
    accounts.keadaan.macet = "/token";
    const awal = performance.now();
    expect(tujuan(await peramban.minta(url.href))).toBe(keLogin(TAUTAN, "sso_unavailable"));
    expect(performance.now() - awal).toBeLessThan(5000);
  }, 10_000);

  for (const alamat of ["/token", "/jwks"]) {
    it(`menyebut gangguan layanan tanpa mengulang bila ${alamat} rusak`, async () => {
      setSystemTime(new Date());
      majukan(11 * 60_000); // Simpanan kunci JWKS di aplikasi habis setelah 10 menit.
      const url = accounts.approve(await keAccounts(peramban), KLAIM);
      accounts.keadaan.rusak = alamat;
      expect(tujuan(await peramban.minta(url.href))).toBe(keLogin(TAUTAN, "sso_unavailable"));
    });
  }

  it("mencatat gangguan kunci pada setiap permintaan yang berjalan bersamaan", async () => {
    const sso = await import("@/infrastructure/auth/accounts-sso");
    await masukSso(peramban);
    setSystemTime(new Date());
    majukan(22 * 60_000);
    accounts.keadaan.rusak = "/jwks";
    const periksa = () =>
      sso.withAccountsDeadline(async () => {
        await sso.verifiedMenaraId(accounts.idTokens.at(-1)!).catch(() => null);
        return sso.isAccountsUnavailable();
      });
    expect(await Promise.all([periksa(), periksa()])).toEqual([true, true]);
  });

  it("tidak memeriksa ulang saat jawaban belum masuk baru tiba setelah penahan habis", async () => {
    setSystemTime(new Date());
    const url = accounts.tolak(await keAccounts(peramban), "login_required");
    majukan(61_000);
    const lokasi = tujuan(await peramban.minta(url.href));
    expect(lokasi).toBe(keLogin(TAUTAN));
    expect(await peramban.minta(lokasi)).toBeNull();
  });

  it("mengulang satu kali setelah cookie state dan PKCE kedaluwarsa", async () => {
    setSystemTime(new Date());
    const url = accounts.approve(await keAccounts(peramban, TAUTAN, "redirect"), KLAIM);
    majukan(29 * 60_000);
    const ulang = new URL(tujuan(await peramban.minta(url.href)));
    expect(ulang.origin).toBe(accounts.origin);
    expect(ulang.searchParams.has("prompt")).toBe(false);
    expect(tujuan(await peramban.minta(accounts.approve(ulang, KLAIM).href))).toBe(TAUTAN);
    expect((await peramban.sesi()).user.name).toBe("Andi");
  });

  it("berhenti di halaman masuk pada kegagalan kedua", async () => {
    const salah = async (url: URL) => {
      peramban.habiskanState();
      return tujuan(await peramban.minta(accounts.approve(url, KLAIM).href));
    };
    const ulang = new URL(await salah(await keAccounts(peramban)));
    expect(ulang.searchParams.get("prompt")).toBe("none");
    const lokasi = await salah(ulang);
    expect(lokasi).toBe(keLogin(TAUTAN, "sso_denied"));
    expect((await buka(peramban, lokasi)).path).toBe(lokasi);
  });

  it("dua tab yang masuk bersamaan sama-sama masuk", async () => {
    const pertama = accounts.approve(await keAccounts(peramban), KLAIM);
    const kedua = accounts.approve(await keAccounts(peramban), KLAIM);
    const ulang = accounts.approve(new URL(tujuan(await peramban.minta(pertama.href))), KLAIM);
    expect(tujuan(await peramban.minta(ulang.href))).toBe(TAUTAN);
    // State tab kedua sudah tertimpa, tetapi peramban sudah punya sesi.
    expect(tujuan(await peramban.minta(kedua.href))).toBe(TAUTAN);
  });
});

describe("keluar", () => {
  const SESUDAH = "/login?logged_out=1";

  it("peramban lama tanpa Sec-Fetch-Site hanya bisa keluar dari halaman Suaraku", async () => {
    await masukSandi(peramban);
    for (const referer of ["", "https://situs-lain.example/"]) {
      const res = await peramban.minta("/auth/sso/logout", { headers: { "sec-fetch-site": "", referer } });
      expect(tujuan(res)).toBe("/");
    }
    expect((await peramban.sesi()).user.name).toBe("Andi");

    const headers = { "sec-fetch-site": "", referer: `${ORIGIN}/beranda` };
    expect(tujuan(await peramban.minta("/auth/sso/logout", { headers }))).toBe(SESUDAH);
  });

  it("mengakhiri sesi Suaraku dan Accounts tanpa langsung masuk lagi", async () => {
    await masukSso(peramban);
    const res = await peramban.minta("/auth/sso/logout");
    const url = new URL(tujuan(res));
    expect(url.origin + url.pathname).toBe(`${accounts.origin}/api/auth/oauth2/end-session`);
    expect(Object.fromEntries(url.searchParams)).toEqual({
      id_token_hint: accounts.idTokens.at(-1)!,
      post_logout_redirect_uri: ORIGIN + SESUDAH,
    });
    expect(await peramban.sesi()).toBeNull();

    accounts.keadaan.sesi = KLAIM;
    expect((await buka(peramban, SESUDAH)).path).toBe(SESUDAH);
  });

  it("sesi kata sandi hanya mengakhiri sesi lokal, juga saat wajib ganti kata sandi", async () => {
    await masukSandi(peramban);
    expect(tujuan(await peramban.minta("/auth/sso/logout"))).toBe(SESUDAH);
    expect(await peramban.sesi()).toBeNull();
  });

  it("sesi SSO hanya mengakhiri sesi lokal bila saklarnya sudah mati atau ID token-nya habis", async () => {
    await masukSso(peramban);
    stubEnv("ACCOUNTS_SSO_ENABLED", "false");
    expect(tujuan(await peramban.minta("/auth/sso/logout"))).toBe(SESUDAH);
    unstubAllEnvs();

    setSystemTime(new Date());
    await masukSso(peramban);
    majukan(12 * JAM);
    expect(tujuan(await peramban.minta("/auth/sso/logout"))).toBe(SESUDAH);
  });

  it("tidak bisa dipicu situs lain atau prefetch", async () => {
    await masukSso(peramban);
    const situsLain = { "sec-fetch-dest": "document", "sec-fetch-site": "cross-site" };
    expect(tujuan(await peramban.minta("/auth/sso/logout", { headers: situsLain }))).toBe("/");
    const prefetch = await peramban.minta("/auth/sso/logout", { headers: { "sec-fetch-dest": "empty" } });
    expect(prefetch!.status).toBe(204);
    expect((await peramban.sesi()).user.name).toBe("Andi");
  });
});

describe("beberapa proses masuk sekaligus", () => {
  const mulai = (mode: string, next: string, rid = "") =>
    `/auth/sso/start?${new URLSearchParams({ mode, next, ...(rid && { rid }) })}`;
  const keAccounts = async (path: string) => new URL(tujuan(await peramban.minta(path)));
  const selesai = (hasil: Record<string, string>) => `/auth/sso/complete?${new URLSearchParams(hasil)}`;

  it("pemeriksaan senyap di tab lain tidak menggagalkan login yang sedang berjalan di tab baru", async () => {
    const tabBaru = await keAccounts(mulai("tab", "/tiket/T-1", "rid-tab-a"));
    const senyap = await keAccounts(mulai("silent", "/forum"));
    expect(tujuan(await peramban.minta(accounts.tolak(senyap, "login_required").href))).toBe("/login?next=%2Fforum");

    const ulang = new URL(tujuan(await peramban.minta(accounts.approve(tabBaru, KLAIM).href)));
    expect(ulang.origin).toBe(accounts.origin);
    expect(tujuan(await peramban.minta(accounts.approve(ulang, KLAIM).href))).toBe(
      selesai({ rid: "rid-tab-a", next: "/tiket/T-1" }),
    );
    expect(peramban.cookie()).not.toContain("sso_ctx");
  });

  it("login yang ditinggalkan tidak menumpuk cookie; yang terbaru tetap bisa diselesaikan", async () => {
    let terakhir!: URL;
    for (let i = 0; i < 8; i++) terakhir = await keAccounts(mulai("tab", `/tiket/T-${i}`, "rid-tab-a"));
    expect(peramban.cookie().match(/sso_ctx_/g)).toHaveLength(4);
    expect(tujuan(await peramban.minta(accounts.approve(terakhir, KLAIM).href))).toBe(
      selesai({ rid: "rid-tab-a", next: "/tiket/T-7" }),
    );
  });

  it("galat kembali ke tab yang memulainya dan tujuan tiap tab tidak tertukar", async () => {
    const a = await keAccounts(mulai("tab", "/tiket/T-1", "rid-tab-a"));
    const b = await keAccounts(mulai("tab", "/forum", "rid-tab-b"));
    expect(tujuan(await peramban.minta(accounts.tolak(a, "access_denied").href))).toBe(
      selesai({ rid: "rid-tab-a", next: "/tiket/T-1", error: "sso_denied" }),
    );
    expect(tujuan(await peramban.minta(accounts.approve(b, KLAIM).href))).toBe(
      selesai({ rid: "rid-tab-b", next: "/forum" }),
    );
  });
});

describe("mode tab baru (#54)", () => {
  const TAUTAN = "/tiket/T-54?tab=diskusi";
  const RID = "rid-tab-valid-001";
  const mulaiTab = (rid?: string, next?: string) => {
    const q = new URLSearchParams({ mode: "tab" });
    if (rid !== undefined) q.set("rid", rid);
    if (next !== undefined) q.set("next", next);
    return `/auth/sso/start?${q}`;
  };
  const keComplete = (rid: string, hasil: { next?: string; error?: string } = {}) =>
    `/auth/sso/complete?${new URLSearchParams({ rid, ...hasil })}`;

  it("berhasil masuk mengarahkan ke /auth/sso/complete dengan rid dan next tanpa prompt=none", async () => {
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN))));
    expect(authUrl.origin).toBe(accounts.origin);
    expect(authUrl.searchParams.has("prompt")).toBe(false);
    expect(peramban.cookie()).not.toContain("sso_probe=");

    const res = await peramban.minta(accounts.approve(authUrl, KLAIM).href);
    expect(tujuan(res)).toBe(keComplete(RID, { next: TAUTAN }));
    expect((await peramban.sesi()).user.name).toBe("Andi");
    expect(peramban.cookie()).not.toMatch(/sso_(ctx|probe)/);
  });

  it("bila next kosong di mode tab, complete menentukan sendiri tujuannya", async () => {
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID))));
    const res = await peramban.minta(accounts.approve(authUrl, KLAIM).href);
    expect(tujuan(res)).toBe(keComplete(RID));
  });

  for (const ridTidakSah of [undefined, "", "pendek", "buruk<script>", "abc&error=x"]) {
    it(`menolak rid tidak sah (${String(ridTidakSah)}) dan jatuh ke mode redirect`, async () => {
      const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(ridTidakSah, TAUTAN))));
      const res = await peramban.minta(accounts.approve(authUrl, KLAIM).href);
      expect(tujuan(res)).toBe(TAUTAN);
    });
  }

  it("kegagalan access_denied dan login_required di mode tab menuju /auth/sso/complete dengan error=sso_denied", async () => {
    for (const galat of ["access_denied", "login_required"]) {
      const p = new Peramban(app);
      const authUrl = new URL(tujuan(await p.minta(mulaiTab(RID, TAUTAN))));
      const res = await p.minta(accounts.tolak(authUrl, galat).href);
      expect(tujuan(res)).toBe(keComplete(RID, { next: TAUTAN, error: "sso_denied" }));
    }
  });

  it("no_access di mode tab menuju /auth/sso/complete tanpa membuat sesi", async () => {
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN))));
    const res = await peramban.minta(accounts.approve(authUrl, { ...KLAIM, menara_id: "tidak-ada" }).href);
    expect(tujuan(res)).toBe(keComplete(RID, { next: TAUTAN, error: "no_access" }));
    expect(await peramban.sesi()).toBeNull();
    expect(await prisma.user.count()).toBe(jumlahPengguna);
  });

  it("gangguan layanan saat startSso atau callback di mode tab menuju /auth/sso/complete dengan error=sso_unavailable", async () => {
    accounts.keadaan.rusak = "/.well-known/openid-configuration";
    expect(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN)))).toBe(keComplete(RID, { next: TAUTAN, error: "sso_unavailable" }));

    accounts.keadaan.rusak = null;
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN))));
    accounts.keadaan.rusak = "/token";
    expect(tujuan(await peramban.minta(accounts.approve(authUrl, KLAIM).href))).toBe(
      keComplete(RID, { next: TAUTAN, error: "sso_unavailable" }),
    );
  });

  it("mengulang satu kali dengan mode tab dan rid yang sama bila state kedaluwarsa, lalu sso_denied pada gagal kedua", async () => {
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN))));
    const gagal1 = accounts.approve(authUrl, KLAIM);
    peramban.habiskanState();

    const ulang = new URL(tujuan(await peramban.minta(gagal1.href)));
    expect(ulang.origin).toBe(accounts.origin);
    expect(ulang.searchParams.has("prompt")).toBe(false);

    const gagal2 = accounts.approve(ulang, KLAIM);
    peramban.habiskanState();
    expect(tujuan(await peramban.minta(gagal2.href))).toBe(keComplete(RID, { next: TAUTAN, error: "sso_denied" }));
  });

  it("cabang sudah punya sesi di mode tab tetap menuju /auth/sso/complete dengan rid dan next", async () => {
    const authUrl = new URL(tujuan(await peramban.minta(mulaiTab(RID, TAUTAN))));
    // Buat sesi valid di peramban yang sama sebelum callback tab ini kembali dengan state yang sudah habis.
    await masukSandi(peramban);
    const callback = accounts.approve(authUrl, KLAIM);
    peramban.habiskanState();

    expect(tujuan(await peramban.minta(callback.href))).toBe(keComplete(RID, { next: TAUTAN }));
  });

  it("/login menampilkan tombol SSO tanpa formulir sandi saat SSO aktif, dan /login?local=1 membuka formulir lokal", async () => {
    const ssoPage = await buka(peramban, "/login");
    expect(ssoPage.html).toContain("Masuk dengan SSO BPS Kaltara");
    expect(ssoPage.html).not.toContain('id="username"');
    expect(ssoPage.html).not.toContain('id="password"');

    const localPage = await buka(peramban, "/login?local=1");
    expect(localPage.html).toContain('id="username"');
    expect(localPage.html).toContain('id="password"');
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

    // Tanpa pemeriksaan senyap, juga bila titik mulai SSO dibuka langsung.
    const halaman = await buka(peramban, "/login");
    expect(halaman.path).toBe("/login");
    expect(halaman.html).toContain('id="username"');
    expect(halaman.html).not.toContain("Masuk dengan SSO BPS Kaltara");
    expect(tujuan(await peramban.minta("/auth/sso/start?mode=silent"))).toBe("/login?local=1");
  });
});

describe("kata sandi saat SSO aktif (#55)", () => {
  const ADMIN = "admin-darurat";
  let peringatan: ReturnType<typeof spyOn<Console, "warn">>;

  const audit = () =>
    peringatan.mock.calls.map(([baris]) => JSON.parse(String(baris))).filter((b) => b.msg === "emergency_local_login");
  const kirimSandi = (username: string, password = TEST_PASSWORD, p = new Peramban(app)) =>
    p.kirim("/api/auth/callback/credentials", { username, password, callbackUrl: "/beranda" }).then(async (res) => ({
      status: res.status,
      tujuan: tujuan(res),
      masuk: Boolean((await p.sesi())?.user),
    }));
  const bersihkan = async () => {
    await prisma.loginThrottle.deleteMany({ where: { username: { in: ["andi", ADMIN] } } });
    await prisma.user.deleteMany({ where: { username: ADMIN } });
  };

  beforeEach(async () => {
    await bersihkan();
    const { passwordHash } = await prisma.user.findUniqueOrThrow({ where: { username: "andi" } });
    await prisma.user.create({
      data: { nama: "Admin Darurat", username: ADMIN, email: "darurat@example.com", passwordHash, roles: ["SUPERADMIN"] },
    });
    peringatan = spyOn(console, "warn").mockImplementation(() => {});
  });
  afterEach(() => peringatan.mockRestore());
  afterAll(bersihkan);

  for (const nilai of [undefined, "", "true"]) {
    it(`kebijakan ${JSON.stringify(nilai)} menerima akun tertaut dan lokal, keduanya diaudit`, async () => {
      if (nilai !== undefined) stubEnv("ACCOUNTS_ALLOW_PASSWORD_LOGIN", nilai);
      for (const username of ["andi", ADMIN]) expect((await kirimSandi(username)).masuk).toBe(true);

      const ids = await prisma.user.findMany({ where: { username: { in: ["andi", ADMIN] } }, orderBy: { username: "desc" } });
      expect(audit().map((b) => b.userId)).toEqual(ids.map((u) => u.id));
      expect(JSON.stringify(peringatan.mock.calls)).not.toMatch(new RegExp(`${TEST_PASSWORD}|andi|darurat@|Darurat`, "i"));
    });
  }

  it("emergency_only menolak akun tertaut persis seperti kata sandi salah", async () => {
    const { BcryptPasswordHasher } = await import("@/infrastructure/auth/BcryptPasswordHasher");
    stubEnv("ACCOUNTS_ALLOW_PASSWORD_LOGIN", "emergency_only");
    const salah = await kirimSandi("andi", "kata-sandi-salah");
    await prisma.loginThrottle.deleteMany({ where: { username: "andi" } });
    const periksaHash = spyOn(BcryptPasswordHasher.prototype, "verify");

    expect(await kirimSandi("andi")).toEqual(salah);
    expect(salah.masuk).toBe(false);
    expect(periksaHash).toHaveBeenCalledTimes(1);
    periksaHash.mockRestore();
    // Dihitung pembatas percobaan sama seperti kata sandi salah.
    expect((await prisma.loginThrottle.findUniqueOrThrow({ where: { username: "andi" } })).failures).toBe(1);
    expect(audit()).toEqual([]);
  });

  it("akun yang tidak ada tetap diperiksa hash-nya, supaya waktu jawabnya sama", async () => {
    const { BcryptPasswordHasher } = await import("@/infrastructure/auth/BcryptPasswordHasher");
    const periksaHash = spyOn(BcryptPasswordHasher.prototype, "verify");
    expect((await kirimSandi("tidak-ada")).masuk).toBe(false);
    expect(periksaHash).toHaveBeenCalledTimes(1);
    periksaHash.mockRestore();
    await prisma.loginThrottle.deleteMany({ where: { username: "tidak-ada" } });
  });

  it("emergency_only tetap menerima admin lokal dan mengauditnya", async () => {
    stubEnv("ACCOUNTS_ALLOW_PASSWORD_LOGIN", "emergency_only");
    expect(await kirimSandi(ADMIN)).toMatchObject({ tujuan: "/beranda", masuk: true });
    expect(audit()).toHaveLength(1);
  });

  it("nilai kebijakan tak dikenal menolak semua masuk kata sandi", async () => {
    const galat = spyOn(console, "error").mockImplementation(() => {});
    stubEnv("ACCOUNTS_ALLOW_PASSWORD_LOGIN", "emergency-only");
    for (const username of ["andi", ADMIN]) expect((await kirimSandi(username)).masuk).toBe(false);
    expect(Bun.inspect(galat.mock.calls)).toContain("ACCOUNTS_ALLOW_PASSWORD_LOGIN");
    galat.mockRestore();
  });

  for (const nilai of ["emergency_only", "ngawur"]) {
    it(`SSO mati mengabaikan kebijakan "${nilai}" dan tidak mengaudit`, async () => {
      stubEnv("ACCOUNTS_SSO_ENABLED", "false");
      stubEnv("ACCOUNTS_ALLOW_PASSWORD_LOGIN", nilai);
      expect((await kirimSandi("andi")).masuk).toBe(true);
      expect(audit()).toEqual([]);
    });
  }

  it("masuk lewat SSO dan masuk yang gagal tidak diaudit", async () => {
    await masukSso(peramban);
    await kirimSandi(ADMIN, "kata-sandi-salah");
    await kirimSandi("tidak-ada");
    await prisma.loginThrottle.deleteMany({ where: { username: "tidak-ada" } });
    expect(audit()).toEqual([]);
  });

  it("kartu SSO menautkan akses admin darurat, yang membuka formulir lokal tanpa pemeriksaan senyap", async () => {
    expect((await buka(peramban, "/login?next=%2Ftiket-saya")).html).toContain(
      'href="/login?local=1&amp;next=%2Ftiket-saya"',
    );
    const tamu = new Peramban(app);
    expect((await buka(tamu, "/login")).html).toContain('href="/login?local=1"');
    accounts.keadaan.sesi = KLAIM;
    const lokal = await buka(new Peramban(app), "/login?local=1");
    expect(lokal.path).toBe("/login?local=1");
    expect(lokal.html).toContain('name="password"');
  });
});
