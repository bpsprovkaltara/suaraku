import type { Actor } from "@/core/auth/Actor";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";

// Aspirasi is public: any signed-in actor may view & discuss it. Editing and
// deleting are reserved for the author (pelapor) within the 24h edit window.
// Pure domain rules, single source of truth for the aspirasi mutation use cases.

export function canEditAspirasi(
  actor: Actor,
  aspirasi: { pelaporId: string; createdAt: Date },
  now: Date = new Date(),
): boolean {
  return aspirasi.pelaporId === actor.id && isWithinEditWindow(aspirasi.createdAt, now);
}

export function canDeleteAspirasi(
  actor: Actor,
  aspirasi: { pelaporId: string; createdAt: Date },
  now: Date = new Date(),
): boolean {
  return canEditAspirasi(actor, aspirasi, now);
}
