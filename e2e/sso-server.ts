/**
 * Server Suaraku kedua dengan SSO aktif, memakai build dan DB E2E yang sama.
 * Bawaannya Accounts tiruan; `E2E_ACCOUNTS_URL` + `E2E_ACCOUNTS_SECRET` menunjuk
 * Accounts sungguhan yang sudah mengenal klien `suaraku` dan akun Google uji di bawah.
 */
import { prisma } from "../src/infrastructure/database/prisma/client";
import { CLIENT_ID, CLIENT_SECRET, startFakeAccounts } from "../tests/helpers/fake-accounts";

const MENARA_ID = "menara-uji-pegawai";
await prisma.user.update({ where: { username: "pegawai" }, data: { menaraPegawaiId: MENARA_ID } });
await prisma.$disconnect();

const accountsUrl =
  process.env.E2E_ACCOUNTS_URL ??
  (
    await startFakeAccounts({
      "google-pegawai": { sub: "pegawai", menara_id: MENARA_ID },
      "google-tanpa-akses": { sub: "tanpa-akses", menara_id: "menara-uji-tidak-dikenal" },
    })
  ).origin;

const server = Bun.spawn(["bun", "--bun", "next", "start", "-H", "127.0.0.1", "-p", process.env.E2E_SSO_PORT!], {
  env: {
    ...process.env,
    ACCOUNTS_SSO_ENABLED: "true",
    ACCOUNTS_URL: accountsUrl,
    ACCOUNTS_CLIENT_ID: CLIENT_ID,
    ACCOUNTS_CLIENT_SECRET: process.env.E2E_ACCOUNTS_SECRET ?? CLIENT_SECRET,
    ACCOUNTS_ALLOW_PASSWORD_LOGIN: "emergency_only",
  },
  stdio: ["ignore", "inherit", "inherit"],
});
process.exit(await server.exited);
