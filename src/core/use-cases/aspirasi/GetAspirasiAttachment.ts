import { NotFoundError, type DomainError } from "@/core/errors";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import type { IAspirasiRepository } from "@/core/repositories/IAspirasiRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export type AspirasiAttachmentFile = {
  buffer: Buffer;
  mime: string;
  namaFile: string;
};

// Aspirasi is public: any signed-in actor may download its attachments. The
// session gate at the route is enough.
export class GetAspirasiAttachment {
  constructor(
    private readonly repo: IAspirasiRepository,
    private readonly storage: IFileStorage,
  ) {}

  async execute(
    kode: string,
    attachmentId: string,
  ): Promise<Result<AspirasiAttachmentFile, DomainError>> {
    const record = await this.repo.findAttachmentById(attachmentId);
    if (!record || record.aspirasiKode !== kode) {
      return err(new NotFoundError("Lampiran tidak ditemukan."));
    }

    try {
      const buffer = await this.storage.read(record.path);
      return ok({ buffer, mime: record.mime, namaFile: record.namaFile });
    } catch {
      return err(new NotFoundError("Berkas lampiran tidak ditemukan di penyimpanan."));
    }
  }
}
