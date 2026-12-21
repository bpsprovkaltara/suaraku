import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, mock, spyOn } from "bun:test";
import { NextRequest } from "next/server";

import { testDatabaseUrl } from "../helpers/integration-db";

const secret = "cron-integration-test";
const id = "pegawai-cron-test";
const nip = "000000000000000001";
const username = "pegawai.cron.test";
const localName = "Nama Lama Uji";
const upstreamName = "Nama Baru Uji";
const passwordHash = "hash-fixture-cron";
const initialCursor = BigInt(10);
const updatedCursor = BigInt(11);

function request(credential: string) {
  return new NextRequest("http://localhost/api/v1/cron/integrations/menara", {
    method: "POST",
    headers: { "x-cron-secret": credential },
  });
}

function changes(hasMore = false) {
  return Response.json({
    success: true,
    data: [{
      cursor: "11",
      action: "UPSERT",
      pegawai: {
        id,
        nip,
        namaLengkap: upstreamName,
        email: `${username}@bps.go.id`,
        status: "AKTIF",
        deleted: false,
        updatedAt: "2026-08-01T00:00:00.000Z",
      },
    }],
    nextCursor: "11",
    hasMore,
  });
}

describe("Cron Menara dengan database uji", () => {
  let prisma: typeof import("@/infrastructure/database/prisma/client").prisma;
  let runCron: typeof import("@/app/api/v1/cron/integrations/menara/route").POST;

  beforeAll(async () => {
    process.env.DATABASE_URL = testDatabaseUrl();
    process.env.MENARA_BASE_URL = "https://menara.example.test";
    process.env.MENARA_API_KEY = "directory-integration-test";
    process.env.CRON_SECRET = secret;
    ({ prisma } = await import("@/infrastructure/database/prisma/client"));
    ({ POST: runCron } = await import("@/app/api/v1/cron/integrations/menara/route"));
    await prisma.user.create({
      data: { nip, nama: localName, username, passwordHash, roles: ["PIMPINAN"], menaraPegawaiId: id },
    });
  });

  beforeEach(async () => {
    await prisma.menaraSyncState.deleteMany({ where: { id: "menara" } });
    await prisma.menaraSyncState.create({ data: { id: "menara", cursor: initialCursor } });
    await prisma.user.update({
      where: { username },
      data: { nama: localName, menaraUpdatedAt: null },
    });
  });

  afterEach(() => mock.restore());

  afterAll(async () => {
    if (!prisma) return;
    await prisma.user.deleteMany({ where: { username } });
    await prisma.menaraSyncState.deleteMany({ where: { id: "menara" } });
  });

  const state = () => prisma.menaraSyncState.findUniqueOrThrow({ where: { id: "menara" } });
  const user = () => prisma.user.findUniqueOrThrow({ where: { username } });

  it("menolak kredensial yang salah sebelum meminta data atau mengubah database", async () => {
    const fetcher = spyOn(globalThis, "fetch").mockRejectedValue(new Error("unexpected Menara request"));

    expect((await runCron(request("salah"))).status).toBe(401);
    expect(fetcher).not.toHaveBeenCalled();
    expect(await state()).toMatchObject({ cursor: initialCursor, status: "IDLE", lastAttemptAt: null });
    expect((await user()).nama).toBe(localName);
  });

  it("memperbarui nama dan cursor, serta menolak run lain selama run pertama berlangsung", async () => {
    const started = Promise.withResolvers<void>();
    const page = Promise.withResolvers<Response>();
    const fetchPage = Object.assign(() => {
      started.resolve();
      return page.promise;
    }, { preconnect: fetch.preconnect });
    const fetcher = spyOn(globalThis, "fetch")
      .mockImplementationOnce(fetchPage)
      .mockResolvedValue(changes());

    const first = runCron(request(secret));
    try {
      await Promise.race([started.promise, first]);
      expect((await runCron(request(secret))).status).toBe(409);
      expect(fetcher).toHaveBeenCalledTimes(1);
      expect(await state()).toMatchObject({ cursor: initialCursor, status: "RUNNING" });
    } finally {
      page.resolve(changes());
      await first;
    }

    const res = await first;
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ data: { updated: 1, fromCursor: "10", toCursor: "11" } });
    expect(await user()).toMatchObject({ nama: upstreamName, roles: ["PIMPINAN"], passwordHash });
    expect(await state()).toMatchObject({ cursor: updatedCursor, status: "SUCCEEDED", lastSuccessAt: expect.any(Date) });
  });

  it("menyimpan progres halaman terakhir ketika Menara gagal dan melanjutkan dari cursor itu", async () => {
    const fetcher = spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(changes(true))
      .mockRejectedValue(new Error("detail upstream uji"));

    const res = await runCron(request(secret));
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ error: { message: "Sinkronisasi Menara gagal." } });
    expect(await state()).toMatchObject({ cursor: updatedCursor, status: "FAILED", lastError: "NETWORK_ERROR", runToken: null });
    expect((await user()).nama).toBe(upstreamName);

    fetcher.mockClear().mockResolvedValue(Response.json({ success: true, data: [], nextCursor: "11", hasMore: false }));
    expect((await runCron(request(secret))).status).toBe(200);
    expect(fetcher.mock.calls[0]?.[0]).toContain("/changes?since=11&");
    expect(await state()).toMatchObject({ cursor: updatedCursor, status: "SUCCEEDED" });
  });

  it("menolak penulisan profil dan cursor setelah lease run kedaluwarsa", async () => {
    const fetchExpired = Object.assign(async () => {
      await prisma.menaraSyncState.update({
        where: { id: "menara" },
        data: { leaseExpiresAt: new Date(0) },
      });
      return changes();
    }, { preconnect: fetch.preconnect });
    spyOn(globalThis, "fetch").mockImplementationOnce(fetchExpired);

    expect((await runCron(request(secret))).status).toBe(500);
    expect(await state()).toMatchObject({ cursor: initialCursor, status: "FAILED", lastError: "MENARA_LEASE_LOST" });
    expect((await user()).nama).toBe(localName);
  });
});
