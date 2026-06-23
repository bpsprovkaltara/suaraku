import type { FeedbackKategori } from "@/core/entities/FeedbackKategori";
import type { DomainError } from "@/core/errors";
import type {
  FeedbackKategoriFilter,
  IFeedbackKategoriRepository,
} from "@/core/repositories/IFeedbackKategoriRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListFeedbackKategori {
  constructor(private readonly repo: IFeedbackKategoriRepository) {}

  async execute(filter?: FeedbackKategoriFilter): Promise<Result<FeedbackKategori[], DomainError>> {
    return ok(await this.repo.list(filter));
  }
}
