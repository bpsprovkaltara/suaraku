/** SEMENTARA: gambar halaman login untuk ditinjau; dihapus sebelum PR siap. */
import { expect, test, type Page } from "@playwright/test";
import { checkAccessibility } from "./accessibility";

const DIR = "test-results/login-shots";
const SIZES = [
  { name: "laptop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, count: 90 },
  { name: "ponsel", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, count: 45 },
];

const framesPerSecond = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((done) => {
        let frames = 0;
        const start = performance.now();
        const tick = () => {
          frames += 1;
          if (performance.now() - start > 3_000) done(Math.round(frames / 3));
          else requestAnimationFrame(tick);
        };
        tick();
      }),
  );

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await new Promise((done) => setTimeout(done, 4_000));
  await page.screenshot({ path: `${DIR}/${name}.jpg`, type: "jpeg", quality: 82, fullPage: true, caret: "hide", timeout: 60_000 });
}

for (const { name, viewport, deviceScaleFactor, count } of SIZES) {
  test(`login ${name}`, async ({ browser }) => {
    test.setTimeout(300_000);
    const context = await browser.newContext({ viewport, deviceScaleFactor, locale: "id-ID" });
    const page = await context.newPage();
    await page.goto("/login");
    await expect(page.getByLabel("Kata sandi", { exact: true })).toBeVisible();
    await shoot(page, `${name}-1`);
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator(".login-ripples")).toHaveCount(1);
    console.log(`FPS ${name} ${await framesPerSecond(page)}`);
    // Bingkai demi bingkai pada waktu yang ditentukan, supaya rekamannya mulus walau mesin CI lambat.
    const scene = page.locator("aside > div").first();
        for (let i = 0; i < count; i += 1) {
      const time = (i * 9000) / count;
      await page.evaluate((now) => {
        for (const animation of document.getAnimations()) {
          animation.pause();
          const delay = animation.effect?.getTiming().delay ?? 0;
          animation.currentTime = now + Math.max(0, delay);
        }
      }, time);
      await scene.screenshot({ path: `${DIR}/${name}-f${String(i).padStart(3, "0")}.jpg`, type: "jpeg", quality: 72, scale: "css" });
    }
    await page.evaluate(() => document.getAnimations().forEach((animation) => animation.play()));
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
