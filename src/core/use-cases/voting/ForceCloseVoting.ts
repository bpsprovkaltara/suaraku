import type { Voting } from "@/core/entities/Voting";
import {
	NotFoundError,
	ValidationError,
	type DomainError,
} from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Menutup event voting secara paksa oleh SUPERADMIN meskipun jadwal belum berakhir.
 * Hanya sah saat status BERLANGSUNG. Setelah ditutup paksa, status langsung
 * menjadi SELESAI dan hasil perolehan suara dapat langsung diakses.
 */
export class ForceCloseVoting {
	constructor(
		private readonly repo: IVotingRepository,
		private readonly now: () => Date = () => new Date(),
	) {}

	async execute(id: string): Promise<Result<Voting, DomainError>> {
		const voting = await this.repo.findById(id);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		const status = votingStatus(
			voting.mulaiPada,
			voting.berakhirPada,
			this.now(),
			voting.ditutupPaksaPada,
		);

		if (status === "SELESAI") {
			return err(new ValidationError("Voting sudah selesai."));
		}

		if (status === "TERJADWAL") {
			return err(
				new ValidationError(
					"Voting belum dimulai; hanya voting yang sedang berlangsung yang dapat ditutup paksa.",
				),
			);
		}

		const updated = await this.repo.forceClose(id, this.now());
		return ok(updated);
	}
}
