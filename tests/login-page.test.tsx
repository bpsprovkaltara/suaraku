import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, mock } from "bun:test";

import { stubEnv, unstubAllEnvs } from "./helpers/bun-compat";

mock.module("next/font/google", () => ({ Albert_Sans: () => ({ variable: "font-uji" }) }));
mock.module("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(), redirect: mock() }));
mock.module("@/application/auth/login-session", () => ({
  getLoginSession: async () => ({ user: null, inactive: false }),
}));
mock.module("@/app/login/actions", () => ({ loginAction: mock() }));

const { default: LoginPage } = await import("@/app/login/page");

async function renderPage(searchParams: Record<string, string> = {}) {
  return renderToStaticMarkup(await LoginPage({ searchParams: Promise.resolve(searchParams) }));
}

describe("halaman masuk", () => {
  afterEach(() => {
    unstubAllEnvs();
  });

  it("memakai gaya halaman depan dan logonya kembali ke sana", async () => {
    const html = await renderPage();
    expect(html).toContain('class="landing font-uji');
    expect(html).toMatch(/<a [^>]*href="\/"/);
    expect(html).toContain("Masuk ke Suaraku");
    expect(html).toContain("Suara kecil pun sampai.");
  });

  it("menyertakan gambar diam air untuk peramban tanpa WebGL", async () => {
    const html = await renderPage();
    const [, file] = html.match(/src="(\/landing\/[^"]+)"/) ?? [];
    expect(file).toBeDefined();
    expect(existsSync(`public${file}`)).toBe(true);
  });

  it("saat saklar SSO mati, menampilkan formulir kata sandi seperti semula tanpa tombol SSO", async () => {
    stubEnv("ACCOUNTS_SSO_ENABLED", "false");
    const html = await renderPage();
    expect(html).toContain('id="username"');
    expect(html).toContain('id="password"');
    expect(html).toContain("Daftar di sini");
    expect(html).not.toContain("Masuk dengan SSO BPS Kaltara");
  });

  it("saat SSO aktif, menampilkan tombol SSO sebagai aksi utama tanpa kolom username dan kata sandi", async () => {
    stubEnv("ACCOUNTS_SSO_ENABLED", "true");
    const html = await renderPage({ next: "/tiket/T-1" });
    expect(html).toContain('class="landing font-uji');
    expect(html).toContain("Masuk dengan SSO BPS Kaltara");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).not.toContain('id="username"');
    expect(html).not.toContain('id="password"');
  });

  it("saat SSO aktif dengan ?sso_error, menampilkan pesan galat bahasa Indonesia di alert", async () => {
    stubEnv("ACCOUNTS_SSO_ENABLED", "true");
    const html = await renderPage({ sso_error: "no_access" });
    expect(html).toContain('role="alert"');
    expect(html).toContain("Data pegawai Anda belum terdaftar atau sedang tidak aktif di aplikasi ini.");
    expect(html).toContain("Masuk dengan SSO BPS Kaltara");
  });

  it("saat SSO aktif dengan ?local=1, tetap membuka formulir kata sandi lokal", async () => {
    stubEnv("ACCOUNTS_SSO_ENABLED", "true");
    const html = await renderPage({ local: "1" });
    expect(html).toContain('id="username"');
    expect(html).toContain('id="password"');
    expect(html).not.toContain("Masuk dengan SSO BPS Kaltara");
  });
});
