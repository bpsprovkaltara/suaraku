import type { Voting } from "@/core/entities/Voting";
import { ValidationError, type DomainError } from "@/core/errors";
import type {
	CreateVotingDTO,
	IVotingRepository,
} from "@/core/repositories/IVotingRepository";
import { validateKategoriBentuk } from "@/core/use-cases/voting/validate-kategori";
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
			const bentukErr = validateKategoriBentuk(k);
			if (bentukErr) return err(bentukErr);
		}

		return ok(await this.repo.create(data));
	}
}
