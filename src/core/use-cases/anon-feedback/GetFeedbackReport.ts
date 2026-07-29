import { ValidationError } from "@/core/errors";
import type { DomainError } from "@/core/errors";
import type {
  AnonFeedbackRecap,
  IAnonFeedbackRepository,
} from "@/core/repositories/IAnonFeedbackRepository";
import {
  BULAN_ID_FULL,
  lastFullMonth,
  monthRange,
  priorMonth,
  type MonthRange,
} from "@/core/use-cases/tickets/analytics-math";
import { err, ok, type Result } from "@/shared-kernel/result";

// Monthly recap of the anonymous kritik & saran channel (AnonFeedback).
// Mirrors GetMonthlyReport: chosen month (or last full month by default) +
// MoM delta. Stays zero-knowledge — the recap carries no id/identity.
export type FeedbackReportView = {
  periode: { label: string; bulan: number; tahun: number };
  current: AnonFeedbackRecap;
  delta: { masuk: number };
};

// Explicit month selection for the recap. 0-indexed bulan (0 = Jan).
export type FeedbackReportOptions = { bulan: number; tahun: number };

export class GetFeedbackReport {
  constructor(
    private readonly repo: IAnonFeedbackRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(
    opts?: FeedbackReportOptions,
  ): Promise<Result<FeedbackReportView, DomainError>> {
    const requested = this.resolveRange(opts);
    if (!requested.ok) return requested;

    const cur = requested.value;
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

  // Explicit month selection for the recap. 0-indexed bulan (0 = Jan).
  // The current (in-progress) month is allowed; only strictly-future months
  // are rejected — a recap must not require waiting for month-end.
  private resolveRange(
    opts?: FeedbackReportOptions,
  ): Result<MonthRange, DomainError> {
    if (!opts) return ok(lastFullMonth(this.now()));

    const range = monthRange(opts.bulan, opts.tahun);
    const now = this.now();
    const isFuture =
      range.tahun > now.getFullYear() ||
      (range.tahun === now.getFullYear() && range.bulan > now.getMonth());
    if (isFuture) {
      return err(new ValidationError("Bulan yang dipilih di masa depan."));
    }
    return ok(range);
  }
}
