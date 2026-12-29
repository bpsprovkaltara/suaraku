import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, mock } from "bun:test";

import { ConflictError, IntegrationError, ValidationError } from "@/core/errors";
import { isValidCronSecret } from "@/interface-adapters/http/cron-auth";
import { err, ok } from "@/shared-kernel/result";

const sync = mock();

mock.module("@/application/composition/menara", () => ({
  resolveSyncPegawaiUseCase: () => ({ execute: sync }),
}));

const { POST: runCron } = await import("@/app/api/v1/cron/integrations/menara/route");

const URL_CRON = "http://localhost:3003/api/v1/cron/integrations/menara";
const originalSecret = process.env.CRON_SECRET;

function cronRequest(secret?: string, query = "") {
  const headers: Record<string, string> = {};
  if (secret !== undefined) headers["x-cron-secret"] = secret;
  return new NextRequest(URL_CRON + query, { method: "POST", headers });
}

beforeEach(() => {
  sync.mockReset();
});

afterEach(() => {
  if (originalSecret === undefined) delete process.env.CRON_SECRET;
  else process.env.CRON_SECRET = originalSecret;
});

describe("isValidCronSecret", () => {
  it("menolak bila CRON_SECRET kosong atau tidak disetel", () => {
    delete process.env.CRON_SECRET;
    expect(isValidCronSecret("rahasia", undefined)).toBe(false);
    expect(isValidCronSecret("rahasia", "")).toBe(false);
    expect(isValidCronSecret("rahasia", "   ")).toBe(false);
  });

  it("menolak header kosong atau tidak cocok", () => {
    expect(isValidCronSecret(null, "rahasia-123")).toBe(false);
    expect(isValidCronSecret("", "rahasia-123")).toBe(false);
    expect(isValidCronSecret("salah", "rahasia-123")).toBe(false);
    expect(isValidCronSecret("rahasia-124", "rahasia-123")).toBe(false);
  });

  it("menerima secret yang persis cocok", () => {
    expect(isValidCronSecret("rahasia-123", "rahasia-123")).toBe(true);
  });
});

describe("POST /api/v1/cron/integrations/menara", () => {
  it("menolak 401 saat CRON_SECRET belum dikonfigurasi", async () => {
    delete process.env.CRON_SECRET;
    const res = await runCron(cronRequest("apa-saja"));
    expect(res.status).toBe(401);
    expect(sync).not.toHaveBeenCalled();
  });

  it("menolak 401 saat header x-cron-secret tidak ada atau salah", async () => {
    process.env.CRON_SECRET = "secret-benar";
    expect((await runCron(cronRequest())).status).toBe(401);
    expect((await runCron(cronRequest("secret-salah"))).status).toBe(401);
    expect(sync).not.toHaveBeenCalled();
  });

  it("menjalankan incremental saat secret valid", async () => {
    process.env.CRON_SECRET = "secret-benar";
    sync.mockResolvedValue(
      ok({ mode: "incremental", dryRun: false, updated: 3, conflicts: [{ nip: "000000000000000000" }] }),
    );
    const res = await runCron(cronRequest("secret-benar"));
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.data).toMatchObject({ mode: "incremental", updated: 3, conflictCount: 1 });
    expect(body.data).not.toHaveProperty("conflicts");
    expect(sync).toHaveBeenCalledWith({ mode: "incremental", dryRun: false });
  });

  it("menjalankan snapshot lewat ?mode=snapshot dan menolak mode lain", async () => {
    process.env.CRON_SECRET = "rahasia";
    sync.mockResolvedValue(ok({ conflicts: [] }));
    expect((await runCron(cronRequest("rahasia", "?mode=snapshot"))).status).toBe(200);
    expect(sync).toHaveBeenCalledWith({ mode: "snapshot", dryRun: false });
    expect((await runCron(cronRequest("rahasia", "?mode=hapus"))).status).toBe(400);
    expect(sync).toHaveBeenCalledTimes(1);
  });

  it("memetakan sync yang sedang berjalan ke 409", async () => {
    process.env.CRON_SECRET = "secret-benar";
    sync.mockResolvedValue(err(new ConflictError("Sinkronisasi Menara sedang berjalan.")));
    expect((await runCron(cronRequest("secret-benar"))).status).toBe(409);
  });

  it("memetakan snapshot awal belum ada ke 400", async () => {
    process.env.CRON_SECRET = "secret-benar";
    sync.mockResolvedValue(err(new ValidationError("Jalankan snapshot awal terlebih dahulu.")));
    expect((await runCron(cronRequest("secret-benar"))).status).toBe(400);
  });

  it("memetakan kegagalan upstream ke 500 tanpa membocorkan detail", async () => {
    process.env.CRON_SECRET = "secret-benar";
    sync.mockResolvedValue(err(new IntegrationError("Sinkronisasi Menara gagal.")));
    const res = await runCron(cronRequest("secret-benar"));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.message).toBe("Sinkronisasi Menara gagal.");
  });
});
