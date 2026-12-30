/**
 * Masuk lewat Accounts di peramban sungguhan: tab baru, penutupan otomatis, dan
 * jalan keluar saat peramban menahannya. Aturan servernya diuji di
 * `tests/integration/accounts-sso.integration.test.ts`.
 */
import path from "node:path";
import { expect, test as base, type BrowserContext, type Page } from "@playwright/test";
import { TEST_PASSWORD } from "../prisma/test-accounts";
import { SSO_NO_ACCESS_MESSAGE } from "../src/shared/config/accounts-sso";
import { checkAccessibility } from "./accessibility";
import { PHONE } from "./mobile";

type AkunGoogle = "google-pegawai" | "google-tanpa-akses";
const DIR = path.join(__dirname, "..", "test-results", "ui-screenshots");

const test = base.extend({
  baseURL: `http://localhost:${process.env.E2E_SSO_PORT}`,
  // Google memutus `window.opener` lewat COOP; halaman tiruannya harus melakukan hal yang sama.
  context: async ({ context }, jalankan) => {
    await context.route("https://accounts.google.com/**", (route) => {
      const url = new URL(route.request().url());
      const tautan = (["google-pegawai", "google-tanpa-akses"] satisfies AkunGoogle[]).map((akun) => {
        const kembali = new URL(url.searchParams.get("redirect_uri")!);
        kembali.searchParams.set("code", akun);
        kembali.searchParams.set("state", url.searchParams.get("state")!);
        return `<p><a href="${kembali.href.replaceAll("&", "&amp;")}">${akun}</a></p>`;
      });
      return route.fulfill({
        contentType: "text/html",
        headers: { "cross-origin-opener-policy": "same-origin" },
        body: tautan.join(""),
      });
    });
    await jalankan(context);
  },
});

const tombolSso = (page: Page) => page.getByRole("button", { name: "Masuk dengan SSO BPS Kaltara" });

async function bukaTabAccounts(page: Page): Promise<Page> {
  const tab = page.waitForEvent("popup");
  await tombolSso(page).click();
  return tab;
}
async function keGoogle(tab: Page): Promise<void> {
  await tab.getByRole("button", { name: "Masuk dengan Google" }).click();
  await tab.getByRole("link", { name: "google-pegawai" }).waitFor();
}
const pilihAkun = (tab: Page, akun: AkunGoogle) => tab.getByRole("link", { name: akun }).click({ noWaitAfter: true });

/** Masuk di tab yang sama, tanpa tab baru. */
async function masuk(page: Page, tujuan: string): Promise<void> {
  await page.goto(`/auth/sso/start?mode=redirect&next=${encodeURIComponent(tujuan)}`);
  await keGoogle(page);
  await pilihAkun(page, "google-pegawai");
  await expect(page).toHaveURL((url) => url.pathname === tujuan);
}
const cookieSesi = async (context: BrowserContext) =>
  (await context.cookies()).filter((cookie) => cookie.name.includes("session-token"));

test("tab baru menutup diri dan tab awal membuka alamat yang diminta", async ({ page, context }) => {
  await page.goto("/tiket-saya");
  await expect(page).toHaveURL(/\/login\?next=%2Ftiket-saya$/);
  await checkAccessibility(page);

  const tab = await bukaTabAccounts(page);
  await expect(page.getByRole("status")).toContainText("Selesaikan proses masuk di tab baru.");
  await keGoogle(tab);
  expect(await tab.evaluate(() => window.opener === null)).toBe(true);

  const tertutup = tab.waitForEvent("close");
  await pilihAkun(tab, "google-pegawai");
  await tertutup;
  await expect(page).toHaveURL((url) => url.pathname === "/tiket-saya");
  await expect(page.getByRole("heading", { level: 1, name: "Tiket Saya" })).toBeVisible();
  expect(context.pages()).toEqual([page]);
  expect(await cookieSesi(context)).toHaveLength(1);
});

test("sesi Accounts yang masih ada langsung membuka aplikasi tanpa klik", async ({ page, context }) => {
  await masuk(page, "/tiket-saya");
  await context.clearCookies({ name: /session-token/ });
  await page.goto("/forum");
  await expect(page).toHaveURL((url) => url.pathname === "/forum");
  expect(await cookieSesi(context)).toHaveLength(1);
});

test("tab baru yang diblokir diganti perpindahan di tab yang sama", async ({ page, context }) => {
  await page.addInitScript(() => {
    window.open = () => null;
  });
  await page.goto("/login?next=%2Fforum");
  await tombolSso(page).click();
  await keGoogle(page);
  await pilihAkun(page, "google-pegawai");
  await expect(page).toHaveURL((url) => url.pathname === "/forum");
  expect(context.pages()).toHaveLength(1);
});

