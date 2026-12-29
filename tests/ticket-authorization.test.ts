import { describe, it, expect } from "bun:test";

import type { Actor } from "@/core/auth/Actor";
import {
  canAccessInbox,
  canAssignTicket,
  canDeleteTicket,
  canEditTicket,
  canHandleTicket,
  canViewTicket,
  inboxScopeFor,
} from "@/core/services/tickets/ticket-authorization";
import type { TicketDetailDTO } from "@/core/repositories/ITicketRepository";
import type { Role } from "@/core/entities/enums";

function actor(overrides: Partial<Actor> = {}): Actor {
  return { id: "u-1", role: "PEGAWAI", bidangId: null, ...overrides };
}

describe("ticket authorization rules", () => {
  describe("canHandleTicket", () => {
    it("SUPERADMIN dapat menangani tiket bidang mana pun", () => {
      expect(canHandleTicket(actor({ role: "SUPERADMIN" }), { bidangId: "b-9" })).toBe(true);
    });

    it("ADMIN hanya menangani tiket di bidangnya", () => {
      const admin = actor({ role: "ADMIN", bidangId: "b-1" });
      expect(canHandleTicket(admin, { bidangId: "b-1" })).toBe(true);
      expect(canHandleTicket(admin, { bidangId: "b-2" })).toBe(false);
    });

    it("PEGAWAI bidang cocok menangani; tanpa bidang ditolak", () => {
      expect(canHandleTicket(actor({ role: "PEGAWAI", bidangId: "b-1" }), { bidangId: "b-1" })).toBe(true);
      expect(canHandleTicket(actor({ role: "PEGAWAI", bidangId: "b-2" }), { bidangId: "b-1" })).toBe(false);
      expect(canHandleTicket(actor({ role: "PEGAWAI", bidangId: null }), { bidangId: "b-1" })).toBe(false);
    });

    it("PIMPINAN tidak boleh menangani", () => {
      expect(canHandleTicket(actor({ role: "PIMPINAN" }), { bidangId: "b-1" })).toBe(false);
    });
  });

  describe("canAssignTicket (delegasi)", () => {
    it("SUPERADMIN & ADMIN bidang boleh; PEGAWAI tidak boleh mendelegasikan", () => {
      expect(canAssignTicket(actor({ role: "SUPERADMIN" }), { bidangId: "b-9" })).toBe(true);
      expect(canAssignTicket(actor({ role: "ADMIN", bidangId: "b-1" }), { bidangId: "b-1" })).toBe(true);
      expect(canAssignTicket(actor({ role: "ADMIN", bidangId: "b-2" }), { bidangId: "b-1" })).toBe(false);
      expect(canAssignTicket(actor({ role: "PEGAWAI", bidangId: "b-1" }), { bidangId: "b-1" })).toBe(false);
    });
  });

  describe("canAccessInbox", () => {
    it("SUPERADMIN/PIMPINAN selalu; ADMIN/PEGAWAI hanya bila punya bidang", () => {
      expect(canAccessInbox(actor({ role: "SUPERADMIN" }))).toBe(true);
      expect(canAccessInbox(actor({ role: "PIMPINAN" }))).toBe(true);
      expect(canAccessInbox(actor({ role: "ADMIN", bidangId: "b-1" }))).toBe(true);
      expect(canAccessInbox(actor({ role: "PEGAWAI", bidangId: "b-1" }))).toBe(true);
      expect(canAccessInbox(actor({ role: "PEGAWAI", bidangId: null }))).toBe(false);
    });
  });

  describe("inboxScopeFor", () => {
    it("ADMIN & PEGAWAI bidang dibatasi ke bidangnya, SUPERADMIN/PIMPINAN null (semua)", () => {
      expect(inboxScopeFor(actor({ role: "ADMIN", bidangId: "b-1" }))).toBe("b-1");
      expect(inboxScopeFor(actor({ role: "PEGAWAI", bidangId: "b-1" }))).toBe("b-1");
      expect(inboxScopeFor(actor({ role: "SUPERADMIN" }))).toBeNull();
      expect(inboxScopeFor(actor({ role: "PIMPINAN" }))).toBeNull();
    });
  });

  describe("canViewTicket", () => {
    const t = { pelaporId: "owner", bidangId: "b-1" };

    it("pelapor selalu boleh melihat tiketnya", () => {
      expect(canViewTicket(actor({ id: "owner" }), t)).toBe(true);
    });

    it("SUPERADMIN & PIMPINAN boleh melihat semua", () => {
      expect(canViewTicket(actor({ role: "SUPERADMIN" }), t)).toBe(true);
      expect(canViewTicket(actor({ role: "PIMPINAN" }), t)).toBe(true);
    });

    it("ADMIN hanya bidang yang cocok", () => {
      expect(canViewTicket(actor({ role: "ADMIN", bidangId: "b-1" }), t)).toBe(true);
      expect(canViewTicket(actor({ role: "ADMIN", bidangId: "b-2" }), t)).toBe(false);
    });

    it("PEGAWAI bidang cocok (handler) boleh melihat tiket", () => {
      expect(canViewTicket(actor({ id: "x", role: "PEGAWAI", bidangId: "b-1" }), t)).toBe(true);
      expect(canViewTicket(actor({ id: "x", role: "PEGAWAI", bidangId: "b-2" }), t)).toBe(false);
    });

    it("PEGAWAI bukan pelapor ditolak", () => {
      expect(canViewTicket(actor({ id: "intruder" }), t)).toBe(false);
    });
  });

  describe("canEditTicket / canDeleteTicket (pelapor, belum di-assign, dalam 24 jam)", () => {
    const now = new Date("2026-01-02T00:00:00Z");
    const fresh = { pelaporId: "owner", assigneeId: null, createdAt: new Date("2026-01-01T12:00:00Z") };
    const stale = { pelaporId: "owner", assigneeId: null, createdAt: new Date("2025-12-30T00:00:00Z") };
    const assigned = { pelaporId: "owner", assigneeId: "admin-1", createdAt: new Date("2026-01-01T12:00:00Z") };

    it("pelapor boleh ubah/hapus dalam window & belum di-assign", () => {
      expect(canEditTicket(actor({ id: "owner" }), fresh, now)).toBe(true);
      expect(canDeleteTicket(actor({ id: "owner" }), fresh, now)).toBe(true);
    });

    it("bukan pelapor ditolak", () => {
      expect(canEditTicket(actor({ id: "intruder" }), fresh, now)).toBe(false);
    });

    it("lewat 24 jam ditolak", () => {
      expect(canEditTicket(actor({ id: "owner" }), stale, now)).toBe(false);
    });

    it("sudah di-assign ditolak", () => {
      expect(canEditTicket(actor({ id: "owner" }), assigned, now)).toBe(false);
      expect(canDeleteTicket(actor({ id: "owner" }), assigned, now)).toBe(false);
    });
  });
});

