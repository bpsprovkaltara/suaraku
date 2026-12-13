import { describe, expect, it } from "bun:test";

import type { Actor } from "@/core/auth/Actor";
import { EDIT_WINDOW_MS, isWithinEditWindow } from "@/core/services/edit-window";
import {
  canDeleteAspirasi,
  canEditAspirasi,
} from "@/core/use-cases/aspirasi/aspirasi-authorization";

function actor(overrides: Partial<Actor> = {}): Actor {
  return { id: "author", role: "PEGAWAI", bidangId: null, ...overrides };
}

describe("edit-window", () => {
  it("dalam 24 jam → true; setelahnya → false", () => {
    const createdAt = new Date("2026-01-01T00:00:00Z");
    expect(isWithinEditWindow(createdAt, new Date(createdAt.getTime() + EDIT_WINDOW_MS - 1))).toBe(
      true,
    );
    expect(isWithinEditWindow(createdAt, new Date(createdAt.getTime() + EDIT_WINDOW_MS))).toBe(
      false,
    );
  });
});

describe("aspirasi authorization", () => {
  const createdAt = new Date("2026-01-01T00:00:00Z");
  const within = new Date(createdAt.getTime() + 60_000);
  const expired = new Date(createdAt.getTime() + EDIT_WINDOW_MS + 1);
  const aspirasi = { pelaporId: "author", createdAt };

  it("penulis dalam jendela boleh edit/hapus", () => {
    expect(canEditAspirasi(actor(), aspirasi, within)).toBe(true);
    expect(canDeleteAspirasi(actor(), aspirasi, within)).toBe(true);
  });

  it("penulis di luar jendela ditolak", () => {
    expect(canEditAspirasi(actor(), aspirasi, expired)).toBe(false);
  });

  it("bukan penulis ditolak meski dalam jendela", () => {
    expect(canEditAspirasi(actor({ id: "other" }), aspirasi, within)).toBe(false);
  });
});
