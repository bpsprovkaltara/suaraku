import { expect, test } from "@playwright/test";
import { Client } from "pg";
import { mkdir, writeFile } from "node:fs/promises";
import { TEST_PASSWORD } from "../prisma/test-accounts";
import { logIn } from "./steps";

function verificationDatabaseUrl(): string {
  const url = process.env.VERIFY_DATABASE_URL;
  if (!url) throw new Error("VERIFY_DATABASE_URL harus diisi oleh helper verify-suaraku");
  const target = new URL(url);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(target.hostname) || target.searchParams.has("host") ||
    !/^\/suaraku_verify_[0-9a-f]{16}_e2e_test$/.test(target.pathname)) {
    throw new Error("Database verifikasi harus lokal dan memakai nama uji acak");
  }
  return url;
}

test("pegawai masuk dan melihat tiketnya", async ({ page }) => {
  const output = "test-results/verify/login";
  await mkdir(output, { recursive: true });
  await page.goto("/login");
  await page.screenshot({ path: `${output}/sebelum.png` });
  await logIn(page, "pegawai", TEST_PASSWORD);
  await expect(page).toHaveURL(/\/tiket-saya$/);
  await expect(page.getByRole("heading", { name: "Tiket Saya", level: 1 })).toBeVisible();
  await page.screenshot({ path: `${output}/sesudah.png` });
  await writeFile(`${output}/halaman.aria.yml`, await page.locator("body").ariaSnapshot());

  const db = new Client({ connectionString: verificationDatabaseUrl() });
  await db.connect();
  try {
    const result = await db.query('SELECT username, roles::text[] AS roles, aktif FROM "User" WHERE username = $1', ["pegawai"]);
    expect(result.rows).toEqual([{ username: "pegawai", roles: ["PEGAWAI"], aktif: true }]);
    await writeFile(`${output}/database.json`, JSON.stringify(result.rows, null, 2) + "\n");
  } finally {
    await db.end();
  }
});
