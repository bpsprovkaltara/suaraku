import { describe, expect, it, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { NextRequest } from "next/server";

import { ok } from "@/shared-kernel/result";

const mocks = hoisted(() => ({
  auth: vi.fn(),
  getAttachment: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/tickets", () => ({
  resolveGetTicketAttachmentUseCase: () => ({ execute: mocks.getAttachment }),
}));

import { GET } from "@/app/api/v1/tickets/[kode]/attachments/[id]/route";

const user = {
  id: "owner",
  role: "PEGAWAI",
  bidangId: null,
  bidangSlug: null,
  inisial: "P",
  name: "Pelapor",
};

describe("GET /tickets/[kode]/attachments/[id]", () => {
  it("serves previewable PDFs inline with nosniff", async () => {
    const slicedBuffer = Buffer.from("xx%PDF-1.7yy").subarray(2, 10);
    mocks.auth.mockResolvedValue({ user });
    mocks.getAttachment.mockResolvedValue(
      ok({
        buffer: slicedBuffer,
        mime: "application/pdf",
        namaFile: "dokumen uji (final)'*.pdf",
      }),
    );

    const response = await GET(
      new NextRequest("http://localhost/api/v1/tickets/TKT-1/attachments/a-1"),
      { params: Promise.resolve({ kode: "TKT-1", id: "a-1" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/pdf");
    expect(response.headers.get("Content-Disposition")).toContain("inline");
    expect(response.headers.get("Content-Disposition")).toContain(
      "filename*=UTF-8''dokumen%20uji%20%28final%29%27%2A.pdf",
    );
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(await response.text()).toBe("%PDF-1.7");
    expect(mocks.getAttachment).toHaveBeenCalledWith(user, "TKT-1", "a-1");
  });

  it("forces download when requested", async () => {
    mocks.auth.mockResolvedValue({ user });
    mocks.getAttachment.mockResolvedValue(
      ok({
        buffer: Buffer.from("image"),
        mime: "image/png",
        namaFile: "bukti.png",
      }),
    );

    const response = await GET(
      new NextRequest("http://localhost/api/v1/tickets/TKT-1/attachments/a-1?download=1"),
      { params: Promise.resolve({ kode: "TKT-1", id: "a-1" }) },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Disposition")).toContain("attachment");
  });
});
