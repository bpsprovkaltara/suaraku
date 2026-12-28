/**
 * Screenshot tampilan SLA untuk tinjauan PR (bukan uji regresi visual).
 * Hanya jalan dengan E2E_SCREENSHOTS=1 (playwright.config mengabaikannya bila
 * tidak; workflow ui-screenshots menyalakannya), memakai
 * data uji sintetis dari e2e/tanam-sla.ts. Hasil: test-results/ui-screenshots/.
 */
import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { storageStatePath } from "./steps";

const OUT = "test-results/ui-screenshots";

test.beforeAll(async () => {
  await mkdir(OUT, { recursive: true });
});

test.describe("superadmin", () => {
  test.use({ storageState: storageStatePath("superadmin") });

  test("kategori dengan target SLA", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/kategori");
    await expect(page.getByRole("columnheader", { name: "Target SLA" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "1 hari", exact: true }).first()).toBeVisible();
    await page.screenshot({ path: `${OUT}/01-kategori-daftar.png`, fullPage: true });

    await page.getByRole("button", { name: "Edit Gangguan TI" }).click();
    const sla = page.getByLabel("Target penyelesaian (jam, opsional)");
    await expect(sla).toHaveValue("24");
    await sla.fill("36");
    await expect(page.getByText("1 hari 12 jam.", { exact: false })).toBeVisible();
    await page.screenshot({ path: `${OUT}/02-kategori-ubah-sla.png` });
  });
});

test.describe("admin bidang", () => {
  test.use({ storageState: storageStatePath("admin") });

  test("kotak masuk menandai tiket lewat dan mendekati tenggat", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/kotak-masuk");
    const lewat = page.getByRole("row").filter({ hasText: "Server pengolahan tidak bisa diakses" });
    await expect(lewat.getByText(/^Lewat \d+ jam$/)).toBeVisible();
    const dekat = page.getByRole("row").filter({ hasText: "Printer lantai tiga macet terus" });
    await expect(dekat.getByText(/^Sisa \d+ (jam|menit)$/)).toBeVisible();
    // Baris masuk dengan animasi bertahap: tunggu baris terakhir selesai muncul.
    await expect(page.getByRole("row").last()).toHaveCSS("opacity", "1");
    await page.screenshot({ path: `${OUT}/03-kotak-masuk.png`, fullPage: true });
  });

  test("detail tiket menampilkan target penyelesaian", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/tiket/TKT-UJI-9001");
    await expect(page.getByText("Target penyelesaian")).toBeVisible();
    await page.screenshot({ path: `${OUT}/04-detail-lewat-tenggat.png`, fullPage: true });

    await page.goto("/tiket/TKT-UJI-9004");
    await expect(page.getByText(/^Dijeda · sisa/)).toBeVisible();
    await page.screenshot({ path: `${OUT}/05-detail-tertunda.png`, fullPage: true });
  });

  test("detail tiket layar sempit", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/tiket/TKT-UJI-9002");
    const target = page.getByText("Target penyelesaian");
    await target.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await expect(page.getByText(/^Sisa \d+ (jam|menit)$/)).toBeVisible();
    await page.screenshot({ path: `${OUT}/06-detail-sempit.png` });
  });
});
