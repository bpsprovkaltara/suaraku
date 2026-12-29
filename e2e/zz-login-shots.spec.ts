/** SEMENTARA: gambar halaman login untuk ditinjau; dihapus sebelum PR siap. */
import { expect, test, type Page } from "@playwright/test";
import { checkAccessibility } from "./accessibility";

const DIR = "test-results/login-shots";
const SIZES = [
  { name: "laptop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  { name: "ponsel", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
];

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await new Promise((done) => setTimeout(done, 4_000));
  await page.screenshot({ path: `${DIR}/${name}.jpg`, type: "jpeg", quality: 82, fullPage: true, caret: "hide", timeout: 60_000 });
}

for (const { name, viewport, deviceScaleFactor } of SIZES) {
  test(`login ${name}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const context = await browser.newContext({ viewport, deviceScaleFactor, locale: "id-ID" });
    const page = await context.newPage();
    await page.goto("/login");
    await expect(page.getByLabel("Kata sandi", { exact: true })).toBeVisible();
    await shoot(page, `${name}-1`);
    await expect(page.locator("canvas")).toHaveCount(0);
    await page.getByLabel("Username", { exact: true }).fill("ahmad");
    await page.getByLabel("Kata sandi", { exact: true }).fill("salah-sekali");
    await page.getByLabel("Kata sandi", { exact: true }).press("Enter");
    await expect(page.getByText("Username atau kata sandi salah.")).toBeVisible({ timeout: 30_000 });
    await shoot(page, `${name}-2-salah`);
    await checkAccessibility(page);
    await page.getByRole("button", { name: "Masuk", exact: true }).focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await shoot(page, `${name}-3-fokus`);
    await context.close();
  });
}
