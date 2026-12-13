import { describe, expect, it, beforeEach, vi } from "bun:test";
import { hoisted } from "./helpers/bun-compat";
import { NextRequest } from "next/server";

import { ok, err } from "@/shared-kernel/result";
import { NotFoundError, ConflictError, ValidationError } from "@/core/errors";

// ---------------------------------------------------------------------------
// hoisted() mocks — must be before any imports from the mocked modules
// ---------------------------------------------------------------------------

const mocks = hoisted(() => ({
  auth: vi.fn(),
  createUser: vi.fn(),
  getUser: vi.fn(),
  listUsers: vi.fn(),
  updateUser: vi.fn(),
  deactivateUser: vi.fn(),
}));

vi.mock("@/infrastructure/auth/auth", () => ({
  auth: mocks.auth,
}));

vi.mock("@/application/composition/users", () => ({
  resolveCreateUserUseCase: () => ({ execute: mocks.createUser }),
  resolveGetUserUseCase: () => ({ execute: mocks.getUser }),
  resolveListUsersUseCase: () => ({ execute: mocks.listUsers }),
  resolveUpdateUserUseCase: () => ({ execute: mocks.updateUser }),
  resolveDeactivateUserUseCase: () => ({ execute: mocks.deactivateUser }),
}));

// Import route handlers AFTER mocks
import { GET as listUsers, POST as createUser } from "@/app/api/v1/users/route";
import {
  GET as getUser,
  PATCH as updateUser,
  DELETE as deleteUser,
} from "@/app/api/v1/users/[id]/route";

// ---------------------------------------------------------------------------
// Shared sessions
// ---------------------------------------------------------------------------

const superadminSession = {
  user: { id: "sa-1", role: "SUPERADMIN", bidangId: null, bidangSlug: null, inisial: "SA", name: "Super Admin" },
};

const pegawaiSession = {
  user: { id: "peg-1", role: "PEGAWAI", bidangId: "b-1", bidangSlug: "ipds", inisial: "PG", name: "Pegawai" },
};

