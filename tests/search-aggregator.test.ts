import { describe, expect, it, vi } from "bun:test";

import type { Actor } from "@/core/auth/Actor";
import { ok, err } from "@/shared-kernel/result";
import { NotFoundError } from "@/core/errors";
import { SearchAggregator } from "@/core/use-cases/search/SearchAggregator";
import { assertOk } from "./helpers/assert-result";

function actor(overrides: Partial<Actor> = {}): Actor {
  return { id: "u1", role: "PEGAWAI", bidangId: null, ...overrides };
}

const ticketRows = [
  {
    id: "t1",
    kode: "TKT-2026-0001",
    judul: "VPN error",
    status: "BARU" as const,
    prioritas: "SEDANG" as const,
    updatedAt: "2026-01-01T00:00:00.000Z",
    rating: null,
    kategori: { slug: "ti", label: "TI", icon: null, bidangColor: "0 0% 0%" },
    assignee: null,
  },
];

const aspirasiRows = [
  {
    id: "a1",
    kode: "ASP-2026-0001",
    judul: "Dispenser air lantai 2",
    lokasi: "Lantai 2",
    voteCount: 3,
    commentCount: 1,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    pelapor: { nama: "Pegawai A", inisial: "PA" },
  },
];

function makeAggregator(overrides: {
  listMyTickets?: { execute: ReturnType<typeof vi.fn> };
  listInbox?: { execute: ReturnType<typeof vi.fn> };
  listAspirasi?: { execute: ReturnType<typeof vi.fn> };
  listKbArticles?: { execute: ReturnType<typeof vi.fn> };
} = {}) {
  const listMyTickets = overrides.listMyTickets ?? { execute: vi.fn() };
  const listInbox = overrides.listInbox ?? { execute: vi.fn() };
  const listAspirasi = overrides.listAspirasi ?? { execute: vi.fn() };
  const listKbArticles = overrides.listKbArticles ?? { execute: vi.fn() };
  return {
    listMyTickets,
    listInbox,
    listAspirasi,
    listKbArticles,
    agg: new SearchAggregator(listMyTickets as never, listInbox as never, listAspirasi as never, listKbArticles as never),
  };
}

