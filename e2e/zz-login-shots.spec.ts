/** SEMENTARA: gambar dan rekaman halaman login untuk ditinjau; dihapus sebelum PR siap. */
import { expect, test } from "@playwright/test";
import { checkAccessibility } from "./accessibility";

const DIR = "test-results/login-shots";
const SIZES = [
  { name: "laptop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, count: 126 },
  { name: "ponsel", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, count: 1 },
  { name: "lebar", viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, count: 1 },
  { name: "tablet", viewport: { width: 820, height: 1180 }, deviceScaleFactor: 1, count: 1 },
];

for (const { name, viewport, deviceScaleFactor, count } of SIZES) {
  test(`login ${name}`, async ({ browser }) => {
    test.setTimeout(300_000);
    const context = await browser.newContext({ viewport, deviceScaleFactor, locale: "id-ID" });
    const page = await context.newPage();
    await page.goto("/login");
    const video = page.locator("video");
    await expect(video).toHaveCount(1);
    await expect(video).toHaveCSS("opacity", "1", { timeout: 15_000 });
    await expect(page.locator("canvas")).toHaveCount(0);
    const played = await video.evaluate(async (node: HTMLVideoElement) => {
      const before = node.getVideoPlaybackQuality();
      await new Promise((done) => setTimeout(done, 5_000));
      const after = node.getVideoPlaybackQuality();
      return { frames: after.totalVideoFrames - before.totalVideoFrames, dropped: after.droppedVideoFrames - before.droppedVideoFrames, file: node.currentSrc, paused: node.paused };
    });
    console.log(`FPS ${name} ${JSON.stringify(played)}`);
    await checkAccessibility(page);
    await video.evaluate((node: HTMLVideoElement) => node.pause());
    for (let i = 0; i < count; i += 1) {
      await video.evaluate(
        (node: HTMLVideoElement, time) =>
          new Promise<void>((done) => {
            node.addEventListener("seeked", () => requestAnimationFrame(() => requestAnimationFrame(() => done())), { once: true });
            node.currentTime = time;
          }),
        (i + 0.5) / 30,
      );
      await page.screenshot({ path: `${DIR}/${name}-${String(i).padStart(3, "0")}.png`, fullPage: true, caret: "hide" });
    }
    await page.addStyleTag({ content: ".login > :not(.login-scene) { visibility: hidden !important; }" });
    await page.screenshot({ path: `${DIR}/latar-${name}.png`, fullPage: true });
    await context.close();
  });
}

for (const { name, viewport } of SIZES) {
  test(`login 3D ${name}`, async ({ browser }) => {
    test.setTimeout(180_000);
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, locale: "id-ID" });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const get = WebGL2RenderingContext.prototype.getParameter;
      WebGL2RenderingContext.prototype.getParameter = function (key: number) {
        return key === 0x9246 ? "perekam" : (get.call(this, key) as unknown);
      };
      const later = window.requestAnimationFrame.bind(window);
      let steady = performance.now();
      window.requestAnimationFrame = (callback) => later(() => callback((steady += 16)));
    });
    await page.goto("/login");
    await expect(page.locator("canvas")).toHaveCount(1, { timeout: 60_000 });
    await new Promise((done) => setTimeout(done, 12_000));
    await page.screenshot({ path: `${DIR}/3d-${name}.png`, fullPage: true, timeout: 120_000 });
    await context.close();
  });
}
