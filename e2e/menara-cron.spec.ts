import { expect, test } from "@playwright/test";

const cron = "/api/v1/cron/integrations/menara";
const headers = { "x-cron-secret": "cron-e2e-test" };

test("proxy hanya meneruskan POST cron Menara yang ditangani autentikasi mesin", async ({ request }) => {
  expect((await request.post(cron, { headers: { "x-cron-secret": "salah" } })).status()).toBe(401);
  expect((await request.get(cron, { headers })).status()).toBe(401);
  expect((await request.post(`${cron}/lain`, { headers })).status()).toBe(401);
  expect((await request.post("/api/v1/integrations/menara/sync", { headers })).status()).toBe(401);

  const authorized = await request.post(cron, { headers });
  expect(authorized.status()).toBe(400);
  await expect(authorized.json()).resolves.toMatchObject({
    error: { message: "Jalankan snapshot awal terlebih dahulu." },
  });
});
