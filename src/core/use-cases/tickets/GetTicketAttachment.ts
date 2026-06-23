import type { Actor } from "@/core/auth/Actor";
import { AuthorizationError, NotFoundError, type DomainError } from "@/core/errors";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import type { ITicketRepository } from "@/core/repositories/ITicketRepository";
import { canViewTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export type TicketAttachmentFile = {
  buffer: Buffer;
  mime: string;
  namaFile: string;
};

export class GetTicketAttachment {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly storage: IFileStorage,
  ) {}

  async execute(
    actor: Actor,
    kode: string,
    attachmentId: string,
  ): Promise<Result<TicketAttachmentFile, DomainError>> {
    const record = await this.repo.findAttachmentById(attachmentId);
    if (!record || record.ticketKode !== kode) {
      return err(new NotFoundError("Lampiran tidak ditemukan."));
    }

    if (
      !canViewTicket(actor, {
        pelaporId: record.pelaporId,
        bidangId: record.bidangId,
        visibilitas: record.visibilitas,
      })
    ) {
      return err(new AuthorizationError("Anda tidak memiliki akses untuk melihat lampiran ini."));
    }

    try {
      const buffer = await this.storage.read(record.path);
      return ok({ buffer, mime: record.mime, namaFile: record.namaFile });
    } catch {
      return err(new NotFoundError("Berkas lampiran tidak ditemukan di penyimpanan."));
    }
  }
}
