import { describe, expect, it } from "bun:test";

import { Ticket } from "@/core/entities/Ticket";
import { Kategori } from "@/core/entities/Kategori";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import type { CreateTicketDTO, ITicketRepository } from "@/core/repositories/ITicketRepository";
import { CreateTicket } from "@/core/use-cases/tickets/CreateTicket";
import { isOk, isErr } from "@/shared-kernel/result";

function makeKategori(overrides: Partial<ReturnType<Kategori["toJSON"]>> = {}) {
  return Kategori.create({
    id: "kat-1",
    slug: "jaringan",
    label: "Jaringan",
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

class FakeKategoriRepo implements Pick<IKategoriRepository, "findBySlug"> {
  bySlug = new Map<string, Kategori>();
  async findBySlug(slug: string) {
    return this.bySlug.get(slug) ?? null;
  }
}

class FakeTicketRepo implements Pick<ITicketRepository, "create"> {
  created: CreateTicketDTO[] = [];
  async create(data: CreateTicketDTO) {
    this.created.push(data);
    return Ticket.create({
      id: "t-1",
      kode: "TKT-2026-0001",
      judul: data.judul,
      deskripsi: data.deskripsi,
      status: "BARU",
      prioritas: data.prioritas,
      lokasi: data.lokasi,
      rating: null,
      ulasan: null,
      views: 0,
      pelaporId: data.pelaporId,
      assigneeId: null,
      kategoriId: data.kategoriId,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
  }
}

describe("CreateTicket", () => {
  it("membuat tiket bila kategori aktif ditemukan", async () => {
    const katRepo = new FakeKategoriRepo();
    katRepo.bySlug.set("jaringan", makeKategori());
    const ticketRepo = new FakeTicketRepo();
    const res = await new CreateTicket(
      ticketRepo as unknown as ITicketRepository,
      katRepo as unknown as IKategoriRepository,
    ).execute({
      judul: "Wifi mati",
      deskripsi: "Lantai 2 tidak ada sinyal",
      kategoriSlug: "jaringan",
      prioritas: "SEDANG",
      pelaporId: "u-1",
    });
    expect(isOk(res)).toBe(true);
    expect(ticketRepo.created[0]?.kategoriId).toBe("kat-1");
  });

  it("kategori tidak ada atau nonaktif → VALIDATION", async () => {
    const katRepo = new FakeKategoriRepo();
    katRepo.bySlug.set("mati", makeKategori({ slug: "mati", aktif: false }));
    const res = await new CreateTicket(
      { create: async () => {
        throw new Error("should not create");
      } } as unknown as ITicketRepository,
      katRepo as unknown as IKategoriRepository,
    ).execute({
      judul: "Wifi mati",
      deskripsi: "Lantai 2 tidak ada sinyal",
      kategoriSlug: "mati",
      prioritas: "SEDANG",
      pelaporId: "u-1",
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });
  it("mencatat tenggat dari SLA kategori, dan null bila kategori tanpa SLA", async () => {
    const katRepo = new FakeKategoriRepo();
    katRepo.bySlug.set("jaringan", makeKategori({ slaJam: 24 }));
    katRepo.bySlug.set("umum", makeKategori({ id: "kat-2", slug: "umum" }));
    const ticketRepo = new FakeTicketRepo();
    const now = new Date("2026-12-28T01:00:00.000Z");
    const uc = new CreateTicket(
      ticketRepo as unknown as ITicketRepository,
      katRepo as unknown as IKategoriRepository,
      () => now,
    );
    const input = {
      judul: "Wifi mati",
      deskripsi: "Lantai 2 tidak ada sinyal",
      prioritas: "SEDANG" as const,
      pelaporId: "u-1",
    };
    await uc.execute({ ...input, kategoriSlug: "jaringan" });
    await uc.execute({ ...input, kategoriSlug: "umum" });
    expect(ticketRepo.created[0]?.tenggatAt?.toISOString()).toBe("2026-12-29T01:00:00.000Z");
    expect(ticketRepo.created[1]?.tenggatAt).toBeNull();
  });
});
