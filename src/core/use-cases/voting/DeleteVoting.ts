import {
	NotFoundError,
	ValidationError,
	type DomainError,
} from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { votingStatus } from "@/core/use-cases/voting/voting-status";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Penghapusan mengandalkan cascade Prisma, jadi satu klik pada event yang sudah
 * berjalan akan melenyapkan kategori, kandidat, seluruh suara, dan hasilnya
 * secara permanen. Karena itu hapus hanya sah selagi TERJADWAL — saat belum ada
 * satu pun suara yang bisa hilang.
 */
export class DeleteVoting {
	constructor(
		private readonly repo: IVotingRepository,
		private readonly now: () => Date = () => new Date(),
	) {}

	async execute(id: string): Promise<Result<void, DomainError>> {
		const voting = await this.repo.findById(id);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		const status = votingStatus(
			voting.mulaiPada,
			voting.berakhirPada,
			this.now(),
			voting.ditutupPaksaPada,
		);
		if (status !== "TERJADWAL") {
			return err(
				new ValidationError(
					"Voting yang sudah berjalan atau selesai tidak bisa dihapus; datanya arsip permanen.",
				),
			);
		}

		await this.repo.delete(id);
		return ok(undefined);
	}
}
