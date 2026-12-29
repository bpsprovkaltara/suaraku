/** Helper E2E aplikasi ponsel `/m`: isi form lapor dan baca ukuran JPEG. */
import path from "node:path";
import { expect, type Page } from "@playwright/test";

export const PHONE = { width: 390, height: 844 };
export const FOTO_GPS = path.join(__dirname, "fixtures", "foto-gps.jpg");

export type LaporanUji = { kategori: string; judul: string; deskripsi: string; lokasi: string };

/** Isi form lapor lengkap dengan satu foto dari galeri; belum dikirim. */
export async function isiFormLapor(page: Page, laporan: LaporanUji): Promise<void> {
  await expect(page.getByRole("heading", { level: 1, name: "Lapor kendala" })).toBeVisible();
  await page.getByLabel("Foto dari galeri").setInputFiles(FOTO_GPS);
  await expect(page.getByRole("img", { name: "Foto 1" })).toBeVisible();
  await page.getByText(laporan.kategori, { exact: true }).click();
  await expect(page.getByRole("radio", { name: new RegExp(laporan.kategori) })).toBeChecked();
  await page.getByLabel("Judul singkat").fill(laporan.judul);
  await page.getByLabel("Deskripsi").fill(laporan.deskripsi);
  await page.getByLabel(/^Lokasi/).fill(laporan.lokasi);
}

/** Menunggu animasi masuk selesai supaya screenshot dan scan axe tidak di tengah fade. */
export async function tungguAnimasi(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished),
    ),
  );
}

/** Lebar dan tinggi dari segmen SOF sebuah JPEG. */
export function ukuranJpeg(data: Buffer): { width: number; height: number } {
  let i = 2;
  while (i + 9 < data.length) {
    if (data[i] !== 0xff) throw new Error(`penanda JPEG tidak valid di ${i}`);
    const marker = data[i + 1];
    const length = data.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: data.readUInt16BE(i + 5), width: data.readUInt16BE(i + 7) };
    }
    i += 2 + length;
  }
  throw new Error("segmen SOF tidak ditemukan");
}
