/** SEMENTARA: merekam air 3D halaman masuk menjadi bingkai untuk video berulang; dihapus sebelum PR siap. */
import { mkdirSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const DIR = "test-results/air";
const PERIOD = (2 * Math.PI) / 1.5;
const LAP = 126;
const BLEND = 24;
const TOTAL = LAP + BLEND;

const wait = (duration: number) => new Promise((done) => setTimeout(done, duration));

test("rekam air", async ({ browser }) => {
  test.setTimeout(900_000);
  mkdirSync(DIR, { recursive: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const get = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? "perekam" : (get.call(this, name) as unknown);
    };
    const later = window.requestAnimationFrame.bind(window);
    const cancel = window.cancelAnimationFrame.bind(window);
    const waiting = new Map<number, FrameRequestCallback>();
    let id = 1e6;
    let steady = performance.now();
    const manual = { on: false };
    window.requestAnimationFrame = (callback) => {
      // Jam yang selalu maju 16 ms mencegah adegan menurunkan resolusinya di mesin lambat.
      if (!manual.on) return later(() => callback((steady += 16)));
      waiting.set((id += 1), callback);
      return id;
    };
    window.cancelAnimationFrame = (key) => {
      waiting.delete(key);
      cancel(key);
    };
    Object.assign(window, {
      rekam: (time: number) => {
        const jobs = [...waiting.values()];
        waiting.clear();
        for (const job of jobs) job(time);
        return document.querySelector("canvas")!.toDataURL("image/png");
      },
      mulai: () => {
        manual.on = true;
      },
    });
  });
  await page.goto("/login");
  await expect(page.locator("canvas")).toHaveCount(1, { timeout: 60_000 });
  await wait(6_000);
  await page.screenshot({ path: `${DIR}/../langsung-laptop.png`, timeout: 120_000 });
  await page.setViewportSize({ width: 390, height: 844 });
  await wait(4_000);
  await page.screenshot({ path: `${DIR}/../langsung-ponsel.png`, fullPage: true, timeout: 120_000 });
  await page.setViewportSize({ width: 1440, height: 900 });
  await wait(4_000);
  await page.evaluate(() => (window as unknown as { mulai(): void }).mulai());
  await wait(2_000);
  const size = await page.locator("canvas").evaluate((canvas: HTMLCanvasElement) => `${canvas.width}x${canvas.height}`);
  console.log(`UKURAN ${size}`);
  const step = PERIOD / LAP;
  for (let i = -12; i < TOTAL; i += 1) {
    const time = (40 + (i - BLEND) * step) * 1000;
    const url = await page.evaluate((now) => (window as unknown as { rekam(time: number): string }).rekam(now), time);
    writeFileSync(`${DIR}/${String(i + 12).padStart(4, "0")}.png`, Buffer.from(url.split(",")[1], "base64"));
  }
  await context.close();
});
