/**
 * Aplikasi ponsel `/m`: pegawai melapor kendala dengan foto, foto yang
 * tersimpan sudah diperkecil dan tanpa EXIF/GPS, lalu petugas bidang menerima
 * notifikasi dan membukanya dari lonceng.
 */
import { expect, test } from "@playwright/test";
import { checkAccessibility } from "./accessibility";
import { isiFormLapor, PHONE, ukuranJpeg } from "./mobile";
import { storageStatePath } from "./steps";

const LAPORAN = {
  kategori: "Gangguan TI",
  judul: "Printer lantai 2 macet terus",
  deskripsi: "Printer di dekat tangga lantai 2 macet setiap mencetak lebih dari tiga lembar.",
  lokasi: "Lantai 2, dekat tangga",
};

test.describe.configure({ mode: "serial" });

test("pegawai melapor dengan foto; foto tersimpan tanpa lokasi dan diperkecil", async ({ browser }) => {
  const context = await browser.newContext({ storageState: storageStatePath("pegawai"), viewport: PHONE });
  const page = await context.newPage();

  await page.goto("/m");
  await expect(page.getByRole("heading", { level: 1, name: "Halo, Uji" })).toBeVisible();
  await checkAccessibility(page);

  await page.getByRole("link", { name: /^Lapor kendala/ }).click();
  await expect(page).toHaveURL(/\/m\/lapor$/);
  await isiFormLapor(page, LAPORAN);
  await checkAccessibility(page);

  await page.getByRole("button", { name: "Kirim laporan" }).click();
  await expect(page).toHaveURL(/\/m\/tiket\/[^/?]+\?baru=1$/);
  await expect(page.getByText("Laporan terkirim. Petugas bidang terkait sudah diberi tahu.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: LAPORAN.judul })).toBeVisible();
  await expect(page.getByText(LAPORAN.lokasi)).toBeVisible();

  const foto = page.getByRole("img", { name: "Foto 1 laporan" });
  await expect(foto).toBeVisible();
  const src = await foto.getAttribute("src");
  expect(src).toMatch(/^\/api\/v1\/tickets\/.+\/attachments\/.+/);
  const res = await page.request.get(src!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/jpeg");
  const body = await res.body();
  expect(body.includes("Exif"), "segmen EXIF masih ada").toBe(false);
  expect(body.includes("UjiKamera"), "metadata kamera masih ada").toBe(false);
  expect(ukuranJpeg(body)).toEqual({ width: 1920, height: 1280 });
  await checkAccessibility(page);

  // Laporan muncul di beranda.
  await page.getByRole("link", { name: "Beranda" }).click();
  await expect(page.getByRole("link", { name: new RegExp(LAPORAN.judul) }).first()).toBeVisible();
  await context.close();
});

test("petugas bidang membuka laporan dari notifikasi", async ({ browser }) => {
  const context = await browser.newContext({ storageState: storageStatePath("admin"), viewport: PHONE });
  const page = await context.newPage();

  await page.goto("/m");
  await page.getByRole("link", { name: /^Notifikasi/ }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Notifikasi" })).toBeVisible();
  const notif = page.getByRole("button", { name: new RegExp(LAPORAN.judul) }).first();
  await expect(async () => {
    await page.reload();
    await expect(notif).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 20_000 });
  await checkAccessibility(page);

  await notif.click();
  await expect(page).toHaveURL(/\/m\/tiket\/[^/?]+$/);
  await expect(page.getByRole("heading", { level: 1, name: LAPORAN.judul })).toBeVisible();
  await context.close();
});

test("tamu diarahkan ke login", async ({ browser }) => {
  const context = await browser.newContext({ viewport: PHONE });
  const page = await context.newPage();
  await page.goto("/m/lapor");
  await expect(page).toHaveURL(/\/login/);
  await context.close();
});
