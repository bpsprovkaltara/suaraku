import { NotFoundError, type DomainError } from "@/core/errors";
import type {
  IPreferensiNotifikasiRepository,
  PreferensiNotifikasi,
} from "@/core/repositories/IPreferensiNotifikasiRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class AmbilPreferensiNotifikasi {
  constructor(private readonly repo: IPreferensiNotifikasiRepository) {}

  async execute(userId: string): Promise<Result<PreferensiNotifikasi, DomainError>> {
    const pref = await this.repo.ambil(userId);
    return pref ? ok(pref) : err(new NotFoundError("Pengguna tidak ditemukan."));
  }
}

// Pegawai boleh mematikan WA. Tugas baru, SLA dan akun tetap dikirim lewat WA
// (kiriman `wajib`), jadi pilihan ini hanya menyaring kiriman lainnya.
export class UbahPreferensiNotifikasi {
  constructor(private readonly repo: IPreferensiNotifikasiRepository) {}

  async execute(userId: string, data: PreferensiNotifikasi): Promise<Result<PreferensiNotifikasi, DomainError>> {
    if (!(await this.repo.ambil(userId))) return err(new NotFoundError("Pengguna tidak ditemukan."));
    return ok(await this.repo.ubah(userId, data));
  }
}