test("tab awal yang sudah ditutup digantikan tab baru", async ({ page }) => {
  await page.goto("/login?next=%2Fforum");
  const tab = await bukaTabAccounts(page);
  await keGoogle(tab);
  await page.close();
  await pilihAkun(tab, "google-pegawai");
  await expect(tab).toHaveURL((url) => url.pathname === "/forum");
});

test("tab yang tidak bisa menutup diri memberi tahu, tanpa aplikasi kembar", async ({ page, context }) => {
  await context.addInitScript(() => {
    window.close = () => {};
  });
  await page.goto("/login?next=%2Fforum");
  const tab = await bukaTabAccounts(page);
  await keGoogle(tab);
  await pilihAkun(tab, "google-pegawai");
  await expect(page).toHaveURL((url) => url.pathname === "/forum");
  await expect(tab.getByRole("heading", { name: "Berhasil masuk" })).toBeVisible();
  await expect(tab).toHaveURL(/\/auth\/sso\/complete\?/);
  await checkAccessibility(tab);
  await tab.screenshot({ path: path.join(DIR, "sso-tab-tertahan.png") });
});

test("akun tanpa akses dijelaskan hanya di tab yang memulai", async ({ page, context }) => {
  await page.goto("/login?next=%2Fforum");
  const lain = await context.newPage();
  await lain.goto("/login");
  const tab = await bukaTabAccounts(page);
  await keGoogle(tab);
  const tertutup = tab.waitForEvent("close");
  await pilihAkun(tab, "google-tanpa-akses");
  await tertutup;
  await expect(page.getByText(SSO_NO_ACCESS_MESSAGE)).toBeVisible();
  await expect(tombolSso(page)).toBeEnabled();
  await checkAccessibility(page);
  await page.screenshot({ path: path.join(DIR, "sso-tanpa-akses.png") });
  await expect(lain.getByText(SSO_NO_ACCESS_MESSAGE)).toHaveCount(0);
  expect(await cookieSesi(context)).toHaveLength(0);
});

test("dua halaman masuk ikut terbuka setelah satu login", async ({ page, context }) => {
  await page.goto("/login?next=%2Fforum");
  const kedua = await context.newPage();
  await kedua.goto("/login?next=%2Ftiket-saya");
  const tabSatu = await bukaTabAccounts(page);
  await keGoogle(tabSatu);
  const tabDua = await bukaTabAccounts(kedua);
  await keGoogle(tabDua);
  // Accounts hanya mengingat halaman Google yang terakhir dibuka; yang lebih lama ditolaknya.
  await pilihAkun(tabDua, "google-pegawai");
  await expect(page).toHaveURL((url) => url.pathname === "/forum");
  await expect(kedua).toHaveURL((url) => url.pathname === "/tiket-saya");
});

test("keluar mengakhiri sesi Accounts juga", async ({ page, context }) => {
  await masuk(page, "/tiket-saya");
  await page.getByRole("button", { name: /Uji Pegawai/ }).click();
  await page.getByRole("menuitem", { name: "Keluar" }).click();
  await expect(page).toHaveURL(/\/login\?logged_out=1$/);
  expect(await cookieSesi(context)).toHaveLength(0);
  await page.goto("/tiket-saya");
  await expect(page).toHaveURL(/\/login\?next=%2Ftiket-saya$/);
  const tab = await bukaTabAccounts(page);
  await expect(tab.getByRole("button", { name: "Masuk dengan Google" })).toBeVisible();
});

test("akses admin darurat membuka formulir kata sandi", async ({ page }) => {
  await page.goto("/login?next=%2Fforum");
  await page.getByRole("link", { name: "Akses admin darurat" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/local=1/);
  await page.getByLabel("Username").fill("pegawai");
  await page.getByLabel("Kata sandi", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.getByText("Username atau kata sandi salah.")).toBeVisible();

  await page.getByLabel("Username").fill("superadmin");
  await page.getByLabel("Kata sandi", { exact: true }).fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/forum");
});

for (const [nama, viewport] of [
  ["ponsel", PHONE],
  ["desktop", { width: 1440, height: 900 }],
] as const) {
  test(`tampilan halaman masuk di ${nama}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("/login");
    await expect(tombolSso(page)).toBeInViewport();
    await expect(page.getByRole("link", { name: "Akses admin darurat" })).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await checkAccessibility(page);
    await page.screenshot({ path: path.join(DIR, `sso-login-${nama}.png`) });
  });
}
