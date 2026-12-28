import { beforeEach, describe, expect, it, mock } from "bun:test";
import type { NextRequest } from "next/server";

/**
 * Regresi GHSA-8fpg-xm3f-6cx3 (issue #33): saat konfigurasi Auth.js galat,
 * `auth()` / `req.auth` dapat berisi objek galat yang tidak punya `user`.
 * Pemeriksaan yang hanya melihat keberadaan objek akan meloloskan semua orang,
 * jadi setiap guard wajib memeriksa `.user`.
 */

const SESI_TANPA_USER = {
  "objek galat konfigurasi": {
    message: "There was a problem with the server configuration. Check the server logs for more information.",
  },
  "objek galat dengan expires": {
    error: "Configuration",
    expires: "2099-01-01T00:00:00.000Z",
  },
  "sesi pengguna nonaktif (user undefined)": {
    expires: "2099-01-01T00:00:00.000Z",
    user: undefined,
  },
} as const;

const SESI_PEGAWAI = {
  expires: "2099-01-01T00:00:00.000Z",
  user: {
    id: "pegawai-1",
    role: "PEGAWAI",
    roles: ["PEGAWAI"],
    mustChangePassword: false,
    bidangId: null,
    bidangSlug: null,
    inisial: "PG",
    name: "Pegawai",
  },
};

class RedirectSignal extends Error {
  constructor(public readonly url: string) {
    super(`redirect:${url}`);
  }
}

const mocks = {
  auth: mock(),
  redirect: mock((url: string) => {
    throw new RedirectSignal(url);
  }),
};

mock.module("@/infrastructure/auth/auth", () => ({ auth: mocks.auth }));
mock.module("next/navigation", () => ({ redirect: mocks.redirect }));

// Proxy membuat instance NextAuth sendiri. Ganti dengan pembungkus yang
// meneruskan handler apa adanya supaya `req.auth` bisa diatur per kasus.
mock.module("next-auth", () => ({
  default: () => ({ auth: (handler: (req: NextRequest) => Response) => handler }),
}));

const { requireSession } = await import("@/interface-adapters/http/guard");
const { mapErrorToHttp } = await import("@/interface-adapters/http/map-error-to-http");
const { getCurrentUser, requireUser } = await import("@/application/auth/session");
const { default: proxy } = (await import("@/proxy")) as unknown as {
  default: (req: NextRequest) => Response;
};

function permintaan(path: string, sesi: unknown): NextRequest {
  const nextUrl = new URL(path, "http://localhost:3003");
  return { nextUrl, method: "GET", auth: sesi } as unknown as NextRequest;
}

describe("guard sesi menolak objek sesi tanpa user", () => {
  beforeEach(() => {
    mock.clearAllMocks();
  });

  for (const [nama, sesi] of Object.entries(SESI_TANPA_USER)) {
    it(`requireSession() menjawab 401 untuk ${nama}`, async () => {
      mocks.auth.mockResolvedValue(sesi);

      const galat = await requireSession().catch((e: unknown) => e);

      expect(galat).toBeInstanceOf(Error);
      expect((galat as Error).name).toBe("AuthenticationError");
      expect(mapErrorToHttp(galat).status).toBe(401);
    });

    it(`requireUser() mengarahkan ke /login untuk ${nama}`, async () => {
      mocks.auth.mockResolvedValue(sesi);

      expect(await getCurrentUser()).toBeNull();
      await expect(requireUser()).rejects.toThrow("redirect:/login");
      expect(mocks.redirect).toHaveBeenCalledWith("/login");
    });

    it(`proxy mengarahkan halaman terlindungi ke /login untuk ${nama}`, () => {
      const res = proxy(permintaan("/tiket", sesi));

      expect(res.status).toBe(307);
      const lokasi = new URL(res.headers.get("location") ?? "");
      expect(lokasi.pathname).toBe("/login");
      expect(lokasi.searchParams.get("next")).toBe("/tiket");
    });

    it(`proxy menjawab 401 untuk API terlindungi pada ${nama}`, async () => {
      const res = proxy(permintaan("/api/v1/tickets", sesi));

      expect(res.status).toBe(401);
      expect(await res.json()).toEqual({
        error: { code: "AUTHENTICATION", message: "Tidak terautentikasi." },
      });
    });

    it(`proxy tetap menampilkan halaman depan untuk ${nama}`, () => {
      const res = proxy(permintaan("/", sesi));

      expect(res.headers.get("location")).toBeNull();
      expect(res.headers.get("x-middleware-next")).toBe("1");
    });
  }

  it("requireSession() tetap meloloskan sesi yang punya user", async () => {
    mocks.auth.mockResolvedValue(SESI_PEGAWAI);

    await expect(requireSession()).resolves.toMatchObject({ id: "pegawai-1", role: "PEGAWAI" });
  });

  it("proxy tetap meloloskan sesi yang punya user", () => {
    const res = proxy(permintaan("/tiket", SESI_PEGAWAI));

    expect(res.headers.get("location")).toBeNull();
    expect(res.headers.get("x-middleware-next")).toBe("1");
  });
});
