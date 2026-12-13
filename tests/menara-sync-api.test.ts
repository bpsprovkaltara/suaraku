import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";

import { ConflictError, IntegrationError, ValidationError } from "@/core/errors";
import { err, ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
  auth: vi.fn(),
  sync: vi.fn(),
  status: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({ auth: mocks.auth }));
vi.mock("@/application/composition/menara", () => ({
  resolveSyncPegawaiUseCase: () => ({ execute: mocks.sync }),
  getMenaraSyncStatus: mocks.status,
}));

import { GET as getStatus, POST as runSync } from "@/app/api/v1/integrations/menara/sync/route";

const superadmin = {
  user: { id: "sa-1", role: "SUPERADMIN", bidangId: null, bidangSlug: null, inisial: "SA", name: "Super Admin" },
};
const pegawai = {
  user: { id: "peg-1", role: "PEGAWAI", bidangId: "b-1", bidangSlug: "ipds", inisial: "PG", name: "Pegawai" },
};

const URL_SYNC = "http://localhost:3003/api/v1/integrations/menara/sync";

function getRequest() {
  return new NextRequest(URL_SYNC);
}

function postRequest(body: unknown) {
  return new NextRequest(URL_SYNC, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/v1/integrations/menara/sync", () => {
  it("menolak tanpa sesi", async () => {
    mocks.auth.mockResolvedValue(null);
    expect((await getStatus(getRequest())).status).toBe(401);
  });

  it("menolak non-SUPERADMIN", async () => {
    mocks.auth.mockResolvedValue(pegawai);
    expect((await getStatus(getRequest())).status).toBe(403);
  });

  it("mengembalikan status dalam envelope data", async () => {
    mocks.auth.mockResolvedValue(superadmin);
    mocks.status.mockResolvedValue({ status: "IDLE", cursor: "42", readOnly: false });
    const res = await getStatus(getRequest());
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toEqual({
      data: { status: "IDLE", cursor: "42", readOnly: false },
    });
  });
});

describe("POST /api/v1/integrations/menara/sync", () => {
  beforeEach(() => mocks.auth.mockResolvedValue(superadmin));

  it("menolak non-SUPERADMIN", async () => {
    mocks.auth.mockResolvedValue(pegawai);
    expect((await runSync(postRequest({ mode: "incremental" }))).status).toBe(403);
  });

  it("menolak body invalid", async () => {
    expect((await runSync(postRequest({ mode: "apa-saja" }))).status).toBe(400);
  });

  it("menolak snapshot tanpa confirm atau dryRun", async () => {
    expect((await runSync(postRequest({ mode: "snapshot" }))).status).toBe(400);
  });

  it("menjalankan incremental dan mengembalikan ringkasan", async () => {
    mocks.sync.mockResolvedValue(
      ok({ mode: "incremental", dryRun: false, created: 2, linked: 1, conflicts: [] }),
    );
    const res = await runSync(postRequest({ mode: "incremental" }));
    expect(res.status).toBe(200);
    await expect(res.json()).resolves.toMatchObject({ data: { created: 2, linked: 1 } });
    expect(mocks.sync).toHaveBeenCalledWith({ mode: "incremental", dryRun: false });
  });

  it("meneruskan dryRun untuk snapshot pratinjau", async () => {
    mocks.sync.mockResolvedValue(ok({ mode: "snapshot", dryRun: true, conflicts: [] }));
    await runSync(postRequest({ mode: "snapshot", dryRun: true }));
    expect(mocks.sync).toHaveBeenCalledWith({ mode: "snapshot", dryRun: true });
  });

  it("memetakan sync yang sedang berjalan ke 409", async () => {
    mocks.sync.mockResolvedValue(err(new ConflictError("Sinkronisasi Menara sedang berjalan.")));
    expect((await runSync(postRequest({ mode: "incremental" }))).status).toBe(409);
  });

  it("memetakan snapshot awal yang belum ada ke 400", async () => {
    mocks.sync.mockResolvedValue(err(new ValidationError("Jalankan snapshot awal terlebih dahulu.")));
    expect((await runSync(postRequest({ mode: "incremental" }))).status).toBe(400);
  });

  it("memetakan kegagalan upstream ke 500 tanpa membocorkan detail", async () => {
    mocks.sync.mockResolvedValue(err(new IntegrationError("Sinkronisasi Menara gagal.")));
    const res = await runSync(postRequest({ mode: "incremental" }));
    expect(res.status).toBe(500);
    const body = await res.json();
    expect(body.error.message).toBe("Sinkronisasi Menara gagal.");
  });
});
