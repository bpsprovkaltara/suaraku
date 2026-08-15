import type { JenisKelamin, Role } from "@/core/entities/enums";
import type { User } from "@/core/entities/User";
import { NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IUserRepository, UpdateUserDTO } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { err, ok, type Result } from "@/shared-kernel/result";

export type UpdateUserInput = {
  nama?: string;
  nipBps?: string | null;
  nip?: string | null;
  password?: string;
  roles?: Role[];
  inisial?: string | null;
  unitKerja?: string | null;
  nomorWa?: string | null;
  bidangId?: string | null;
  aktif?: boolean;
  foto?: string | null;
  jenisKelamin?: JenisKelamin | null;
};

/** Field milik Menara — hanya boleh berubah lewat sync saat MENARA_READ_ONLY aktif. */
const FIELD_MENARA = ["nama", "nip", "nipBps", "unitKerja", "nomorWa", "foto"] as const;

export class UpdateUser {
  constructor(
    private readonly repo: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly bidangRepo: IBidangRepository,
    /** Injeksi flag; core tak boleh membaca process.env sendiri. */
    private readonly menaraReadOnly: () => boolean = () => false,
  ) {}

  async execute(id: string, input: UpdateUserInput, actorId?: string): Promise<Result<User, DomainError>> {
    const current = await this.repo.findById(id);
    if (!current) return err(new NotFoundError("Pengguna tidak ditemukan."));

    // Saat Menara memiliki profil, kolom kepegawaian hanya boleh berubah lewat sync.
    if (this.menaraReadOnly() && current.menaraPegawaiId !== null) {
      const disentuh = FIELD_MENARA.filter((field) => input[field] !== undefined);
      if (disentuh.length > 0) {
        return err(
          new ValidationError(
            `Data ${disentuh.join(", ")} dikelola melalui Menara dan tidak dapat diubah di sini.`,
          ),
        );
      }
    }

    // Anti self-demotion: actor cannot remove SUPERADMIN from their own roles.
    if (
      actorId === id &&
      input.roles !== undefined &&
      current.roles.includes("SUPERADMIN") &&
      !input.roles.includes("SUPERADMIN")
    ) {
      return err(new ValidationError("Anda tidak dapat menurunkan peran akun Anda sendiri."));
    }

    if (actorId === id && input.aktif === false)
      return err(new ValidationError("Anda tidak dapat menonaktifkan akun Anda sendiri."));

    // Guard: must keep ≥1 active SUPERADMIN in the system.
    const isCurrentSuperAdmin = current.roles.includes("SUPERADMIN");
    const wouldRemoveSuperAdmin =
      input.roles !== undefined && !input.roles.includes("SUPERADMIN");
    const wouldDeactivate = input.aktif === false;

    if (isCurrentSuperAdmin && (wouldRemoveSuperAdmin || wouldDeactivate)) {
      const supers = await this.repo.list({ role: "SUPERADMIN", aktif: true });
      if (supers.length <= 1)
        return err(new ValidationError("Minimal harus ada satu Super Admin aktif."));
    }

    const nextRoles = input.roles ?? current.roles;
    const nextBidangId = input.bidangId !== undefined ? input.bidangId : current.bidangId;
    if (nextRoles.includes("ADMIN")) {
      if (!nextBidangId) return err(new ValidationError("Admin harus terhubung ke sebuah bidang."));
      const bidang = await this.bidangRepo.findById(nextBidangId);
      if (!bidang) return err(new NotFoundError("Bidang tidak ditemukan."));
    }

    const data: UpdateUserDTO = {
      nama: input.nama,
      nipBps: input.nipBps,
      nip: input.nip,
      roles: input.roles,
      inisial: input.inisial,
      unitKerja: input.unitKerja,
      nomorWa: input.nomorWa,
      bidangId: input.bidangId,
      aktif: input.aktif,
      foto: input.foto,
      jenisKelamin: input.jenisKelamin,
    };

    if (input.password !== undefined) {
      if (input.password.length < 8)
        return err(new ValidationError("Kata sandi minimal 8 karakter."));
      data.passwordHash = await this.hasher.hash(input.password);
    }

    return ok(await this.repo.update(id, data));
  }
}
