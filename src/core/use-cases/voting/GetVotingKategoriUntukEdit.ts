import { NotFoundError, type DomainError } from "@/core/errors";
import type {
	IVotingRepository,
	VotingKategoriEditDTO,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Kategori + jumlahSuara untuk kebutuhan form edit SUPERADMIN: menentukan
 * kategori mana yang terkunci sebelum submit. Otorisasi SUPERADMIN ditegakkan
 * di route, sama seperti GetVotingParticipation.
 */
export class GetVotingKategoriUntukEdit {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(
		votingId: string,
	): Promise<Result<VotingKategoriEditDTO[], DomainError>> {
		const voting = await this.repo.findById(votingId);
		if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

		return ok(await this.repo.listKategoriUntukEdit(votingId));
	}
}
