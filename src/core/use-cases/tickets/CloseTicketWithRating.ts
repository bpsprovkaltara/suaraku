import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, ConflictError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// Owner-driven close: only the reporter may confirm a SELESAI ticket, with a
// mandatory 1–5 rating.
export class CloseTicketWithRating {
  constructor(private readonly repo: ITicketRepository) {}

  async execute(
    actor: Actor,
    kode: string,
    rating: number,
    ulasan: string | null,
  ): Promise<Result<void, DomainError>> {
    if (!Number.isInteger(rating) || rating < 1 || rating > 5)
      return err(new ValidationError("Beri penilaian 1–5 bintang."));

    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));
    if (ticket.pelaporId !== actor.id)
      return err(new AuthorizationError("Hanya pelapor yang dapat menutup tiket."));
    if (ticket.status !== "SELESAI")
      return err(new ConflictError("Tiket belum diselesaikan admin."));

    await this.repo.close(
      ticket.id,
      { rating, ulasan: ulasan?.trim() || null },
      {
        tipe: "TUTUP",
        teks: `Pelapor mengonfirmasi & menutup tiket dengan rating ${rating}.`,
        userId: actor.id,
      },
    );
    return ok(undefined);
  }
}
