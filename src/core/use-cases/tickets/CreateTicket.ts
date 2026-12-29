import type { Ticket } from "@/core/entities/Ticket";
import type { Priority } from "@/core/entities/enums";
import { ValidationError, type DomainError } from "@/core/errors";
import type { IKategoriRepository } from "@/core/repositories/IKategoriRepository";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { hitungTenggat } from "@/core/services/tickets/sla-policy";
import { err, ok, type Result } from "@/shared-kernel/result";

export type CreateTicketInput = {
  judul: string;
  deskripsi: string;
  kategoriSlug: string;
  prioritas: Priority;
  lokasi?: string | null;
  pelaporId: string;
};

export class CreateTicket {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly kategoriRepo: IKategoriRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: CreateTicketInput): Promise<Result<Ticket, DomainError>> {
    const kategori = await this.kategoriRepo.findBySlug(input.kategoriSlug);
    if (!kategori || !kategori.aktif)
      return err(new ValidationError("Kategori tidak tersedia."));

    const ticket = await this.repo.create({
      judul: input.judul,
      deskripsi: input.deskripsi,
      prioritas: input.prioritas,
      lokasi: input.lokasi ?? null,
      kategoriId: kategori.id,
      pelaporId: input.pelaporId,
      // Snapshot SLA kategori saat ini; perubahan SLA kategori tidak mengubah tiket lama.
      tenggatAt: hitungTenggat(this.now(), kategori.slaJam),
    });
    return ok(ticket);
  }
}
