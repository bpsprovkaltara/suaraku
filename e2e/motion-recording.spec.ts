/**
 * Rekaman motion untuk review (bukan uji perilaku): berjalan bersama E2E biasa
 * dan selalu menyimpan video (`test-results/**\/video.webm`), yang diunggah CI
 * sebagai artefak `motion-recording`. Memakai akun uji superadmin dan data
 * demo seed. Asersi sengaja ringan (elemen terlihat) agar tidak rapuh;
 * jeda pendek hanya supaya animasi terlihat di video.
 */
import { expect, test, type Page } from "@playwright/test";
import { storageStatePath } from "./steps";

const DESKTOP = { width: 1280, height: 720 };
const PHONE = { width: 390, height: 844 };

/** Jeda untuk video saja, bukan sinkronisasi: semua langkah tetap menunggu lewat expect. */
function pause(ms = 700): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function goViaSidebar(page: Page, label: string, path: string): Promise<void> {
  await page
    .getByRole("navigation", { name: "Menu", exact: true })
    .getByRole("link", { name: new RegExp(`^${label}`) })
    .click();
  await expect(page).toHaveURL((url) => url.pathname === path);
  await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
  await pause();
}

// Playwright menolak `video` di dalam describe (memaksa worker baru), jadi diatur sekali per berkas.
test.use({ video: { mode: "on", size: DESKTOP } });

test.describe("rekaman motion: desktop", () => {
  test.use({
    storageState: storageStatePath("superadmin"),
    viewport: DESKTOP,
  });

  test("navigasi, sidebar, dialog, drawer, select, dan tab", async ({ page }) => {
    await page.goto("/kotak-masuk");
    await expect(page.getByRole("heading", { level: 1, name: "Kotak Masuk Tiket" })).toBeVisible();
    await pause();

    // Transisi halaman lewat sidebar (sidebar dan topbar tidak ikut beranimasi).
    await goViaSidebar(page, "Forum Aspirasi", "/forum");
    await goViaSidebar(page, "Kategori", "/kategori");
    await goViaSidebar(page, "Bidang", "/bidang");

    // Sidebar diciutkan lalu dibuka lagi.
    await page.getByRole("button", { name: "Tutup sidebar" }).click();
    await expect(page.getByRole("button", { name: "Buka sidebar" })).toBeVisible();
    await pause();
    await page.getByRole("button", { name: "Buka sidebar" }).click();
    await expect(page.getByRole("button", { name: "Tutup sidebar" })).toBeVisible();
    await pause();

    // Dialog konfirmasi: buka lalu batalkan (tidak ada yang dihapus).
    await page.getByRole("button", { name: /^Hapus / }).first().click();
    const confirm = page.getByRole("dialog", { name: "Hapus Bidang" });
    await expect(confirm).toBeVisible();
    await pause();
    await confirm.getByRole("button", { name: "Batal" }).click();
    await expect(confirm).toBeHidden();
    await pause();

    // Drawer (sheet) form: buka lalu tutup dengan Escape.
    await page.getByRole("button", { name: "Tambah Bidang" }).click();
    const drawer = page.getByRole("dialog", { name: "Tambah Bidang" });
    await expect(drawer).toBeVisible();
    await pause();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
    await pause();

    // Tab: isi panel berganti dengan fade + naik.
    await goViaSidebar(page, "Kategori", "/kategori");
    await page.getByRole("tab", { name: "Ide dan Masukan" }).click();
    await expect(page.getByRole("heading", { name: "Manajemen Kategori Ide dan Masukan" })).toBeVisible();
    await pause();
    await page.getByRole("tab", { name: "Tiket" }).click();
    await expect(page.getByRole("tab", { name: "Tiket" })).toHaveAttribute("aria-selected", "true");
    await pause();

    // Select (popover Radix) dan menu dropdown pengguna.
    await goViaSidebar(page, "Kotak Masuk", "/kotak-masuk");
    await page.getByRole("button", { name: "Filter", exact: true }).click();
    await page.getByRole("combobox", { name: "Kategori" }).click();
    await expect(page.getByRole("listbox")).toBeVisible();
    await pause();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("listbox")).toBeHidden();
    await page.keyboard.press("Escape");
    await pause(400);
    await page.getByRole("button", { name: /Uji Superadmin/ }).click();
    await expect(page.getByRole("menu")).toBeVisible();
    await pause();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toBeHidden();
    await pause();
  });
});

test.describe("rekaman motion: ponsel", () => {
  test.use({
    storageState: storageStatePath("superadmin"),
    viewport: PHONE,
  });

  test("menu navigasi seluler dibuka dan ditutup", async ({ page }) => {
    await page.goto("/kotak-masuk");
    await expect(page.getByRole("heading", { level: 1, name: "Kotak Masuk Tiket" })).toBeVisible();
    await pause();

    await page.getByRole("button", { name: "Buka menu" }).click();
    const menu = page.getByRole("dialog", { name: "Navigasi" });
    await expect(menu).toBeVisible();
    await pause();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await pause();

    // Sekali lagi, kali ini pindah halaman dari menu.
    await page.getByRole("button", { name: "Buka menu" }).click();
    await expect(menu).toBeVisible();
    await pause();
    await menu.getByRole("link", { name: /^Forum Aspirasi/ }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/forum");
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await pause();
  });
});
