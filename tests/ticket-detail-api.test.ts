import { describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { NextRequest } from "next/server";

import { ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
  auth: vi.fn(),
  getDetail: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/tickets", () => ({
  resolveGetTicketDetailUseCase: () => ({ execute: mocks.getDetail }),
  resolveChangeTicketStatusUseCase: () => ({ execute: vi.fn() }),
}));

import { GET } from "@/app/api/v1/tickets/[kode]/route";

const sampleDetail = {
  id: "t-1",
  kode: "TKT-2026-0312",
  judul: "Test",
  status: "BARU",
  prioritas: "SEDANG",
  updatedAt: "2026-01-01T00:00:00.000Z",
  rating: null,
  kategori: { slug: "ti", label: "TI", icon: null, bidangColor: "0 0% 0%" },
  assignee: null,
  deskripsi: "Desk",
  lokasi: null,
  ulasan: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  bidangLabel: "IPDS",
  pelaporId: "owner",
  bidangId: "b-1",
  pelapor: { nama: "Pelapor", inisial: "P" },
  attachments: [],
  events: [],
};

describe("GET /tickets/[kode] integration", () => {
  it("returns ticket detail for authenticated user", async () => {
    mocks.auth.mockResolvedValue({
      user: {
        id: "owner",
        role: "PEGAWAI",
        bidangId: null,
        bidangSlug: null,
        inisial: "P",
        name: "Pelapor",
      },
    });
    mocks.getDetail.mockResolvedValue(ok(sampleDetail));

    const response = await GET(
      new NextRequest("http://localhost/api/v1/tickets/TKT-2026-0312"),
      {
        params: Promise.resolve({ kode: "TKT-2026-0312" }),
      },
    );
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.data.kode).toBe("TKT-2026-0312");
    expect(body.data.attachments).toEqual([]);
  });
});