import { redactSuperadminHistoryActors } from "@/core/services/tickets/ticket-authorization";

function event(
  overrides: Partial<{
    tipe: "BUAT" | "STATUS" | "TUTUP" | "KOMENTAR";
    teks: string;
    createdAt: string;
    user: {
      nama: string;
      inisial: string;
      role: Role;
      bidangColor: string | null;
    } | null;
  }> = {},
): TicketDetailDTO["events"][number] {
  return {
    id: `evt-${Math.random()}`,
    tipe: overrides.tipe ?? "STATUS",
    teks: overrides.teks ?? "Status diubah",
    createdAt: overrides.createdAt ?? "2026-01-01T00:00:00.000Z",
    user:
      overrides.user !== undefined
        ? overrides.user
        : {
            nama: "Admin",
            inisial: "A",
            role: "ADMIN" as Role,
            bidangColor: "0 0% 0%",
          },
    attachments: [],
  };
}

function detail(overrides: Partial<TicketDetailDTO> = {}): TicketDetailDTO {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    judul: "Judul",
    status: "BARU",
    prioritas: "SEDANG",
    updatedAt: "2026-01-01T00:00:00.000Z",
    rating: null,
    sla: null,
    kategori: { slug: "ti", label: "TI", icon: null, bidangColor: "0 0% 0%" },
    assignee: null,
    deskripsi: "Deskripsi",
    lokasi: null,
    ulasan: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    bidangLabel: "Bidang",
    bidangId: "b-1",
    pelaporId: "p-1",
    pelapor: { nama: "Pelapor", inisial: "P" },
    attachments: [],
    events: [],
    ...overrides,
  };
}

