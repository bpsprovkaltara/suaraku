import type { JenisKelamin } from "@/core/entities/enums";
import { ConflictError, ValidationError, type DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IPasswordHasher } from "@/core/services/IPasswordHasher";
import { deriveUsernameFromEmail } from "@/core/use-cases/users/derive-username-from-email";
import { generateTempPassword } from "@/core/use-cases/users/generate-password";
import { err, ok, type Result } from "@/shared-kernel/result";

export type RegisterVoterInput = {
  nama: string;
  email: string;
  nomorWa: string;
  jenisKelamin: JenisKelamin;
};

export type RegisterVoterResult = { username: string; password: string };

const PANJANG_PASSWORD = 12;

// Orkestrasi pendaftaran mandiri pegawai magang/PPPK lewat share-link voting.
// Akun hasil pendaftaran mendapat role PEGAWAI penuh, langsung dipakai untuk
// auto-login — password di hasil ini plaintext sekali-pakai, tak pernah disimpan.
export class RegisterVoter {
  constructor(
    private readonly repo: IUserRepository,
    private readonly hasher: IPasswordHasher,
  ) {}

  async execute(input: RegisterVoterInput): Promise<Result<RegisterVoterResult, DomainError>> {
    const email = input.email.trim().toLowerCase();

    const existing = await this.repo.findByEmail(email);
    if (existing) {
      // Akun pegawai tetap asli tertaut Menara: tolak fail-closed, cegah klaim
      // identitas oleh siapa pun yang sekadar tahu emailnya.
      if (existing.menaraPegawaiId !== null) {
        return err(
          new ConflictError(
            "Email ini sudah terdaftar sebagai akun pegawai BPS. Silakan masuk lewat halaman login.",
          ),
        );
      }

      // Akun dinonaktifkan admin: tolak fail-closed, jangan sentuh datanya —
      // siapa pun yang sekadar tahu emailnya tidak boleh membangkitkan akun ini.
      if (!existing.aktif) {
        return err(
          new ConflictError("Akun dengan email ini dinonaktifkan. Hubungi admin Suaraku."),
        );
      }

      // Akun hasil pendaftaran mandiri sebelumnya: rotasi password saja,
      // langsung reauth ke akun yang sama — bukan akun baru. Profil (nama,
      // nomorWa, dll.) tidak disentuh: siapa pun yang tahu email tidak boleh
      // menimpa data pemilik akun asli.
      const password = generateTempPassword(PANJANG_PASSWORD);
      const passwordHash = await this.hasher.hash(password);
      await this.repo.update(existing.id, { passwordHash });
      return ok({ username: existing.username, password });
    }

    const username = deriveUsernameFromEmail(email);
    if (!username) {
      return err(
        new ValidationError(
          "Alamat email tidak dapat digunakan untuk membuat username. Gunakan alamat email lain.",
        ),
      );
    }

    const usernameClash = await this.repo.findByUsername(username);
    if (usernameClash) {
      return err(
        new ConflictError(`Username "${username}" sudah dipakai. Gunakan alamat email lain.`),
      );
    }

    const password = generateTempPassword(PANJANG_PASSWORD);
    const passwordHash = await this.hasher.hash(password);
    const user = await this.repo.create({
      nama: input.nama,
      email,
      username,
      passwordHash,
      roles: ["PEGAWAI"],
      nomorWa: input.nomorWa,
      jenisKelamin: input.jenisKelamin,
      mustChangePassword: false,
      menaraPegawaiId: null,
    });
    return ok({ username: user.username, password });
  }
}
