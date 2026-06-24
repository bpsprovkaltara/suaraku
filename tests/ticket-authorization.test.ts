import { describe, it, expect } from "vitest";

import type { Actor } from "@/core/auth/Actor";
import {
  canAccessInbox,
  canAssignTicket,
  canDeleteTicket,
  canEditTicket,
  canHandleTicket,
  canViewTicket,
  inboxScopeFor,
} from "@/core/use-cases/tickets/ticket-authorization";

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
