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
  ALLOWED_ATTACHMENT_MIMES,
  validateAttachmentInput,
} from "@/core/use-cases/tickets/attachment-policy";
import { resolveTrustedMime } from "@/core/use-cases/tickets/mime-detect";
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
    const trustedMime = resolveTrustedMime({
      buffer: file.buffer,
      namaFile: file.namaFile,
      claimedMime: file.mime,
      allowed: ALLOWED_ATTACHMENT_MIMES,
    });
    if (!trustedMime) {
      return err(
        new ValidationError(
          "Tipe berkas tidak didukung atau tidak cocok dengan isi berkas. Gunakan foto (JPG/PNG) atau dokumen (PDF, Word, Excel).",
        ),
      );
    }
    const trusted = { ...file, mime: trustedMime };

    const validationMsg = validateAttachmentInput(trusted);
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
    if (trusted.eventId) {
      const event = await this.repo.findEventById(trusted.eventId);
      if (!event || event.ticketId !== ticket.id)
        return err(new ValidationError("Komentar tujuan lampiran tidak valid."));
    }

    let storedPath: string | null = null;
    try {
      const stored = await this.storage.save(ticket.id, {
        buffer: trusted.buffer,
        originalName: trusted.namaFile,
      });
      storedPath = stored.path;

      const attachment = await this.repo.addAttachment(ticket.id, {
        namaFile: trusted.namaFile,
        path: stored.path,
        mime: trusted.mime,
        size: trusted.size,
        uploadedById: actor.id,
        eventId: trusted.eventId ?? null,
      });

      return ok(attachment);
    } catch {
      if (storedPath) await this.storage.delete(storedPath).catch(() => undefined);
      return err(new ValidationError("Gagal menyimpan lampiran. Coba lagi."));
    }
  }
}
