import { describe, expect, it, beforeEach, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";

import { ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
  auth: vi.fn(),
  countMyActive: vi.fn(),
  countOpenInbox: vi.fn(),
  getAnalytics: vi.fn(),
  getInboxStats: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/tickets", () => ({
  resolveCountMyActiveTicketsUseCase: () => ({ execute: mocks.countMyActive }),
  resolveCountOpenInboxUseCase: () => ({ execute: mocks.countOpenInbox }),
  resolveGetInboxStatsUseCase: () => ({ execute: mocks.getInboxStats }),
  resolveGetServiceAnalyticsUseCase: () => ({ execute: mocks.getAnalytics }),
}));

import { GET as getAnalytics } from "@/app/api/v1/tickets/analytics/route";
import { GET as getStats } from "@/app/api/v1/tickets/stats/route";

const emptyAnalytics = {
  ringkasan: {
    total: 0,
    selesaiPct: 0,
    avgHari: 0,
    kepuasan: 0,
    jumlahPenilaian: 0,
  },
  bulanan: [],
  kategori: [],
  admin: [],
  status: [],
  kepuasan: [],
};

describe("tickets API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /tickets/stats includes pegawai sidebar badge without requiring handler role", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "pegawai-1",
        role: "PEGAWAI",
        bidangId: "bidang-1",
        bidangSlug: "ipds",
        inisial: "PG",
        name: "Pegawai",
      },
    });
    mocks.countMyActive.mockResolvedValue(ok(3));
    mocks.countOpenInbox.mockResolvedValue(ok(2));

    const response = await getStats();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.badges).toEqual({ myActive: 3, inboxOpen: 2 });
    expect(mocks.countOpenInbox).toHaveBeenCalledWith("bidang-1");
    expect(mocks.getInboxStats).not.toHaveBeenCalled();
  });

  it("GET /tickets/stats returns null inbox badge for pegawai tanpa bidang", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "pegawai-2",
        role: "PEGAWAI",
        bidangId: null,
        bidangSlug: null,
        inisial: "PG",
        name: "Pegawai",
      },
    });
    mocks.countMyActive.mockResolvedValue(ok(1));

    const response = await getStats();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.badges).toEqual({ myActive: 1, inboxOpen: null });
    expect(mocks.countOpenInbox).not.toHaveBeenCalled();
  });

  it("GET /tickets/stats preserves inbox stats and adds handler badge", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "admin-1",
        role: "ADMIN",
        bidangId: "bidang-1",
        bidangSlug: "ipds",
        inisial: "AD",
        name: "Admin",
      },
    });
    mocks.getInboxStats.mockResolvedValue(
      ok({ baru: 1, diproses: 2, belumDitugaskan: 1, selesai: 4, ditutup: 2 }),
    );
    mocks.countOpenInbox.mockResolvedValue(ok(5));

    const response = await getStats();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data).toMatchObject({
      baru: 1,
      diproses: 2,
      belumDitugaskan: 1,
      selesai: 4,
      badges: { myActive: null, inboxOpen: 5 },
    });
  });

  it("GET /tickets/analytics returns service analytics for leadership scope", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "lead-1",
        role: "SUPERADMIN",
        bidangId: null,
        bidangSlug: null,
        inisial: "SA",
        name: "Super Admin",
      },
    });
    mocks.getAnalytics.mockResolvedValue(ok(emptyAnalytics));

    const response = await getAnalytics();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(mocks.getAnalytics).toHaveBeenCalledWith(null);
    expect(body.data).toEqual(emptyAnalytics);
  });
});
