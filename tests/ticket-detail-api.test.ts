import { describe, expect, it, mock } from "bun:test";
import { NextRequest } from "next/server";

import { AuthorizationError } from "@/core/errors";
import { err, ok } from "@/shared-kernel/result";

const mocks = {
  auth: mock(),
  getDetail: mock(),
  changeStatus: mock(),
  deleteTicket: mock(),
  kabarkanTiket: mock(),
  statusBerubah: mock(),
  notifyAfterStatusChange: mock(),
};

mock.module("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

mock.module("@/application/composition/tickets", () => ({
  resolveGetTicketDetailUseCase: () => ({ execute: mocks.getDetail }),
  resolveChangeTicketStatusUseCase: () => ({ execute: mocks.changeStatus }),
  resolveDeleteTicketUseCase: () => ({ execute: mocks.deleteTicket }),
  resolveUpdateTicketUseCase: mock(),
}));

mock.module("@/application/notifications/kabarkan", () => ({
  kabarkanTiket: mocks.kabarkanTiket,
}));

mock.module("@/application/tickets/notify-after-status-change", () => ({
  notifyAfterTicketStatusChanged: mocks.notifyAfterStatusChange,
}));

const { DELETE, GET, PATCH } = await import("@/app/api/v1/tickets/[kode]/route");

const sampleDetail = {
  id: "t-1",
  kode: "TKT-2026-0312",
  judul: "Test",
  status: "BARU",
  prioritas: "SEDANG",
  updatedAt: "2026-01-01T00:00:00.000Z",
  rating: null,
  sla: null,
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
const session = {
  user: {
    id: "owner",
    role: "PEGAWAI",
    bidangId: null,
    bidangSlug: null,
    inisial: "P",
    name: "Pelapor",
  },
};
const url = `http://localhost/api/v1/tickets/${sampleDetail.kode}`;

describe("GET /tickets/[kode] integration", () => {
  it("returns ticket detail for authenticated user", async () => {
    mocks.auth.mockResolvedValue(session);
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

describe("PATCH /tickets/[kode]", () => {
  it("mengembalikan status terbaru dan memberi tahu pelapor setelah tiket mulai diproses", async () => {
    mocks.auth.mockResolvedValue(session);
    const detail = { ...sampleDetail, status: "DIPROSES" };
    mocks.getDetail.mockResolvedValue(ok(detail));
    mocks.changeStatus.mockResolvedValue(ok(undefined));

    const response = await PATCH(new NextRequest(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "DIPROSES" }),
    }), { params: Promise.resolve({ kode: detail.kode }) });

    expect(response.status).toBe(200);
    expect((await response.json()).data.status).toBe("DIPROSES");
    expect(mocks.changeStatus).toHaveBeenCalledWith(expect.objectContaining({ id: "owner" }), detail.kode, "DIPROSES");
    expect(mocks.kabarkanTiket).toHaveBeenCalledWith("perubahan status", { ticketId: detail.id }, expect.any(Function));
    // Fungsi yang dioper memanggil KabarkanKejadianTiket.statusBerubah dengan status baru.
    const fn = mocks.kabarkanTiket.mock.calls[0]![2] as (k: { statusBerubah: typeof mocks.statusBerubah }) => unknown;
    await fn({ statusBerubah: mocks.statusBerubah });
    expect(mocks.statusBerubah).toHaveBeenCalledWith(detail.id, "DIPROSES");
    expect(mocks.notifyAfterStatusChange).toHaveBeenCalledWith({
      ticketId: detail.id, kode: detail.kode, judul: detail.judul, status: "DIPROSES",
    });
  });
});

describe("PATCH /tickets/[kode] ke BARU", () => {
  it("tidak mengabari pelapor untuk status yang tidak dikabarkan", async () => {
    mocks.kabarkanTiket.mockClear();
    mocks.auth.mockResolvedValue(session);
    mocks.getDetail.mockResolvedValue(ok({ ...sampleDetail, status: "BARU" }));
    mocks.changeStatus.mockResolvedValue(ok(undefined));

    const response = await PATCH(new NextRequest(url, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "BARU" }),
    }), { params: Promise.resolve({ kode: sampleDetail.kode }) });

    expect(response.status).toBe(200);
    expect(mocks.kabarkanTiket).not.toHaveBeenCalled();
  });
});

describe("DELETE /tickets/[kode]", () => {
  it("meneruskan penolakan hapus dari use case sebagai 403", async () => {
    mocks.auth.mockResolvedValue(session);
    mocks.deleteTicket.mockResolvedValue(err(new AuthorizationError("Tiket tidak dapat dihapus")));

    const response = await DELETE(new NextRequest(url, { method: "DELETE" }), {
      params: Promise.resolve({ kode: sampleDetail.kode }),
    });

    expect(response.status).toBe(403);
    expect(mocks.deleteTicket).toHaveBeenCalledWith(expect.objectContaining({ id: "owner" }), sampleDetail.kode);
  });
});
