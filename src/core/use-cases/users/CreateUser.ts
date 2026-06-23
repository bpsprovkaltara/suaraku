import type { Role } from "@/core/entities/enums";
import type { User } from "@/core/entities/User";
import { ConflictError, NotFoundError, ValidationError, type DomainError } from "@/core/errors";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { err, ok, type Result } from "@/shared-kernel/result";

export type CreateUserInput = {
  nama: string;
  nipBps?: string | null;
  nip?: string | null;
  username: string;
  password: string;
  role: Role;
  inisial?: string | null;
  unitKerja?: string | null;
  nomorWa?: string | null;
  bidangId?: string | null;
};

export class CreateUser {
  constructor(
    private readonly repo: IUserRepository,
    private readonly hasher: IPasswordHasher,
    private readonly bidangRepo: IBidangRepository,
  ) {}

  async execute(input: CreateUserInput): Promise<Result<User, DomainError>> {
    if (input.password.length < 8)
      return err(new ValidationError("Kata sandi minimal 8 karakter."));

    const clash = await this.repo.findByUsername(input.username);
    if (clash) return err(new ConflictError(`Username "${input.username}" sudah dipakai.`));

    if (input.role === "ADMIN") {
      if (!input.bidangId) return err(new ValidationError("Admin harus terhubung ke sebuah bidang."));
      const bidang = await this.bidangRepo.findById(input.bidangId);
      if (!bidang) return err(new NotFoundError("Bidang tidak ditemukan."));
    }

    const passwordHash = await this.hasher.hash(input.password);
    const user = await this.repo.create({
      nama: input.nama,
      nipBps: input.nipBps ?? null,
      nip: input.nip ?? null,
      username: input.username,
      passwordHash,
      role: input.role,
      inisial: input.inisial ?? null,
      unitKerja: input.unitKerja ?? null,
      nomorWa: input.nomorWa ?? null,
      bidangId: input.bidangId ?? null,
    });
    return ok(user);
  }
}
