/**
 * Smoke matriks peran: tiap akun membuka halaman utamanya (`roleHome`), lalu
 * satu halaman peran lain dan harus dikembalikan ke halaman utama oleh
 * `requireRole`.
 */
import { expect, test } from "@playwright/test";
import { TEST_PASSWORD } from "../prisma/test-accounts";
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

for (const row of MATRIX) {
  test.describe(row.username, () => {
    test.use({ storageState: storageStatePath(row.username) });

    test("halaman utama terbuka; halaman peran lain ditolak", async ({ page }) => {
      await page.goto("/");
      await expect(page).toHaveURL((url) => url.pathname === row.home);
      await expect(page.getByRole("heading", { level: 1, name: row.heading })).toBeVisible();

      if (row.foreign) {
        await page.goto(row.foreign);
        await expect(page).toHaveURL((url) => url.pathname === row.home);
      }
    });
  });
}

test("akun nonaktif tidak bisa masuk", async ({ page }) => {
  await logIn(page, "nonaktif", TEST_PASSWORD);
  await expect(page.getByText("Username atau kata sandi salah.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});
