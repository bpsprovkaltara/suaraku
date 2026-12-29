import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IPerangkatPushRepository, PlatformPerangkat } from "@/core/repositories/IPerangkatPushRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

// FID Firebase: 22 karakter base64url. Dibatasi longgar agar format yang
// berubah di masa depan tidak menolak perangkat, tapi tetap menolak sampah.
const POLA_FID = /^[A-Za-z0-9_\-:.]{10,256}$/;

export class DaftarkanPerangkatPush {
  constructor(
    private readonly repo: IPerangkatPushRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(
    userId: string,
    input: { fid: string; platform: PlatformPerangkat; userAgent: string | null },
  ): Promise<Result<{ fid: string }, DomainError>> {
    const fid = input.fid.trim();
    if (!POLA_FID.test(fid)) return err(new ValidationError("ID perangkat tidak valid."));
    const userAgent = input.userAgent ? input.userAgent.slice(0, 300) : null;
    await this.repo.simpan({ userId, fid, platform: input.platform, userAgent }, this.now());
    return ok({ fid });
  }
}

export class HapusPerangkatPush {
  constructor(private readonly repo: IPerangkatPushRepository) {}

  async execute(userId: string, fid: string): Promise<Result<{ fid: string }, DomainError>> {
    const terhapus = await this.repo.hapusMilik(userId, fid.trim());
    return terhapus ? ok({ fid }) : err(new NotFoundError("Perangkat tidak ditemukan."));
  }
}
