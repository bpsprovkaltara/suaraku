/** Toolbar daftar bersama: cari sambil mengetik, filter lewat popover, dan Reset. */
import { expect, test } from "@playwright/test";
import { checkAccessibility } from "./accessibility";
import { storageStatePath } from "./steps";

test.use({ storageState: storageStatePath("superadmin") });

test("daftar pengguna: cari langsung, filter, kosong, lalu Reset", async ({ page }) => {
  await page.goto("/pengguna");
  const rows = page.locator('[data-slot="table-body"] > tr');
  const cari = page.getByRole("searchbox", { name: "Cari pengguna" });
  await expect(rows.nth(2)).toBeVisible();

  await cari.fill("Uji Pimpinan");
  await expect(rows).toHaveCount(1);
  await expect(rows.getByText("Uji Pimpinan", { exact: true })).toBeVisible();
  await expect(cari).toBeFocused();

  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.getByRole("combobox", { name: "Peran" }).click();
  await page.getByRole("option", { name: "Pegawai", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByText("Tidak ada pengguna yang cocok")).toBeVisible();
  await expect(page.getByRole("columnheader", { name: "Pengguna" })).toBeVisible();
  await checkAccessibility(page);

  await page.getByRole("button", { name: "Hapus filter Peran: Pegawai" }).click();
  await expect(rows).toHaveCount(1);
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(cari).toHaveValue("");
  await expect(rows.nth(2)).toBeVisible();
});
