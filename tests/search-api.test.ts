import { describe, expect, it, beforeEach, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import type { NextRequest } from "next/server";

import { ok as okResult } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
  auth: vi.fn(),
  aggregate: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/search", () => ({
  resolveSearchAggregatorUseCase: () => ({ execute: mocks.aggregate }),
}));

import { GET } from "@/app/api/v1/search/route";

function req(url: string): NextRequest {
  return { nextUrl: new URL(url, "http://localhost") } as unknown as NextRequest;
}

describe("GET /api/v1/search", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("401 saat tidak ada session", async () => {
    mocks.auth.mockResolvedValue(null);
    const res = await GET(req("/api/v1/search?q=vpn"));
    expect(res.status).toBe(401);
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it("400 saat q kosong", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "u1", role: "PEGAWAI", bidangId: null, inisial: "PG", name: "P" },
    });
    const res = await GET(req("/api/v1/search?q=   "));
    expect(res.status).toBe(400);
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it("200 + envelope { data } saat q valid", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "u1", role: "PEGAWAI", bidangId: null, inisial: "PG", name: "P" },
    });
    const payload = {
      tiket: [{ kind: "tiket", kode: "TKT-1", judul: "vpn", sub: "TI", href: "/tiket/TKT-1" }],
      aspirasi: [],
      kb: [],
    };
    mocks.aggregate.mockResolvedValue(okResult(payload));

    const res = await GET(req("/api/v1/search?q=vpn&limit=5"));
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.data).toEqual(payload);
    expect(mocks.aggregate).toHaveBeenCalledWith(
      expect.objectContaining({ id: "u1", role: "PEGAWAI", bidangId: null }),
      "vpn",
      5,
    );
  });

  it("meneruskan Actor dengan roles & bidangId dari session", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "admin-1",
        role: "ADMIN",
        roles: ["ADMIN"],
        bidangId: "b1",
        bidangSlug: "ipds",
        inisial: "AD",
        name: "Admin",
      },
    });
    mocks.aggregate.mockResolvedValue(okResult({ tiket: [], aspirasi: [], kb: [] }));

    await GET(req("/api/v1/search?q=dispenser"));

    const [actorArg, qArg] = mocks.aggregate.mock.calls[0];
    expect(actorArg).toMatchObject({ id: "admin-1", role: "ADMIN", bidangId: "b1", roles: ["ADMIN"] });
    expect(qArg).toBe("dispenser");
  });

  it("limit di-coerce dari string dan default undefined", async () => {
    mocks.auth.mockResolvedValue({
      user: { id: "u1", role: "PEGAWAI", bidangId: null, inisial: "PG", name: "P" },
    });
    mocks.aggregate.mockResolvedValue(okResult({ tiket: [], aspirasi: [], kb: [] }));

    await GET(req("/api/v1/search?q=vpn"));
    expect(mocks.aggregate.mock.calls[0][2]).toBeUndefined();
  });
});
