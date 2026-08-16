import { NotFoundError, type DomainError } from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Hapus permanen disengaja untuk voting berstatus apa pun (keputusan produk):
 * superadmin boleh membatalkan atau membuang voting yang sudah berjalan atau
 * selesai. Mengandalkan cascade Prisma yang sudah ada — kategori, kandidat,
 * dan seluruh suara ikut lenyap tanpa soft-delete atau jejak audit.
 */
export class DeleteVoting {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(id: string): Promise<Result<void, DomainError>> {
		const voting = await this.repo.findById(id);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		await this.repo.delete(id);
		return ok(undefined);
	}
}
