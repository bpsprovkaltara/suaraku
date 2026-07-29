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

  // Defaults to last full month when no option is given (back-compat). When an
  // explicit month is requested, reject the current or any future month — a
  // recap is only meaningful for a completed month.
  private resolveRange(
    opts?: FeedbackReportOptions,
  ): Result<MonthRange, DomainError> {
    if (!opts) return ok(lastFullMonth(this.now()));

    const max = lastFullMonth(this.now());
    const range = monthRange(opts.bulan, opts.tahun);
    const isAfterMax =
      range.tahun > max.tahun ||
      (range.tahun === max.tahun && range.bulan > max.bulan);
    if (isAfterMax) {
      return err(
        new ValidationError("Bulan yang dipilih belum selesai atau di masa depan."),
      );
    }
    return ok(range);
  }
}
