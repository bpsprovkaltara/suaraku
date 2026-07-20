import type { Actor } from "@/core/auth/Actor";
import {
  AuthorizationError,
  NotFoundError,
  ValidationError,
  type DomainError,
} from "@/core/errors";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import type {
  AspirasiAttachmentDTO,
  IAspirasiRepository,
} from "@/core/repositories/IAspirasiRepository";
import { canEditAspirasi } from "@/core/use-cases/aspirasi/aspirasi-authorization";
import {
  MAX_ATTACHMENTS_PER_TICKET,
  ALLOWED_ATTACHMENT_MIMES,
  validateAttachmentInput,
} from "@/core/use-cases/tickets/attachment-policy";
import { resolveTrustedMime } from "@/core/use-cases/tickets/mime-detect";
import { err, ok, type Result } from "@/shared-kernel/result";

export type UploadAspirasiAttachmentInput = {
  namaFile: string;
  mime: string;
  size: number;
  buffer: Buffer;
};

export class UploadAspirasiAttachment {
  constructor(
    private readonly repo: IAspirasiRepository,
    private readonly storage: IFileStorage,
  ) {}

  async execute(
    actor: Actor,
    kode: string,
    file: UploadAspirasiAttachmentInput,
  ): Promise<Result<AspirasiAttachmentDTO, DomainError>> {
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

    const aspirasi = await this.repo.findContextByKode(kode);
    if (!aspirasi) return err(new NotFoundError("Aspirasi tidak ditemukan."));

    if (!canEditAspirasi(actor, aspirasi))
      return err(new AuthorizationError("Anda tidak berwenang menambah lampiran."));

    const count = await this.repo.countAttachments(aspirasi.id);
    if (count >= MAX_ATTACHMENTS_PER_TICKET) {
      return err(
        new ValidationError(`Maksimal ${MAX_ATTACHMENTS_PER_TICKET} lampiran per aspirasi.`),
      );
    }

    let storedPath: string | null = null;
    try {
      const stored = await this.storage.save(aspirasi.id, {
        buffer: trusted.buffer,
        originalName: trusted.namaFile,
      });
      storedPath = stored.path;

      const attachment = await this.repo.addAttachment(aspirasi.id, {
        namaFile: trusted.namaFile,
        path: stored.path,
        mime: trusted.mime,
        size: trusted.size,
        uploadedById: actor.id,
      });

      return ok(attachment);
    } catch {
      if (storedPath) await this.storage.delete(storedPath).catch(() => undefined);
      return err(new ValidationError("Gagal menyimpan lampiran. Coba lagi."));
    }
  }
}
