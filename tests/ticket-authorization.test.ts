import { describe, it, expect } from "vitest";

import type { Actor } from "@/core/auth/Actor";
import {
  canAccessInbox,
  canAssignTicket,
  canDiscussTicket,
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
    const t = { pelaporId: "owner", bidangId: "b-1", visibilitas: "PRIVAT" as const };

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

    it("PEGAWAI bidang cocok (handler) boleh melihat tiket PRIVAT", () => {
      expect(canViewTicket(actor({ id: "x", role: "PEGAWAI", bidangId: "b-1" }), t)).toBe(true);
      expect(canViewTicket(actor({ id: "x", role: "PEGAWAI", bidangId: "b-2" }), t)).toBe(false);
    });

    it("PEGAWAI bukan pelapor ditolak pada tiket PRIVAT", () => {
      expect(canViewTicket(actor({ id: "intruder" }), t)).toBe(false);
    });

    it("tiket PUBLIK boleh dilihat siapa pun yang login", () => {
      const pub = { ...t, visibilitas: "PUBLIK" as const };
      expect(canViewTicket(actor({ id: "intruder" }), pub)).toBe(true);
      expect(canViewTicket(actor({ role: "ADMIN", bidangId: "b-2" }), pub)).toBe(true);
    });
  });

  describe("canDiscussTicket", () => {
    const priv = { pelaporId: "owner", bidangId: "b-1", visibilitas: "PRIVAT" as const };
    const pub = { ...priv, visibilitas: "PUBLIK" as const };

    it("PRIVAT: hanya pelapor & handler", () => {
      expect(canDiscussTicket(actor({ id: "owner" }), priv)).toBe(true);
      expect(canDiscussTicket(actor({ role: "ADMIN", bidangId: "b-1" }), priv)).toBe(true);
      expect(canDiscussTicket(actor({ role: "SUPERADMIN" }), priv)).toBe(true);
      expect(canDiscussTicket(actor({ id: "intruder" }), priv)).toBe(false);
      expect(canDiscussTicket(actor({ role: "ADMIN", bidangId: "b-2" }), priv)).toBe(false);
    });

    it("PUBLIK: semua pegawai login boleh ikut diskusi", () => {
      expect(canDiscussTicket(actor({ id: "intruder" }), pub)).toBe(true);
      expect(canDiscussTicket(actor({ role: "PIMPINAN" }), pub)).toBe(true);
    });
  });
});
