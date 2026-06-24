import type { DomainError } from "@/core/errors";
import type {
  AnonFeedbackRecap,
  IAnonFeedbackRepository,
} from "@/core/repositories/IAnonFeedbackRepository";
import {
  BULAN_ID_FULL,
  lastFullMonth,
  priorMonth,
} from "@/core/use-cases/tickets/analytics-math";
import { ok, type Result } from "@/shared-kernel/result";

// Monthly recap of the anonymous kritik & saran channel (AnonFeedback).
// Mirrors GetMonthlyReport: last full calendar month + MoM delta. Stays
// zero-knowledge — the recap carries no id/identity.
export type FeedbackReportView = {
  periode: { label: string; bulan: number; tahun: number };
  current: AnonFeedbackRecap;
  delta: { masuk: number };
};

export class GetFeedbackReport {
  constructor(
    private readonly repo: IAnonFeedbackRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(): Promise<Result<FeedbackReportView, DomainError>> {
    const cur = lastFullMonth(this.now());
    const prev = priorMonth(cur);

    const [current, previous] = await Promise.all([
      this.repo.recap(cur),
      this.repo.recap(prev),
    ]);

    const label = `${BULAN_ID_FULL[cur.bulan]} ${cur.tahun}`;

    return ok({
      periode: { label, bulan: cur.bulan, tahun: cur.tahun },
      current,
      delta: { masuk: current.masuk - previous.masuk },
    });
  }
}
