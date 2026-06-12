import type { AnonFeedback } from "@/core/entities/AnonFeedback";
import type { DomainError } from "@/core/errors";
import type { IAnonFeedbackRepository } from "@/core/repositories/IAnonFeedbackRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class ListAnonFeedback {
  constructor(private readonly repo: IAnonFeedbackRepository) {}

  async execute(): Promise<Result<AnonFeedback[], DomainError>> {
    return ok(await this.repo.list());
  }
}
