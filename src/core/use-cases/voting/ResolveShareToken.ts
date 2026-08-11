import { NotFoundError, type DomainError } from "@/core/errors";
import type { IVotingRepository } from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Memetakan token shareable ke id voting untuk route redirect /v/s/<token>.
 * Hanya membawa id — data voting tetap diakses lewat /voting/<id> yang
 * ter-autentikasi. Tidak membuka celah apa pun: semua pegawai yang login sudah
 * bisa melihat semua voting.
 */
export class ResolveShareToken {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(token: string): Promise<Result<{ id: string }, DomainError>> {
		const trimmed = token.trim();
		if (!trimmed) return err(new NotFoundError("Link voting tidak ditemukan."));

		const row = await this.repo.findByShareToken(trimmed);
		if (!row) return err(new NotFoundError("Link voting tidak ditemukan."));
		return ok({ id: row.id });
	}
}
