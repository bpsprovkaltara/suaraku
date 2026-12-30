import type { JenisKelamin } from "@/core/entities/enums";
import { AuthorizationError, ConflictError, ValidationError, type DomainError } from "@/core/errors";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import { deriveUsernameFromEmail } from "@/core/use-cases/users/derive-username-from-email";
import { generateTempPassword } from "@/core/use-cases/users/generate-password";
import {
  PESAN_PENDAFTARAN_TERTUTUP,
  votingMembukaPendaftaran,
} from "@/core/services/voting/share-registration";
import { err, ok, type Result } from "@/shared-kernel/result";

export type RegisterVoterInput = {
  /** Token share-link voting yang membawa pengguna ke /daftar. Wajib. */
  shareToken: string | null;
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
    private readonly votingRepo: Pick<IVotingRepository, "findByShareToken">,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(input: RegisterVoterInput): Promise<Result<RegisterVoterResult, DomainError>> {
    // /daftar terbuka untuk publik, jadi tanpa gerbang ini siapa pun bisa
    // membuat akun PEGAWAI sebanyak apa pun dan menggelembungkan suara. Akun
    // hanya dibuat bila pengguna datang dari tautan voting yang masih berjalan.
    const token = input.shareToken?.trim() ?? "";
    const voting = token ? await this.votingRepo.findByShareToken(token) : null;
    if (!voting || !votingMembukaPendaftaran(voting, this.now())) {
      return err(new AuthorizationError(PESAN_PENDAFTARAN_TERTUTUP));
    }

    const email = input.email.trim().toLowerCase();

    const existing = await this.repo.findByEmail(email);
    if (existing) {
      // /daftar publik dan email tidak diverifikasi: tahu email bukan bukti
      // kepemilikan, jadi akun yang sudah ada (apa pun asal, peran, atau
      // statusnya) tidak pernah disentuh maupun diberi sesi dari sini.
      return err(
        new ConflictError(
          "Email ini sudah terdaftar. Silakan masuk lewat halaman login, atau hubungi admin Suaraku untuk mengatur ulang kata sandi.",
        ),
      );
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
