import type { Voting } from "@/core/entities/Voting";
import { ValidationError, type DomainError } from "@/core/errors";
import type {
	CreateVotingDTO,
	IVotingRepository,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

export class CreateVoting {
	constructor(
		private readonly repo: IVotingRepository,
		/** Injectable untuk pengujian deterministik. */
		private readonly now: () => Date = () => new Date(),
	) {}

	async execute(data: CreateVotingDTO): Promise<Result<Voting, DomainError>> {
		if (data.berakhirPada.getTime() <= data.mulaiPada.getTime()) {
			return err(
				new ValidationError("Waktu berakhir harus setelah waktu mulai."),
			);
		}
		if (data.berakhirPada.getTime() <= this.now().getTime()) {
			return err(new ValidationError("Waktu berakhir sudah lewat."));
		}

		for (const k of data.kategori) {
			// Kategori berkandidat tunggal membocorkan isi suara lewat panel
			// partisipasi: "sudah memilih di kategori X" = "memilih satu-satunya
			// kandidat". Dua kandidat adalah batas terkecil yang aman.
			if (k.kandidatIds.length < 2) {
				return err(
					new ValidationError(
						`Kategori "${k.label}" harus punya minimal 2 kandidat.`,
					),
				);
			}
			if (new Set(k.kandidatIds).size !== k.kandidatIds.length) {
				return err(
					new ValidationError(`Kategori "${k.label}" memuat kandidat ganda.`),
				);
			}
			if (k.maxPilih > k.kandidatIds.length) {
				return err(
					new ValidationError(
						`Kategori "${k.label}" hanya punya ${k.kandidatIds.length} kandidat, tidak bisa memilih ${k.maxPilih}.`,
					),
				);
			}
		}

		return ok(await this.repo.create(data));
	}
}