describe("SearchAggregator", () => {
  it("q kosong → hasil kosong tanpa memanggil modul manapun", async () => {
    const { agg, listMyTickets, listInbox, listAspirasi, listKbArticles } = makeAggregator();
    const result = await agg.execute(actor(), "   ");
    expect(result.ok).toBe(true);
    assertOk(result);
    expect(result.value).toEqual({ tiket: [], aspirasi: [], kb: [] });
    expect(listMyTickets.execute).not.toHaveBeenCalled();
    expect(listInbox.execute).not.toHaveBeenCalled();
    expect(listAspirasi.execute).not.toHaveBeenCalled();
    expect(listKbArticles.execute).not.toHaveBeenCalled();
  });

  it("PEGAWAI tanpa bidang memakai ListMyTickets, bukan ListInbox", async () => {
    const listMyTickets = { execute: vi.fn().mockResolvedValue(ok(ticketRows)) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: aspirasiRows, total: 1, page: 1, pageSize: 5, totalPages: 1 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listMyTickets, listAspirasi, listKbArticles });

    const result = await agg.execute(actor(), "vpn");
    expect(result.ok).toBe(true);
    assertOk(result);
    expect(result.value.tiket).toHaveLength(1);
    expect(result.value.tiket[0]).toMatchObject({ kind: "tiket", kode: "TKT-2026-0001", href: "/tiket/TKT-2026-0001" });
    expect(result.value.aspirasi[0]).toMatchObject({ kind: "aspirasi", href: "/forum/ASP-2026-0001" });
    expect(listMyTickets.execute).toHaveBeenCalledWith("u1", { search: "vpn" });
  });

  it("Actor dengan canAccessInbox (ADMIN+bidang) memakai ListInbox", async () => {
    const listInbox = { execute: vi.fn().mockResolvedValue(ok({ items: ticketRows, total: 1, page: 1, pageSize: 5, totalPages: 1 })) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listInbox, listAspirasi, listKbArticles });

    const admin = actor({ id: "admin-1", role: "ADMIN", bidangId: "b1" });
    const result = await agg.execute(admin, "vpn", 5);
    expect(result.ok).toBe(true);
    expect(listInbox.execute).toHaveBeenCalledWith(admin, { search: "vpn", pageSize: 5 });
  });

  it("clamp limit ke rentang [1,20]", async () => {
    const listMyTickets = { execute: vi.fn().mockResolvedValue(ok([])) };
    const listInbox = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 99, totalPages: 0 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listMyTickets, listInbox, listAspirasi, listKbArticles });

    const admin = actor({ role: "SUPERADMIN" });
    await agg.execute(admin, "x", 999);
    expect(listInbox.execute).toHaveBeenCalledWith(admin, { search: "x", pageSize: 20 });
  });

  it("isolasi kegagalan: satu modul reject → modul lain tetap dapat hasil", async () => {
    const listMyTickets = {
      execute: vi.fn().mockResolvedValue(err(new NotFoundError("db hilang"))),
    };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: aspirasiRows, total: 1, page: 1, pageSize: 5, totalPages: 1 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listMyTickets, listAspirasi, listKbArticles });

    const result = await agg.execute(actor(), "vpn");
    expect(result.ok).toBe(true);
    assertOk(result);
    expect(result.value.tiket).toEqual([]);
    expect(result.value.aspirasi).toHaveLength(1);
  });

  it("isolasi kegagalan: satu modul throw (rejected) → tetap ok dengan hasil modul lain", async () => {
    const listMyTickets = { execute: vi.fn().mockRejectedValue(new Error("connection refused")) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listMyTickets, listAspirasi, listKbArticles });

    const result = await agg.execute(actor(), "vpn");
    expect(result.ok).toBe(true);
  });

  it("REGRESSION zero-knowledge: aggregator tidak mengakses anon-feedback (tidak ada dependency anon-feedback)", async () => {
    // SearchAggregator hanya menerima 4 use-case: ListMyTickets, ListInbox,
    // ListAspirasi, ListKbArticles. Tidak ada jalur ke anon-feedback. Test ini
    // mensimulasikan kondisi ideal (semua kosong) dan menegaskan shape hasil
    // tidak pernah membawa data anon.
    const { agg } = makeAggregator({
      listMyTickets: { execute: vi.fn().mockResolvedValue(ok([])) },
      listAspirasi: { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) },
      listKbArticles: { execute: vi.fn().mockResolvedValue(ok([])) },
    });
    const result = await agg.execute(actor(), "dispenser");
    expect(result.ok).toBe(true);
    assertOk(result);
    expect(result.value).toEqual({ tiket: [], aspirasi: [], kb: [] });
    // Tidak ada field anon / feedback / pelapor anon di DTO.
    expect(JSON.stringify(result.value)).not.toMatch(/anon|kritikSaran|feedback/i);
  });

  it("hasil KB mengarah ke tab bahan dengan highlight, bukan /kb/<id> yang tidak ada route-nya", async () => {
    const kbRows = [
      {
        toJSON: () => ({
          id: "kb1",
          pertanyaan: "Cara reset password?",
          jawaban: "Hubungi admin.",
          tag: "akun",
          populer: false,
          kategoriId: "kat1",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        }),
      },
    ];
    const listMyTickets = { execute: vi.fn().mockResolvedValue(ok([])) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok(kbRows)) };
    const { agg } = makeAggregator({ listMyTickets, listAspirasi, listKbArticles });

    const result = await agg.execute(actor(), "password");
    expect(result.ok).toBe(true);
    assertOk(result);
    expect(result.value.kb[0]).toMatchObject({
      kind: "kb",
      href: "/kb?tab=bahan&highlight=kb1",
    });
  });

  it("data minimization: SearchHit hanya berisi kind/judul/kode/sub/href", async () => {
    const listMyTickets = { execute: vi.fn().mockResolvedValue(ok(ticketRows)) };
    const listAspirasi = { execute: vi.fn().mockResolvedValue(ok({ items: [], total: 0, page: 1, pageSize: 5, totalPages: 0 })) };
    const listKbArticles = { execute: vi.fn().mockResolvedValue(ok([])) };
    const { agg } = makeAggregator({ listMyTickets, listAspirasi, listKbArticles });

    const result = await agg.execute(actor(), "vpn");
    assertOk(result);
    const hit = result.value.tiket[0];
    expect(hit).toBeDefined();
    expect(Object.keys(hit!).sort()).toEqual(["href", "judul", "kind", "kode", "sub"].sort());
  });
});
