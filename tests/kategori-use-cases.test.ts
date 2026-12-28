import { describe, it, expect } from "bun:test";

import type { Bidang } from "@/core/entities/Bidang";
import { Kategori } from "@/core/entities/Kategori";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type {
  CreateKategoriDTO,
  IKategoriRepository,
  KategoriFilter,
  UpdateKategoriDTO,
} from "@/core/repositories/IKategoriRepository";
import { CreateKategori } from "@/core/use-cases/kategori/CreateKategori";
import { DeleteKategori } from "@/core/use-cases/kategori/DeleteKategori";
import { GetKategori } from "@/core/use-cases/kategori/GetKategori";
import { ListKategori } from "@/core/use-cases/kategori/ListKategori";
import { UpdateKategori } from "@/core/use-cases/kategori/UpdateKategori";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeKategori(overrides: Partial<Parameters<typeof Kategori.create>[0]> = {}): Kategori {
  return Kategori.create({
    id: "k-1",
    slug: "pengaduan-umum",
    label: "Pengaduan Umum",
    deskripsi: null,
    icon: null,
    aktif: true,
    slaJam: null,
    bidangId: "b-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  });
}

// ---------------------------------------------------------------------------
// Repo mocks
// ---------------------------------------------------------------------------

type KategoriRepoOpts = {
  found?: Kategori | null;
  foundBySlug?: Kategori | null;
  listReturn?: Kategori[];
};

function makeKategoriRepo(opts: KategoriRepoOpts = {}): IKategoriRepository {
  const found = opts.found !== undefined ? opts.found : makeKategori();
  return {
    create: async (data: CreateKategoriDTO) =>
      makeKategori({ ...data, id: "k-new" }),
    findById: async () => found ?? null,
    findBySlug: async () => opts.foundBySlug ?? null,
    list: async () => opts.listReturn ?? [],
    update: async (_id: string, data: UpdateKategoriDTO) => {
      if (!found) throw new Error("not found in mock");
      return found.update(data);
    },
    delete: async () => {},
    listOptions: async () => [],
    listFilterOptions: async () => [],
  };
}

function makeBidangRepo(bidangExists = true): IBidangRepository {
  return {
    create: async () => { throw new Error("unused"); },
    findById: async () => (bidangExists ? ({} as Bidang) : null),
    findBySlug: async () => null,
    list: async () => [],
    update: async () => { throw new Error("unused"); },
    delete: async () => { throw new Error("unused"); },
  };
}

// ---------------------------------------------------------------------------
// CreateKategori
// ---------------------------------------------------------------------------

describe("CreateKategori", () => {
  it("bidang tidak ditemukan → NOT_FOUND", async () => {
    const uc = new CreateKategori(makeKategoriRepo(), makeBidangRepo(false));
    const res = await uc.execute({ slug: "test-slug", label: "Test", bidangId: "b-x" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("slug sudah dipakai → CONFLICT", async () => {
    const existing = makeKategori({ slug: "pengaduan-umum" });
    const uc = new CreateKategori(
      makeKategoriRepo({ foundBySlug: existing }),
      makeBidangRepo(true),
    );
    const res = await uc.execute({ slug: "pengaduan-umum", label: "Test", bidangId: "b-1" });
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });

  it("slug baru + bidang valid → ok", async () => {
    const uc = new CreateKategori(
      makeKategoriRepo({ foundBySlug: null }),
      makeBidangRepo(true),
    );
    const res = await uc.execute({ slug: "baru", label: "Kategori Baru", bidangId: "b-1" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.slug).toBe("baru");
    expect(res.value.label).toBe("Kategori Baru");
  });
});

// ---------------------------------------------------------------------------
// UpdateKategori
// ---------------------------------------------------------------------------

describe("UpdateKategori", () => {
  it("kategori tidak ditemukan → NOT_FOUND", async () => {
    const uc = new UpdateKategori(makeKategoriRepo({ found: null }), makeBidangRepo());
    const res = await uc.execute("k-x", { label: "Baru" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("ganti bidangId ke bidang yang tidak ada → NOT_FOUND", async () => {
    const uc = new UpdateKategori(makeKategoriRepo(), makeBidangRepo(false));
    const res = await uc.execute("k-1", { bidangId: "b-x" });
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("ganti slug ke slug yang sudah dipakai → CONFLICT", async () => {
    const clashKategori = makeKategori({ id: "k-2", slug: "slug-lain" });
    const uc = new UpdateKategori(
      makeKategoriRepo({ foundBySlug: clashKategori }),
      makeBidangRepo(),
    );
    const res = await uc.execute("k-1", { slug: "slug-lain" });
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });

  it("patch slug sama (tidak berubah) → tidak cek konflik → ok", async () => {
    // Saat slug tidak berubah, use case tidak panggil findBySlug
    const current = makeKategori({ id: "k-1", slug: "pengaduan-umum" });
    const uc = new UpdateKategori(
      makeKategoriRepo({ found: current, foundBySlug: current }),
      makeBidangRepo(),
    );
    // slug sama persis → kondisi `data.slug !== current.slug` false → tidak cek conflict
    const res = await uc.execute("k-1", { slug: "pengaduan-umum", label: "Label Baru" });
    expect(isOk(res)).toBe(true);
  });

  it("ganti bidangId yang valid → ok", async () => {
    const current = makeKategori({ id: "k-1", bidangId: "b-1" });
    const uc = new UpdateKategori(
      makeKategoriRepo({ found: current }),
      makeBidangRepo(true),
    );
    const res = await uc.execute("k-1", { bidangId: "b-2" });
    expect(isOk(res)).toBe(true);
  });

  it("happy path patch label → ok", async () => {
    const uc = new UpdateKategori(makeKategoriRepo(), makeBidangRepo());
    const res = await uc.execute("k-1", { label: "Label Baru" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.label).toBe("Label Baru");
  });

  it("toggle aktif menjadi false → ok", async () => {
    const uc = new UpdateKategori(makeKategoriRepo(), makeBidangRepo());
    const res = await uc.execute("k-1", { aktif: false });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.aktif).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// DeleteKategori
// ---------------------------------------------------------------------------

describe("DeleteKategori", () => {
  it("kategori tidak ditemukan → NOT_FOUND", async () => {
    const uc = new DeleteKategori(makeKategoriRepo({ found: null }));
    const res = await uc.execute("k-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("happy path → ok (void) dan repo.delete dipanggil", async () => {
    let deletedId = "";
    const repo: IKategoriRepository = {
      ...makeKategoriRepo(),
      delete: async (id: string) => {
        deletedId = id;
      },
    };
    const uc = new DeleteKategori(repo);
    const res = await uc.execute("k-1");
    expect(isOk(res)).toBe(true);
    expect(deletedId).toBe("k-1");
  });
});

// ---------------------------------------------------------------------------
// GetKategori
// ---------------------------------------------------------------------------

describe("GetKategori", () => {
  it("kategori tidak ditemukan → NOT_FOUND", async () => {
    const uc = new GetKategori(makeKategoriRepo({ found: null }));
    const res = await uc.execute("k-x");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });

  it("kategori ditemukan → ok dengan data kategori", async () => {
    const kat = makeKategori({ id: "k-1", slug: "pengaduan-umum" });
    const uc = new GetKategori(makeKategoriRepo({ found: kat }));
    const res = await uc.execute("k-1");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.id).toBe("k-1");
    expect(res.value.slug).toBe("pengaduan-umum");
  });
});

// ---------------------------------------------------------------------------
// ListKategori
// ---------------------------------------------------------------------------

describe("ListKategori", () => {
  it("selalu ok (tanpa filter)", async () => {
    const uc = new ListKategori(makeKategoriRepo({ listReturn: [] }));
    const res = await uc.execute();
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual([]);
  });

  it("meneruskan filter ke repo", async () => {
    let capturedFilter = undefined as KategoriFilter | undefined;
    const repo: IKategoriRepository = {
      ...makeKategoriRepo(),
      list: async (filter) => {
        capturedFilter = filter;
        return [];
      },
    };
    const uc = new ListKategori(repo);
    await uc.execute({ bidangId: "b-1", aktif: true });
    expect(capturedFilter).toEqual({ bidangId: "b-1", aktif: true });
  });

  it("mengembalikan daftar kategori yang ada", async () => {
    const kategoriList = [
      makeKategori({ id: "k-1" }),
      makeKategori({ id: "k-2", slug: "saran-umum", label: "Saran Umum" }),
    ];
    const uc = new ListKategori(makeKategoriRepo({ listReturn: kategoriList }));
    const res = await uc.execute();
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toHaveLength(2);
  });
});
