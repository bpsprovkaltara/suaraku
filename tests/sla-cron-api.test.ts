import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import { ok } from "@/shared-kernel/result";

const run = mock();

mock.module("@/application/composition/sla", () => ({
  resolveProcessTicketSlaUseCase: () => ({ execute: run }),
}));

const { POST: runCron } = await import("@/app/api/v1/cron/tickets/sla/route");

const URL_CRON = "http://localhost:3003/api/v1/cron/tickets/sla";
const originalSecret = process.env.CRON_SECRET;

function cronRequest(secret?: string) {
  const headers: Record<string, string> = {};
  if (secret !== undefined) headers["x-cron-secret"] = secret;
  return new NextRequest(URL_CRON, { method: "POST", headers });
}

beforeEach(() => {
  run.mockReset();
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("POST /api/v1/cron/tickets/sla", () => {
  it("menolak 401 saat CRON_SECRET belum dikonfigurasi", async () => {
    delete process.env.CRON_SECRET;
    expect((await runCron(cronRequest("apa-saja"))).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("menolak 401 saat header tidak ada atau salah", async () => {
    process.env.CRON_SECRET = "secret-benar";
    expect((await runCron(cronRequest())).status).toBe(401);
    expect((await runCron(cronRequest("secret-salah"))).status).toBe(401);
    expect(run).not.toHaveBeenCalled();
  });

  it("menjalankan pemeriksaan SLA dan mengembalikan ringkasan", async () => {
    process.env.CRON_SECRET = "secret-benar";
    const summary = { diperiksa: 4, mendekati: 1, terlampaui: 1, pengingat: 0, notifikasi: 3 };
    run.mockResolvedValue(ok(summary));
    const res = await runCron(cronRequest("secret-benar"));
    expect(res.status).toBe(200);
    expect((await res.json()).data).toEqual(summary);
    expect(run).toHaveBeenCalledTimes(1);
  });
});
