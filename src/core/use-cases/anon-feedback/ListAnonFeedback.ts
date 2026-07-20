import type { AnonFeedbackProps } from "@/core/entities/AnonFeedback";
import type { DomainError } from "@/core/errors";
import type { IAnonFeedbackRepository } from "@/core/repositories/IAnonFeedbackRepository";
import { ok, type Result } from "@/shared-kernel/result";

export type AnonFeedbackPublicView = Omit<AnonFeedbackProps, "id">;

/** Returns public views only — never exposes cuid ids (zero-knowledge). */
export class ListAnonFeedback {
  constructor(private readonly repo: IAnonFeedbackRepository) {}

  async execute(): Promise<Result<AnonFeedbackPublicView[], DomainError>> {
    const rows = await this.repo.list();
    return ok(rows.map((f) => f.toPublicView()));
  }
}
