/** Setup project: login UI sekali per akun uji aktif, simpan storageState. */
import { expect, test as setup } from "@playwright/test";
import { TEST_ACCOUNTS, TEST_PASSWORD } from "../prisma/test-accounts";
import { logIn, storageStatePath } from "./steps";

for (const account of TEST_ACCOUNTS.filter((a) => a.aktif)) {
  setup(`login ${account.username}`, async ({ page }) => {
    await logIn(page, account.username, TEST_PASSWORD);
    await expect(page).not.toHaveURL(/\/login/);
    await page.context().storageState({ path: storageStatePath(account.username) });
  });
}
