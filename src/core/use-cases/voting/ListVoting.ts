import type { DomainError } from "@/core/errors";
import type {
	IVotingRepository,
	VotingRingkasDTO,
} from "@/core/repositories/IVotingRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListVoting {
	constructor(private readonly repo: IVotingRepository) {}

	async execute(): Promise<Result<VotingRingkasDTO[], DomainError>> {
		return ok(await this.repo.list());
	}
}
