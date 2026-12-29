/**
 * Rekaman gerak halaman depan, halaman masuk, dan aplikasi ponsel `/m` untuk
 * review (bukan uji perilaku utama). Video disimpan ke
 * `test-results/rekaman-halaman-depan/<nama>/video.webm` (ikut artefak
 * `motion-recording`) dan gambar diam ke `test-results/ui-screenshots/`.
 * Asersi sengaja ringan; jeda pendek hanya supaya gerak terlihat di video.
 */
import path from "node:path";
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { PHONE, tungguAnimasi } from "./mobile";
import { storageStatePath } from "./steps";

const DESKTOP = { width: 1280, height: 720 };
const ROOT = path.join(__dirname, "..", "test-results");
const SHOTS = path.join(ROOT, "ui-screenshots");

/** Jeda untuk video saja, bukan sinkronisasi. */
function pause(ms = 700): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function rekam(
  browser: Browser,
  viewport: { width: number; height: number },
  storageState?: string,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext({
    viewport,
    storageState,
    recordVideo: { dir: path.join(ROOT, "rekaman-halaman-depan", "mentah"), size: viewport },
  });
  return { context, page: await context.newPage() };
}

async function simpanVideo(context: BrowserContext, page: Page, nama: string): Promise<void> {
  const video = page.video();
  await context.close();
  await video?.saveAs(path.join(ROOT, "rekaman-halaman-depan", nama, "video.webm"));
}

async function potret(page: Page, nama: string): Promise<void> {
  await tungguAnimasi(page);
  await page.screenshot({ path: path.join(SHOTS, `depan-${nama}.png`) });
}

/**
 * Menggulir dengan roda tetikus sampai `target` berada di sepertiga atas layar, supaya bab muncul
 * seperti saat dibaca. Berhenti juga di dasar halaman, ketika guliran tidak lagi bergerak.
 */
async function gulirKe(page: Page, target: Locator, langkah = 140): Promise<void> {
  const tinggi = page.viewportSize()?.height ?? 720;
  for (let i = 0; i < 60; i++) {
    const kotak = await target.boundingBox();
    if (kotak && kotak.y < tinggi * 0.3) break;
    const sebelum = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, langkah);
    await pause(70);
    if ((await page.evaluate(() => scrollY)) === sebelum && i > 0) break;
  }
  await pause(900);
}

// Guliran roda tetikus sengaja pelan supaya gerak terlihat di video, jadi batas waktunya lebih longgar.
test.describe.configure({ mode: "serial", timeout: 120_000 });

test("rekaman halaman depan dan halaman masuk: desktop", async ({ browser }) => {
  const { context, page } = await rekam(browser, DESKTOP);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Suara kecil pun sampai." })).toBeVisible();
  await page.mouse.move(640, 360);
  await pause(1600);
  await potret(page, "01-pembuka");

  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Sampai ke bidang yang tepat." }));
  await potret(page, "02-bidang");
  await page.getByRole("button", { name: "Sarana & Prasarana" }).click();
  await pause(1100);
  await page.getByRole("button", { name: "Keuangan & SPPD" }).click();
  await pause(1100);
  await potret(page, "03-bidang-berganti");

  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Boleh tanpa nama." }));
  await page.getByRole("switch", { name: "Kirim tanpa nama" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Namanya hilang. Pesannya sampai." })).toBeVisible();
  await pause(1300);
  await potret(page, "04-tanpa-nama");

  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Yang senada saling menguatkan." }));
  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Kadang jawabannya sudah ada." }));
  const cari = page.getByRole("searchbox", { name: "Cari panduan" });
  await cari.pressSequentially("SPPD", { delay: 120 });
  await pause(900);
  await potret(page, "05-cari-panduan");
  await cari.fill("");
  await pause(900);

  await gulirKe(page, page.getByRole("link", { name: "Masuk ke Suaraku" }));
  await pause(600);
  await potret(page, "06-penutup");

  await page.getByRole("link", { name: "Masuk ke Suaraku" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await pause(1400);
  await potret(page, "07-masuk");
  await simpanVideo(context, page, "desktop");
});

test("rekaman halaman depan: ponsel", async ({ browser }) => {
  const { context, page } = await rekam(browser, PHONE);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Suara kecil pun sampai." })).toBeVisible();
  await pause(1600);
  await potret(page, "08-ponsel-pembuka");
  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Sampai ke bidang yang tepat." }), 110);
  await page.getByRole("button", { name: "Gangguan TI" }).click();
  await pause(1100);
  await potret(page, "09-ponsel-bidang");
  await gulirKe(page, page.getByRole("heading", { level: 2, name: "Boleh tanpa nama." }), 110);
  await page.getByRole("switch", { name: "Kirim tanpa nama" }).click();
  await pause(1300);
  await simpanVideo(context, page, "ponsel-depan");
});

test("rekaman aplikasi ponsel /m: daftar masuk bergiliran", async ({ browser }) => {
  const { context, page } = await rekam(browser, PHONE, storageStatePath("pegawai2"));
  await page.goto("/m");
  await expect(page.getByRole("heading", { level: 1, name: /^Halo/ })).toBeVisible();
  await pause(1300);
  await potret(page, "10-ponsel-beranda");
  await page.getByRole("link", { name: /^Notifikasi/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Notifikasi" })).toBeVisible();
  await pause(1300);
  await potret(page, "11-ponsel-notifikasi");
  await page.getByRole("link", { name: "Beranda" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /^Halo/ })).toBeVisible();
  await pause(1300);
  await simpanVideo(context, page, "ponsel-m");
});
