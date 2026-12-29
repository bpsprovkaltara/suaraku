import path from "node:path";
import type { Page } from "@playwright/test";

export function storageStatePath(username: string): string {
  return path.join(__dirname, ".auth", `${username}.json`);
}

export async function logIn(page: Page, username: string, password: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Kata sandi", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}
