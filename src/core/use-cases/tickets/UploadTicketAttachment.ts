import type { Actor } from "@/core/auth/Actor";
import {
  AuthorizationError,
  ConflictError,
  NotFoundError,
  ValidationError,
  type DomainError,
} from "@/core/errors";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import type { ITicketRepository, TicketAttachmentDTO } from "@/core/repositories/ITicketRepository";
import {
  MAX_ATTACHMENTS_PER_TICKET,
  validateAttachmentInput,
} from "@/core/use-cases/tickets/attachment-policy";
import { canHandleTicket } from "@/core/use-cases/tickets/ticket-authorization";
import { err, ok, type Result } from "@/shared-kernel/result";

export type UploadAttachmentInput = {
  namaFile: string;
  mime: string;
  size: number;
  buffer: Buffer;
  // When set, the attachment is linked to a specific reply/comment (TicketEvent).
  eventId?: string | null;
};

export class UploadTicketAttachment {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly storage: IFileStorage,
  ) {}

  async execute(
    actor: Actor,
    kode: string,
    file: UploadAttachmentInput,
  ): Promise<Result<TicketAttachmentDTO, DomainError>> {
    const validationMsg = validateAttachmentInput(file);
    if (validationMsg) return err(new ValidationError(validationMsg));

    const ticket = await this.repo.findContextByKode(kode);
    if (!ticket) return err(new NotFoundError("Tiket tidak ditemukan."));

    const isOwner = ticket.pelaporId === actor.id;
    if (!isOwner && !canHandleTicket(actor, ticket))
      return err(new AuthorizationError("Anda tidak berwenang."));
    if (ticket.status === "DITUTUP") return err(new ConflictError("Tiket sudah ditutup."));

    const count = await this.repo.countAttachments(ticket.id);
    if (count >= MAX_ATTACHMENTS_PER_TICKET) {
      return err(
        new ValidationError(`Maksimal ${MAX_ATTACHMENTS_PER_TICKET} lampiran per tiket.`),
      );
    }

    // If linking to a comment, ensure that event belongs to this ticket.
    if (file.eventId) {
      const event = await this.repo.findEventById(file.eventId);
      if (!event || event.ticketId !== ticket.id)
        return err(new ValidationError("Komentar tujuan lampiran tidak valid."));
    }

    let storedPath: string | null = null;
    try {
      const stored = await this.storage.save(ticket.id, {
        buffer: file.buffer,
        originalName: file.namaFile,
      });
      storedPath = stored.path;

      const attachment = await this.repo.addAttachment(ticket.id, {
        namaFile: file.namaFile,
        path: stored.path,
        mime: file.mime,
        size: file.size,
        uploadedById: actor.id,
        eventId: file.eventId ?? null,
      });

      return ok(attachment);
    } catch {
      if (storedPath) await this.storage.delete(storedPath).catch(() => undefined);
      return err(new ValidationError("Gagal menyimpan lampiran. Coba lagi."));
    }
  }
}
