import type { AnonFeedback } from "@/core/entities/AnonFeedback";
import type { DomainError } from "@/core/errors";
import type {
  CreateAnonFeedbackDTO,
  IAnonFeedbackRepository,
} from "@/core/repositories/IAnonFeedbackRepository";
import { ok, type Result } from "@/shared-kernel/result";

export class SubmitAnonFeedback {
  constructor(private readonly repo: IAnonFeedbackRepository) {}

  async execute(data: CreateAnonFeedbackDTO): Promise<Result<AnonFeedback, DomainError>> {
    return ok(await this.repo.create(data));
  }
}
