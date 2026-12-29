import { expect, test } from "@playwright/test";

const cron = "/api/v1/cron/tickets/sla";
const headers = { "x-cron-secret": "cron-e2e-test" };

test("proxy hanya meneruskan POST cron SLA yang ditangani autentikasi mesin", async ({ request }) => {
  expect((await request.post(cron, { headers: { "x-cron-secret": "salah" } })).status()).toBe(401);
  expect((await request.post(cron)).status()).toBe(401);
  expect((await request.get(cron, { headers })).status()).toBe(401);
  expect((await request.post(`${cron}/lain`, { headers })).status()).toBe(401);

  const authorized = await request.post(cron, { headers });
  expect(authorized.status()).toBe(200);
  await expect(authorized.json()).resolves.toMatchObject({
    data: { diperiksa: expect.any(Number), terlampaui: expect.any(Number) },
  });
});
