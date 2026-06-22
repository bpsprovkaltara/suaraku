import { describe, expect, it, beforeEach, vi } from "vitest";
import { NextRequest } from "next/server";

import { ok, err } from "@/shared-kernel/result";
import { NotFoundError, ConflictError, ValidationError } from "@/core/errors";

// ---------------------------------------------------------------------------
// vi.hoisted mocks — must be before any imports from the mocked modules
// ---------------------------------------------------------------------------

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  createKategori: vi.fn(),
  getKategori: vi.fn(),
  listKategori: vi.fn(),
  updateKategori: vi.fn(),
  deleteKategori: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/kategori", () => ({
  resolveCreateKategoriUseCase: () => ({ execute: mocks.createKategori }),
  resolveGetKategoriUseCase: () => ({ execute: mocks.getKategori }),
  resolveListKategoriUseCase: () => ({ execute: mocks.listKategori }),
  resolveUpdateKategoriUseCase: () => ({ execute: mocks.updateKategori }),
  resolveDeleteKategoriUseCase: () => ({ execute: mocks.deleteKategori }),
  // options resolvers — not used by main CRUD routes but composition module exports them
  resolveListKategoriOptionsUseCase: () => ({ execute: vi.fn() }),
  resolveListKategoriFilterOptionsUseCase: () => ({ execute: vi.fn() }),
}));

// Import route handlers AFTER mocks
import { GET as listKategori, POST as createKategori } from "@/app/api/v1/kategori/route";
import {
  GET as getKategori,
  PATCH as updateKategori,
  DELETE as deleteKategori,
} from "@/app/api/v1/kategori/[id]/route";

// ---------------------------------------------------------------------------
// Shared sessions
// ---------------------------------------------------------------------------

const superadminSession = {
  user: { id: "sa-1", role: "SUPERADMIN", bidangId: null, bidangSlug: null, inisial: "SA", name: "Super Admin" },
};

const pegawaiSession = {
  user: { id: "peg-1", role: "PEGAWAI", bidangId: "b-1", bidangSlug: "ipds", inisial: "PG", name: "Pegawai" },
};

// Entity-like mock — routes call .toJSON()
function kategoriMock(overrides: Record<string, unknown> = {}) {
  return {
    toJSON: () => ({
      id: "k-1",
      slug: "pengaduan-umum",
      label: "Pengaduan Umum",
      deskripsi: null,
      icon: null,
      aktif: true,
      bidangId: "b-1",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...overrides,
    }),
  };
}

function makeCtx(id: string) {
  return { params: Promise.resolve({ id }) };
}

