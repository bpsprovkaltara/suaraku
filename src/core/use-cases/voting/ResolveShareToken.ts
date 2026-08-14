import { NotFoundError, type DomainError } from "@/core/errors";
import type {
	IVotingRepository,
	VotingShareSummary,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Memetakan token shareable ke detail ringkas voting untuk halaman /v/s/<token>.
 * Membawa id, judul, deskripsi, tanggal, dan jumlah kategori untuk metadata OG
 * dan navigasi.
 */
export class ResolveShareToken {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(
		token: string,
	): Promise<Result<VotingShareSummary, DomainError>> {
		const trimmed = token.trim();
		if (!trimmed) return err(new NotFoundError("Link voting tidak ditemukan."));

		const row = await this.repo.findByShareToken(trimmed);
		if (!row) return err(new NotFoundError("Link voting tidak ditemukan."));
		return ok(row);
	}
}
