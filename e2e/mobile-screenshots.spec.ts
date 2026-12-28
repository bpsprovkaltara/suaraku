/**
 * Screenshot aplikasi ponsel `/m` untuk review PR (bukan uji perilaku utama):
 * memakai akun uji dan data uji saja, disimpan ke `test-results/ui-screenshots/`
 * dan diunggah CI sebagai artefak `ui-screenshots`.
 */
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { isiFormLapor, PHONE, tungguAnimasi } from "./mobile";
import { storageStatePath } from "./steps";

const DIR = path.join(__dirname, "..", "test-results", "ui-screenshots");

const LAPORAN = {
  kategori: "Sarana & Prasarana",
  judul: "AC ruang rapat lantai 2 bocor",
  deskripsi: "AC di ruang rapat lantai 2 meneteskan air ke meja sejak pagi. Lantai jadi licin.",
  lokasi: "Lantai 2, ruang rapat",
};

/**
 * Viewport setinggi halaman, bukan `fullPage`: header sticky dan tab bawah fixed
 * ikut tergulung di `fullPage`, sehingga tampak di tengah gambar.
 */
async function potret(page: Page, nama: string): Promise<void> {
  await tungguAnimasi(page);
  const tinggi = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: PHONE.width, height: Math.max(PHONE.height, tinggi) });
  await tungguAnimasi(page);
  await page.screenshot({ path: path.join(DIR, `${nama}.png`) });
  await page.setViewportSize(PHONE);
}

test.describe.configure({ mode: "serial" });

test("screenshot alur lapor pegawai", async ({ browser }) => {
  const context = await browser.newContext({
    storageState: storageStatePath("pegawai2"),
    viewport: PHONE,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();

  await page.goto("/m");
  await expect(page.getByRole("heading", { level: 1, name: /^Halo/ })).toBeVisible();

  await page.goto("/m/lapor");
  await isiFormLapor(page, LAPORAN);
  await potret(page, "02-lapor-terisi");

  await page.getByRole("button", { name: "Kirim laporan" }).click();
  await expect(page).toHaveURL(/\/m\/tiket\/[^/?]+\?baru=1$/);
  const foto = page.getByRole("img", { name: "Foto 1 laporan" });
  await expect(foto).toHaveJSProperty("complete", true);
  await expect(page.getByRole("heading", { level: 1, name: LAPORAN.judul })).toBeVisible();
  await potret(page, "03-detail-laporan");

  await page.getByRole("link", { name: "Beranda" }).click();
  await expect(page.getByRole("link", { name: new RegExp(LAPORAN.judul) })).toBeVisible();
  await potret(page, "01-beranda");
  await context.close();
});

test("screenshot notifikasi petugas", async ({ browser }) => {
  // Laporan uji kategori TI, supaya admin uji (bidang IPDS) menerima notifikasi.
  const pelapor = await browser.newContext({ storageState: storageStatePath("pegawai2") });
  const dibuat = await pelapor.request.post("/api/v1/tickets", {
    data: {
      kategoriSlug: "ti",
      judul: "Wi-Fi ruang rapat sering putus",
      deskripsi: "Sambungan Wi-Fi di ruang rapat lantai 2 putus setiap beberapa menit saat rapat daring.",
      prioritas: "TINGGI",
      lokasi: "Lantai 2, ruang rapat",
    },
  });
  expect(dibuat.status()).toBe(201);
  await pelapor.close();

  const context = await browser.newContext({
    storageState: storageStatePath("admin"),
    viewport: PHONE,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  await page.goto("/m/notifikasi");
  await expect(page.getByRole("heading", { level: 1, name: "Notifikasi" })).toBeVisible();
  const notif = page.getByRole("button", { name: /Wi-Fi ruang rapat sering putus/ }).first();
  await expect(async () => {
    await page.reload();
    await expect(notif).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await potret(page, "04-notifikasi");

  // Kembalikan akun uji admin tanpa notifikasi belum dibaca untuk spec lain.
  await page.getByRole("button", { name: "Tandai semua dibaca" }).click();
  await expect(page.getByRole("button", { name: "Tandai semua dibaca" })).toBeHidden();
  await context.close();
});