function makeRequest(
  url: string,
  options: { method?: string; body?: unknown } = {},
) {
  const init: { method: string; body?: string; headers?: Record<string, string> } = {
    method: options.method ?? "GET",
  };
  if (options.body !== undefined) {
    init.body = JSON.stringify(options.body);
    init.headers = { "content-type": "application/json" };
  }
  return new NextRequest(url, init);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("kategori API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // GET /kategori — hanya perlu requireSession (semua peran login)
  // -------------------------------------------------------------------------

  it("GET /kategori — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/kategori");
    const res = await listKategori(req);
    expect(res.status).toBe(401);
  });

  it("GET /kategori — PEGAWAI (non-SUPERADMIN) → 200 (cukup login)", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    mocks.listKategori.mockResolvedValue(ok([kategoriMock()]));
    const req = makeRequest("http://localhost/api/v1/kategori");
    const res = await listKategori(req);
    expect(res.status).toBe(200);
  });

  it("GET /kategori — SUPERADMIN → 200", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.listKategori.mockResolvedValue(ok([kategoriMock()]));
    const req = makeRequest("http://localhost/api/v1/kategori");
    const res = await listKategori(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(1);
  });

  it("GET /kategori?bidangId=b-1&aktif=true&search=umum — params diteruskan ke use case", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.listKategori.mockResolvedValue(ok([]));
    const req = makeRequest("http://localhost/api/v1/kategori?bidangId=b-1&aktif=true&search=umum");
    const res = await listKategori(req);
    expect(res.status).toBe(200);
    expect(mocks.listKategori).toHaveBeenCalledWith({
      bidangId: "b-1",
      aktif: true,
      search: "umum",
    });
  });

  it("GET /kategori?aktif=false — aktif=false diteruskan", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    mocks.listKategori.mockResolvedValue(ok([]));
    const req = makeRequest("http://localhost/api/v1/kategori?aktif=false");
    await listKategori(req);
    expect(mocks.listKategori).toHaveBeenCalledWith(
      expect.objectContaining({ aktif: false }),
    );
  });

  // -------------------------------------------------------------------------
  // POST /kategori — butuh SUPERADMIN
  // -------------------------------------------------------------------------

  it("POST /kategori — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "Test", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(401);
  });

  it("POST /kategori — PEGAWAI → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "Test", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(403);
  });

  it("POST /kategori — slug 1 karakter (kurang dari min2) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "a", label: "Test", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(400);
  });

  it("POST /kategori — slug dengan karakter tidak valid (huruf kapital) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "Slug-Tidak-Valid", label: "Test", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(400);
  });

  it("POST /kategori — label kosong → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(400);
  });

  it("POST /kategori — bidangId kosong → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "Test", bidangId: "" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(400);
  });

  it("POST /kategori — valid → 201 dengan data kategori", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.createKategori.mockResolvedValue(ok(kategoriMock()));
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "pengaduan-umum", label: "Pengaduan Umum", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.slug).toBe("pengaduan-umum");
  });

  it("POST /kategori — use case NOT_FOUND (bidang) → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.createKategori.mockResolvedValue(
      err(new NotFoundError("Bidang penanggung jawab tidak ditemukan.")),
    );
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "Test", bidangId: "b-x" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(404);
  });

  it("POST /kategori — use case CONFLICT (slug duplikat) → 409", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.createKategori.mockResolvedValue(
      err(new ConflictError('Slug "test-slug" sudah dipakai.')),
    );
    const req = makeRequest("http://localhost/api/v1/kategori", {
      method: "POST",
      body: { slug: "test-slug", label: "Test", bidangId: "b-1" },
    });
    const res = await createKategori(req);
    expect(res.status).toBe(409);
  });

  // -------------------------------------------------------------------------
  // GET /kategori/[id]
  // -------------------------------------------------------------------------

  it("GET /kategori/[id] — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1");
    const res = await getKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(401);
  });

  it("GET /kategori/[id] — PEGAWAI → 200 (cukup login)", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    mocks.getKategori.mockResolvedValue(ok(kategoriMock()));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1");
    const res = await getKategori(req, makeCtx("k-1"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.id).toBe("k-1");
  });

  it("GET /kategori/[id] — tidak ditemukan → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.getKategori.mockResolvedValue(err(new NotFoundError("Kategori tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/kategori/k-x");
    const res = await getKategori(req, makeCtx("k-x"));
    expect(res.status).toBe(404);
  });

  // -------------------------------------------------------------------------
  // PATCH /kategori/[id]
  // -------------------------------------------------------------------------

  it("PATCH /kategori/[id] — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { label: "Baru" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(401);
  });

  it("PATCH /kategori/[id] — PEGAWAI → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { label: "Baru" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(403);
  });

  it("PATCH /kategori/[id] — valid → 200", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateKategori.mockResolvedValue(ok(kategoriMock({ label: "Label Baru" })));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { label: "Label Baru" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.label).toBe("Label Baru");
  });

  it("PATCH /kategori/[id] — toggle aktif=false → 200", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateKategori.mockResolvedValue(ok(kategoriMock({ aktif: false })));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { aktif: false },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.aktif).toBe(false);
  });

  it("PATCH /kategori/[id] — use case NOT_FOUND → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateKategori.mockResolvedValue(err(new NotFoundError("Kategori tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/kategori/k-x", {
      method: "PATCH",
      body: { label: "Baru" },
    });
    const res = await updateKategori(req, makeCtx("k-x"));
    expect(res.status).toBe(404);
  });

  it("PATCH /kategori/[id] — use case CONFLICT (slug duplikat) → 409", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateKategori.mockResolvedValue(err(new ConflictError('Slug "pengaduan" sudah dipakai.')));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { slug: "pengaduan" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(409);
  });

  it("PATCH /kategori/[id] — body tidak valid (slug 1 karakter) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { slug: "x" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(400);
  });

  it("PATCH /kategori/[id] — use case VALIDATION → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateKategori.mockResolvedValue(err(new ValidationError("Data tidak valid.")));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", {
      method: "PATCH",
      body: { label: "Valid" },
    });
    const res = await updateKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------------------
  // DELETE /kategori/[id]
  // -------------------------------------------------------------------------

  it("DELETE /kategori/[id] — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", { method: "DELETE" });
    const res = await deleteKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(401);
  });

  it("DELETE /kategori/[id] — PEGAWAI → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", { method: "DELETE" });
    const res = await deleteKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(403);
  });

  it("DELETE /kategori/[id] — sukses → 204 no content", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.deleteKategori.mockResolvedValue(ok(undefined));
    const req = makeRequest("http://localhost/api/v1/kategori/k-1", { method: "DELETE" });
    const res = await deleteKategori(req, makeCtx("k-1"));
    expect(res.status).toBe(204);
  });

  it("DELETE /kategori/[id] — tidak ditemukan → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.deleteKategori.mockResolvedValue(err(new NotFoundError("Kategori tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/kategori/k-x", { method: "DELETE" });
    const res = await deleteKategori(req, makeCtx("k-x"));
    expect(res.status).toBe(404);
  });
});
