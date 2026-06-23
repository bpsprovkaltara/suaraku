import type { Ticket } from "@/core/entities/Ticket";
import type { Priority, TicketVisibility } from "@/core/entities/enums";
import { ValidationError, type DomainError } from "@/core/errors";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export type CreateTicketInput = {
  judul: string;
  deskripsi: string;
  kategoriSlug: string;
  prioritas: Priority;
  visibilitas: TicketVisibility;
  lokasi?: string | null;
  pelaporId: string;
};

export class CreateTicket {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly kategoriRepo: IKategoriRepository,
  ) {}

  async execute(input: CreateTicketInput): Promise<Result<Ticket, DomainError>> {
    const kategori = await this.kategoriRepo.findBySlug(input.kategoriSlug);
    if (!kategori || !kategori.aktif)
      return err(new ValidationError("Kategori tidak tersedia."));

    const ticket = await this.repo.create({
      judul: input.judul,
      deskripsi: input.deskripsi,
      prioritas: input.prioritas,
      visibilitas: input.visibilitas,
      lokasi: input.lokasi ?? null,
      kategoriId: kategori.id,
      pelaporId: input.pelaporId,
    });
    return ok(ticket);
  }
}
