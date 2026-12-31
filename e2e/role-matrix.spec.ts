/**
 * Smoke matriks peran: tiap akun membuka halaman utamanya (`roleHome`), lalu
 * satu halaman peran lain dan harus dikembalikan ke halaman utama oleh
 * `requireRole`.
 */
import { expect, test, type Page } from "@playwright/test";
import { TEST_PASSWORD } from "../prisma/test-accounts";
import { checkAccessibility } from "./accessibility";
import { logIn, storageStatePath } from "./steps";

interface Row {
  username: string;
  home: string;
  heading: string;
  /** SUPERADMIN boleh membuka semua halaman, jadi tidak punya halaman peran lain. */
  foreign?: string;
}

const MATRIX: Row[] = [
  { username: "superadmin", home: "/kotak-masuk", heading: "Kotak Masuk Tiket" },
  { username: "admin", home: "/kotak-masuk", heading: "Kotak Masuk Tiket", foreign: "/pengguna" },
  { username: "pimpinan", home: "/analitik", heading: "Analitik Layanan", foreign: "/pengguna" },
  ...["pegawai", "pegawai2", "tanpaunit"].map((username) => ({
    username,
    home: "/tiket-saya",
    heading: "Tiket Saya",
    foreign: "/analitik",
  })),
];

/** Halaman utama peran terbuka, berjudul benar, dan lolos smoke axe. */
async function expectHome(page: Page, row: Row): Promise<void> {
  await page.goto("/");
  await expect(page).toHaveURL((url) => url.pathname === row.home);
  await expect(page.getByRole("heading", { level: 1, name: row.heading })).toBeVisible();
  await checkAccessibility(page);
}

for (const row of MATRIX) {
  test.describe(row.username, () => {
    test.use({ storageState: storageStatePath(row.username) });

    // Cabang di tingkat describe, bukan di dalam test: tiap test menegaskan hal yang sama setiap run.
    const foreign = row.foreign;
    if (foreign) {
      test("halaman utama terbuka; halaman peran lain ditolak", async ({ page }) => {
        await expectHome(page, row);
        await page.goto(foreign);
        await expect(page).toHaveURL((url) => url.pathname === row.home);
      });
    } else {
      test("halaman utama terbuka", async ({ page }) => {
        await expectHome(page, row);
      });
    }
  });
}

test("ganti peran dari menu akun, di sidebar lebar maupun ciut", async ({ page }) => {
  // Pengguna demo dengan dua peran (prisma/seed.ts).
  await logIn(page, "rizky", TEST_PASSWORD);
  await expect(page).toHaveURL((url) => url.pathname === "/tiket-saya");
  const account = page.locator('[data-slot="sidebar-account"]').getByRole("button");

  await account.click();
  await expect(page.getByRole("menuitemradio", { name: "Pegawai", exact: true })).toBeChecked();
  await checkAccessibility(page, '[role="menu"]');
  await page.keyboard.press("Tab");
  await expect(page.locator('[role="menu"]:focus-within')).toBeVisible();
  await page.getByRole("menuitemradio", { name: "Super Admin", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/kotak-masuk");
  await expect(account).toContainText("Super Admin");
  // Jumlah milik peran lama (Pegawai: 0) tidak ikut terbawa.
  const total = page.getByText(/^[1-9][\d.]* tiket$/);
  await expect(total).toBeVisible();
  await expect(page.getByRole("button", { name: `Terbuka ${(await total.innerText()).replace(" tiket", "")}`, exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Tutup sidebar" }).click();
  await account.click();
  await page.getByRole("menuitemradio", { name: "Pegawai", exact: true }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/tiket-saya");
});

test("tamu melihat halaman depan; halaman lain tetap menuju login", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL((url) => url.pathname === "/");
  await expect(page.getByRole("heading", { level: 1, name: "Suara kecil pun sampai." })).toBeVisible();
  await checkAccessibility(page);
  await page.getByRole("banner").getByRole("link", { name: "Masuk", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { level: 1, name: "Masuk ke Suaraku" })).toBeVisible();
  await checkAccessibility(page);
  await page.goto("/tiket-saya");
  await expect(page).toHaveURL(/\/login\?next=/);
});

test("akun nonaktif tidak bisa masuk", async ({ page }) => {
  await logIn(page, "nonaktif", TEST_PASSWORD);
  await expect(page.getByText("Username atau kata sandi salah.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
