/**
 * PROTOTIPE: screenshot tiga varian ringkasan Kotak Masuk untuk dibandingkan.
 * Hanya jalan dengan E2E_SCREENSHOTS=1. Data uji sintetis (seed + tanam-sla).
 */
import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storageStatePath } from "./steps";

const OUT = "test-results/ui-screenshots";

test.beforeAll(async () => {
  await mkdir(OUT, { recursive: true });
});

test.use({ storageState: storageStatePath("admin") });

async function buka(page: Page, varian: string) {
  await page.goto(`/kotak-masuk?ringkasan=${varian}`);
  await expect(page.getByRole("row").filter({ hasText: "Server pengolahan tidak bisa diakses" })).toBeVisible();
  await expect(page.getByRole("row").last()).toHaveCSS("opacity", "1");
}

for (const [no, varian] of [["a", "garis"], ["b", "kalimat"], ["c", "bilah"]] as const) {
  test(`varian ${varian}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await buka(page, varian);
    await page.screenshot({ path: `${OUT}/${no}1-${varian}-desktop.png` });

    // Klik angka "Belum ditugaskan" → tabel tersaring, angka tampil aktif.
    await page.getByRole("button", { name: /belum ditugaskan/i }).click();
    await expect(page.getByRole("button", { name: /belum ditugaskan/i })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("row").last()).toHaveCSS("opacity", "1");
    await page.screenshot({ path: `${OUT}/${no}2-${varian}-aktif.png` });

    await page.setViewportSize({ width: 390, height: 844 });
    await buka(page, varian);
    await page.screenshot({ path: `${OUT}/${no}3-${varian}-sempit.png` });
  });
}