describe("redactSuperadminHistoryActors", () => {
  it("menghapus user dari STATUS event oleh SUPERADMIN", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Tiket ditugaskan kepada Margareta...",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
    expect(result.events[0].teks).toBe("Tiket ditugaskan kepada Margareta...");
  });

  it("menghapus user dari STATUS event oleh SUPERADMIN (role tertinggi)", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Status diubah",
          user: { nama: "Admin Super", inisial: "AS", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
  });

  it("membiarkan user dari STATUS event oleh ADMIN (tidak dihapus)", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Status diubah",
          user: { nama: "Admin", inisial: "A", role: "ADMIN", bidangColor: "0 0% 0%" },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user?.nama).toBe("Admin");
  });

  it("membiarkan user dari STATUS event oleh PEGAWAI (tidak dihapus)", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Status diubah",
          user: { nama: "Pegawai", inisial: "P", role: "PEGAWAI", bidangColor: "0 0% 0%" },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user?.nama).toBe("Pegawai");
  });

  it("membiarkan KOMENTAR oleh SUPERADMIN (tidak dihapus)", () => {
    const input = detail({
      events: [
        event({
          tipe: "KOMENTAR",
          teks: "Balasan",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user?.nama).toBe("Super Admin");
  });

  it("menghapus user dari TUTUP event oleh SUPERADMIN", () => {
    const input = detail({
      events: [
        event({
          tipe: "TUTUP",
          teks: "Tiket ditutup",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
  });

  it("menghapus user dari BUAT event oleh SUPERADMIN", () => {
    const input = detail({
      events: [
        event({
          tipe: "BUAT",
          teks: "Tiket dibuat",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
  });

  it("campuran event — hanya SUPERADMIN non-KOMENTAR yang dihapus", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Status diubah 1",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
        event({
          tipe: "KOMENTAR",
          teks: "Balasan superadmin",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
        event({
          tipe: "STATUS",
          teks: "Status diubah 2",
          user: { nama: "Admin", inisial: "A", role: "ADMIN", bidangColor: "0 0% 0%" },
        }),
        event({
          tipe: "TUTUP",
          teks: "Tutup",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
    expect(result.events[1].user?.nama).toBe("Super Admin");
    expect(result.events[2].user?.nama).toBe("Admin");
    expect(result.events[3].user).toBeNull();
  });

  it("tidak memutasi input — membuat DTO baru", () => {
    const input = detail({
      events: [
        event({
          tipe: "STATUS",
          teks: "Status diubah",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
        }),
      ],
    });
    const originalEvents = input.events;
    const result = redactSuperadminHistoryActors(input);
    expect(input.events).toBe(originalEvents);
    expect(input.events[0].user).not.toBeNull();
    expect(result.events).not.toBe(input.events);
    expect(result.events[0].user).toBeNull();
  });

  it("event tanpa user → tetap null", () => {
    const input = detail({
      events: [event({ tipe: "STATUS", teks: "Status diubah", user: null })],
    });
    const result = redactSuperadminHistoryActors(input);
    expect(result.events[0].user).toBeNull();
  });
});