// Entity-like object — routes call .toJSON()
function userMock(overrides: Record<string, unknown> = {}) {
  return {
    toJSON: () => ({
      id: "u-1",
      nama: "Budi Santoso",
      nipBps: null,
      username: "budi",
      role: "PEGAWAI",
      inisial: null,
      unitKerja: null,
      aktif: true,
      bidangId: null,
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

describe("users API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // Auth guards
  // -------------------------------------------------------------------------

  it("GET /users — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/users");
    const res = await listUsers(req);
    expect(res.status).toBe(401);
  });

  it("GET /users — non-SUPERADMIN (PEGAWAI) → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/users");
    const res = await listUsers(req);
    expect(res.status).toBe(403);
  });

  it("POST /users — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: { nama: "Ana", username: "ana", password: "12345678", role: "PEGAWAI" },
    });
    const res = await createUser(req);
    expect(res.status).toBe(401);
  });

  it("POST /users — non-SUPERADMIN → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: { nama: "Ana", username: "ana", password: "12345678", role: "PEGAWAI" },
    });
    const res = await createUser(req);
    expect(res.status).toBe(403);
  });

  it("GET /users/[id] — tanpa sesi → 401", async () => {
    mocks.auth.mockResolvedValue(null);
    const req = makeRequest("http://localhost/api/v1/users/u-1");
    const res = await getUser(req, makeCtx("u-1"));
    expect(res.status).toBe(401);
  });

  it("PATCH /users/[id] — non-SUPERADMIN → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/users/u-1", {
      method: "PATCH",
      body: { nama: "Candra" },
    });
    const res = await updateUser(req, makeCtx("u-1"));
    expect(res.status).toBe(403);
  });

  it("DELETE /users/[id] — non-SUPERADMIN → 403", async () => {
    mocks.auth.mockResolvedValue(pegawaiSession);
    const req = makeRequest("http://localhost/api/v1/users/u-1", { method: "DELETE" });
    const res = await deleteUser(req, makeCtx("u-1"));
    expect(res.status).toBe(403);
  });

  // -------------------------------------------------------------------------
  // POST /users — body validation
  // -------------------------------------------------------------------------

  it("POST /users — password 5 karakter (kurang dari min8) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: { nama: "Ana", username: "ana", password: "short", role: "PEGAWAI" },
    });
    const res = await createUser(req);
    expect(res.status).toBe(400);
  });

  it("POST /users — username tidak valid (karakter @) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: { nama: "Ana", username: "ana@test", password: "12345678", role: "PEGAWAI" },
    });
    const res = await createUser(req);
    expect(res.status).toBe(400);
  });

  it("POST /users — nama kosong → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: { nama: "", username: "ana", password: "12345678", role: "PEGAWAI" },
    });
    const res = await createUser(req);
    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------------------
  // POST /users — happy path 201
  // -------------------------------------------------------------------------

  it("POST /users — valid → 201 dengan data pengguna", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.createUser.mockResolvedValue(ok(userMock()));
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: {
        nama: "Budi Santoso",
        username: "budi",
        password: "rahasia123",
        roles: ["PEGAWAI"],
        nipBps: "12345",
        nip: "1234567890123456",
        nomorWa: "081234567890",
        jenisKelamin: "LAKI_LAKI",
      },
    });
    const res = await createUser(req);
    const body = await res.json();
    expect(res.status).toBe(201);
    expect(body.data.username).toBe("budi");
  });

  // -------------------------------------------------------------------------
  // GET /users — happy path 200 + query forwarding
  // -------------------------------------------------------------------------

  it("GET /users — SUPERADMIN → 200 dengan array data", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.listUsers.mockResolvedValue(ok([userMock(), userMock({ id: "u-2", username: "ana" })]));
    const req = makeRequest("http://localhost/api/v1/users");
    const res = await listUsers(req);
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data).toHaveLength(2);
  });

  it("GET /users?role=ADMIN&aktif=true — params diteruskan ke use case", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.listUsers.mockResolvedValue(ok([]));
    const req = makeRequest("http://localhost/api/v1/users?role=ADMIN&aktif=true&bidangId=b-1&search=budi");
    const res = await listUsers(req);
    expect(res.status).toBe(200);
    expect(mocks.listUsers).toHaveBeenCalledWith({
      role: "ADMIN",
      bidangId: "b-1",
      aktif: true,
      search: "budi",
    });
  });

  it("GET /users?aktif=false — aktif=false diteruskan", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.listUsers.mockResolvedValue(ok([]));
    const req = makeRequest("http://localhost/api/v1/users?aktif=false");
    await listUsers(req);
    expect(mocks.listUsers).toHaveBeenCalledWith(expect.objectContaining({ aktif: false }));
  });

  // -------------------------------------------------------------------------
  // GET /users/[id]
  // -------------------------------------------------------------------------

  it("GET /users/[id] — pengguna ditemukan → 200", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.getUser.mockResolvedValue(ok(userMock()));
    const req = makeRequest("http://localhost/api/v1/users/u-1");
    const res = await getUser(req, makeCtx("u-1"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.id).toBe("u-1");
  });

  it("GET /users/[id] — tidak ditemukan → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.getUser.mockResolvedValue(err(new NotFoundError("Pengguna tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/users/u-x");
    const res = await getUser(req, makeCtx("u-x"));
    expect(res.status).toBe(404);
  });

  // -------------------------------------------------------------------------
  // PATCH /users/[id]
  // -------------------------------------------------------------------------

  it("PATCH /users/[id] — valid → 200 dengan aktor user.id", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateUser.mockResolvedValue(ok(userMock({ nama: "Candra Dewi" })));
    const req = makeRequest("http://localhost/api/v1/users/u-1", {
      method: "PATCH",
      body: { nama: "Candra Dewi" },
    });
    const res = await updateUser(req, makeCtx("u-1"));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.nama).toBe("Candra Dewi");
    // aktor (actorId) diteruskan — argumen ke-3 adalah user.id sesi
    expect(mocks.updateUser).toHaveBeenCalledWith("u-1", expect.any(Object), "sa-1");
  });

  it("PATCH /users/[id] — use case NOT_FOUND → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateUser.mockResolvedValue(err(new NotFoundError("Pengguna tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/users/u-x", {
      method: "PATCH",
      body: { nama: "Test" },
    });
    const res = await updateUser(req, makeCtx("u-x"));
    expect(res.status).toBe(404);
  });

  it("PATCH /users/[id] — use case VALIDATION → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.updateUser.mockResolvedValue(err(new ValidationError("Tidak dapat menurunkan peran.")));
    const req = makeRequest("http://localhost/api/v1/users/sa-1", {
      method: "PATCH",
      body: { role: "PEGAWAI" },
    });
    const res = await updateUser(req, makeCtx("sa-1"));
    expect(res.status).toBe(400);
  });

  it("PATCH /users/[id] — body tidak valid (nama kosong) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/users/u-1", {
      method: "PATCH",
      body: { nama: "" },
    });
    const res = await updateUser(req, makeCtx("u-1"));
    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------------------
  // DELETE /users/[id]
  // -------------------------------------------------------------------------

  it("DELETE /users/[id] — sukses → 204 no content", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.deactivateUser.mockResolvedValue(ok(userMock({ aktif: false })));
    const req = makeRequest("http://localhost/api/v1/users/u-1", { method: "DELETE" });
    const res = await deleteUser(req, makeCtx("u-1"));
    expect(res.status).toBe(204);
    // aktor diteruskan sebagai argumen ke-2
    expect(mocks.deactivateUser).toHaveBeenCalledWith("u-1", "sa-1");
  });

  it("DELETE /users/[id] — tidak ditemukan → 404", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.deactivateUser.mockResolvedValue(err(new NotFoundError("Pengguna tidak ditemukan.")));
    const req = makeRequest("http://localhost/api/v1/users/u-x", { method: "DELETE" });
    const res = await deleteUser(req, makeCtx("u-x"));
    expect(res.status).toBe(404);
  });

  it("DELETE /users/[id] — VALIDATION (self/last SA) → 400", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.deactivateUser.mockResolvedValue(
      err(new ValidationError("Minimal harus ada satu Super Admin aktif.")),
    );
    const req = makeRequest("http://localhost/api/v1/users/sa-1", { method: "DELETE" });
    const res = await deleteUser(req, makeCtx("sa-1"));
    expect(res.status).toBe(400);
  });

  // -------------------------------------------------------------------------
  // Error code mapping
  // -------------------------------------------------------------------------

  it("use case CONFLICT → 409", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    mocks.createUser.mockResolvedValue(err(new ConflictError("Username sudah dipakai.")));
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: {
        nama: "Budi",
        username: "budi",
        password: "12345678",
        roles: ["PEGAWAI"],
        nipBps: "12345",
        nip: "1234567890123456",
        nomorWa: "081234567890",
        jenisKelamin: "LAKI_LAKI",
      },
    });
    const res = await createUser(req);
    expect(res.status).toBe(409);
  });

  it("POST /users — jenisKelamin diomit → 400 (wajib saat create)", async () => {
    mocks.auth.mockResolvedValue(superadminSession);
    const req = makeRequest("http://localhost/api/v1/users", {
      method: "POST",
      body: {
        nama: "Budi",
        username: "budi",
        password: "12345678",
        roles: ["PEGAWAI"],
        nipBps: "12345",
        nip: "1234567890123456",
        nomorWa: "081234567890",
      },
    });
    const res = await createUser(req);
    expect(res.status).toBe(400);
    expect(mocks.createUser).not.toHaveBeenCalled();
  });
});
