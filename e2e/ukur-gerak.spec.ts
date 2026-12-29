/**
 * SEMENTARA: ukuran beban gerak untuk PR #44 (bukan uji perilaku). Mencetak baris `UKUR {json}`
 * ke log CI; dihapus setelah angka sebelum/sesudah diambil.
 *
 * CPU diperlambat 4x lewat CDP supaya mendekati ponsel kelas menengah. Angka mutlak di runner CI
 * tidak sama dengan perangkat nyata; yang dibandingkan adalah selisih antar-versi pada runner yang sama.
 */
import { expect, test, type Browser, type Page } from "@playwright/test";
import { PHONE } from "./mobile";
import { storageStatePath } from "./steps";

const DESKTOP = { width: 1280, height: 720 };
const KEYS = ["LayoutCount", "RecalcStyleCount", "LayoutDuration", "RecalcStyleDuration", "ScriptDuration", "TaskDuration", "JSHeapUsedSize"];

/** Matikan WebGL agar beban air 3D (sudah ada sebelum PR ini) tidak menutupi beban gerak teks. */
const TANPA_WEBGL = `(() => {
  const asli = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    return /webgl/i.test(String(type)) ? null : asli.call(this, type, ...rest);
  };
})();`;

/** Penghitung frame dan long task, dipasang sebelum skrip halaman berjalan. */
const PENGHITUNG = `(() => {
  const w = window;
  w.__ukur = { frames: [], long: [] };
  const tick = (t) => { w.__ukur.frames.push(t); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  try {
    new PerformanceObserver((list) => { for (const e of list.getEntries()) w.__ukur.long.push(e.duration); }).observe({ type: "longtask", buffered: true });
  } catch {}
})();`;

type Metrics = Record<string, number>;

type Hasil = { fps: number; durasiMs: number };

/** `muat`: aksi berupa navigasi, jadi durasi dihitung dari awal dokumen baru. */
async function ukur(page: Page, nama: string, aksi: () => Promise<void>, muat = false): Promise<Hasil> {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Performance.enable");
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  const baca = async (): Promise<Metrics> => {
    const { metrics } = await cdp.send("Performance.getMetrics");
    return Object.fromEntries(metrics.filter((m) => KEYS.includes(m.name)).map((m) => [m.name, m.value]));
  };
  const awal = await baca();
  const mulai = await page.evaluate(() => {
    const w = window as unknown as { __ukur: { frames: number[]; long: number[] } };
    w.__ukur.frames = [];
    w.__ukur.long = [];
    return performance.now();
  });
  await aksi();
  const akhir = await baca();
  const hasil = await page.evaluate((t0) => {
    const w = window as unknown as { __ukur: { frames: number[]; long: number[] } };
    const f = w.__ukur.frames;
    const gaps = f.slice(1).map((t, i) => t - f[i]);
    const durasi = performance.now() - t0;
    const js = performance
      .getEntriesByType("resource")
      .filter((e) => (e as PerformanceResourceTiming).initiatorType === "script" || e.name.endsWith(".js"))
      .reduce((n, e) => n + (e as PerformanceResourceTiming).encodedBodySize, 0);
    return {
      durasiMs: Math.round(durasi),
      fps: Math.round((f.length / durasi) * 1000 * 10) / 10,
      frameLambat50ms: gaps.filter((g) => g > 50).length,
      longTask: w.__ukur.long.length,
      longTaskMs: Math.round(w.__ukur.long.reduce((a, b) => a + b, 0)),
      jsKB: Math.round(js / 1024),
    };
  }, muat ? 0 : mulai);
  const selisih = Object.fromEntries(
    KEYS.filter((k) => k !== "JSHeapUsedSize").map((k) => [k, k.endsWith("Duration") ? Math.round((akhir[k] - awal[k]) * 1000) : akhir[k] - awal[k]]),
  );
  console.log(`UKUR ${JSON.stringify({ nama, ...hasil, ...selisih, heapMB: Math.round((akhir.JSHeapUsedSize / 1048576) * 10) / 10 })}`);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  return hasil;
}

async function gulirHabis(page: Page, langkah: number): Promise<void> {
  for (let i = 0; i < 70; i++) {
    const sebelum = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, langkah);
    await page.evaluate(() => new Promise((r) => setTimeout(r, 60)));
    if ((await page.evaluate(() => scrollY)) === sebelum && i > 0) break;
  }
  await page.evaluate(() => new Promise((r) => setTimeout(r, 1200)));
}

const diam = (page: Page, ms: number) => page.evaluate((t) => new Promise((r) => setTimeout(r, t)), ms);

/** Halaman depan tamu, dengan atau tanpa WebGL, digulir sampai dasar sambil diukur. */
async function ukurDepan(browser: Browser, webgl: boolean, ponsel: boolean): Promise<Hasil> {
  const context = await browser.newContext(ponsel ? { viewport: PHONE, isMobile: true, hasTouch: true } : { viewport: DESKTOP });
  if (!webgl) await context.addInitScript(TANPA_WEBGL);
  await context.addInitScript(PENGHITUNG);
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("heading", { level: 1 }).waitFor();
  await diam(page, 1500);
  await page.mouse.move(ponsel ? 195 : 640, ponsel ? 420 : 360);
  const nama = `depan-${ponsel ? "ponsel" : "desktop"}-gulir-${webgl ? "webgl" : "tanpa-webgl"}`;
  const hasil = await ukur(page, nama, () => gulirHabis(page, ponsel ? 120 : 160));
  await context.close();
  return hasil;
}

/** Muat `url` (dari halaman lain di situs yang sama) dan ukur dua detik pertamanya. */
async function ukurMuat(browser: Browser, nama: string, dari: string, url: string, ponsel: boolean, akun?: string): Promise<Hasil> {
  const context = await browser.newContext({
    viewport: ponsel ? PHONE : DESKTOP,
    storageState: akun ? storageStatePath(akun) : undefined,
  });
  await context.addInitScript(PENGHITUNG);
  const page = await context.newPage();
  await page.goto(dari);
  await page.getByRole("heading", { level: 1 }).waitFor();
  const hasil = await ukur(
    page,
    `${nama}-muat`,
    async () => {
      await page.goto(url);
      await page.getByRole("heading", { level: 1 }).waitFor();
      await diam(page, 2000);
    },
    true,
  );
  await context.close();
  return hasil;
}

test.describe.configure({ mode: "serial", timeout: 240_000 });

test("ukur halaman depan desktop tanpa WebGL", async ({ browser }) => {
  expect((await ukurDepan(browser, false, false)).fps).toBeGreaterThan(0);
});

test("ukur halaman depan desktop dengan WebGL", async ({ browser }) => {
  expect((await ukurDepan(browser, true, false)).fps).toBeGreaterThan(0);
});

test("ukur halaman depan ponsel tanpa WebGL", async ({ browser }) => {
  expect((await ukurDepan(browser, false, true)).fps).toBeGreaterThan(0);
});

test("ukur muat halaman masuk dan /m", async ({ browser }) => {
  expect((await ukurMuat(browser, "masuk-desktop", "/faq", "/login", false)).fps).toBeGreaterThan(0);
  expect((await ukurMuat(browser, "m-beranda", "/m/lapor", "/m", true, "pegawai2")).fps).toBeGreaterThan(0);
  expect((await ukurMuat(browser, "m-notifikasi", "/m/lapor", "/m/notifikasi", true, "pegawai2")).fps).toBeGreaterThan(0);
});
