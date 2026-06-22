import { describe, it, expect } from "vitest";

import type { Actor } from "@/core/auth/Actor";
import {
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

    it("PEGAWAI & PIMPINAN tidak boleh menangani", () => {
      expect(canHandleTicket(actor({ role: "PEGAWAI" }), { bidangId: "b-1" })).toBe(false);
      expect(canHandleTicket(actor({ role: "PIMPINAN" }), { bidangId: "b-1" })).toBe(false);
    });
  });

  describe("inboxScopeFor", () => {
    it("ADMIN dibatasi ke bidangnya, lainnya null (semua)", () => {
      expect(inboxScopeFor(actor({ role: "ADMIN", bidangId: "b-1" }))).toBe("b-1");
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

    it("PEGAWAI bukan pelapor ditolak", () => {
      expect(canViewTicket(actor({ id: "intruder" }), t)).toBe(false);
    });
  });
});
