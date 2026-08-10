import { NotFoundError, type DomainError } from "@/core/errors";
import type {
  IVotingRepository,
  PartisipasiView,
} from "@/core/repositories/IVotingRepository";
import { err, ok, type Result } from "@/shared-kernel/result";

/**
 * Pantauan partisipasi untuk SUPERADMIN: siapa sudah mengisi berapa kategori.
 * Tidak pernah membawa siapa memilih siapa. Otorisasi SUPERADMIN ditegakkan di
 * route, sama seperti modul feedback-kategori.
 */
export class GetVotingParticipation {
  constructor(private readonly repo: IVotingRepository) {}

  async execute(votingId: string): Promise<Result<PartisipasiView, DomainError>> {
    const voting = await this.repo.findById(votingId);
    if (!voting) return err(new NotFoundError("Voting tidak ditemukan."));

    return ok(await this.repo.partisipasi(votingId));
  }
}