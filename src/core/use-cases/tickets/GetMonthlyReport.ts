import { ValidationError, type DomainError } from "@/core/errors";
import type { MonthlyReport, ITicketRepository } from "@/core/repositories/ITicketRepository";
import {
  BULAN_ID_FULL,
  lastFullMonth,
  monthRange,
  priorMonth,
  type MonthRange,
} from "@/core/use-cases/tickets/analytics-math";
import { err, ok, type Result } from "@/shared-kernel/result";

export type MonthlyReportView = {
  periode: { label: string; bulan: number; tahun: number };
  current: MonthlyReport;
  delta: {
    masuk: number;
    selesai: number;
    selesaiPct: number;
    avgHari: number;
    kepuasan: number;
  };
};

// Explicit month selection for the ticketing report. 0-indexed bulan (0 = Jan).
export type MonthlyReportOptions = { bulan: number; tahun: number };

// Scope is resolved by the caller via inboxScopeFor(actor): null = all bidang.
// `now` is injectable for deterministic tests; defaults to wall clock.
export class GetMonthlyReport {
  constructor(
    private readonly repo: ITicketRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async execute(
    bidangId: string | null,
    opts?: MonthlyReportOptions,
  ): Promise<Result<MonthlyReportView, DomainError>> {
    const resolved = opts
      ? this.resolveRange(opts)
      : ok(lastFullMonth(this.now()));
    if (!resolved.ok) return resolved;
    const cur = resolved.value;
    const prev = priorMonth(cur);

    const [current, previous] = await Promise.all([
      this.repo.monthlyReport(bidangId, cur),
      this.repo.monthlyReport(bidangId, prev),
    ]);

    const label = `${BULAN_ID_FULL[cur.bulan]} ${cur.tahun}`;

    // Round to 1 decimal: subtracting two already-rounded floats (avgHari,
    // kepuasan) reintroduces IEEE-754 artifacts like 1.7000000000000002.
    const d = (a: number, b: number) => Math.round((a - b) * 10) / 10;
    const delta = {
      masuk: current.ringkasan.masuk - previous.ringkasan.masuk,
      selesai: current.ringkasan.selesai - previous.ringkasan.selesai,
      selesaiPct: current.ringkasan.selesaiPct - previous.ringkasan.selesaiPct,
      avgHari: d(current.ringkasan.avgHari, previous.ringkasan.avgHari),
      kepuasan: d(current.ringkasan.kepuasan, previous.ringkasan.kepuasan),
    };

    return ok({
      periode: { label, bulan: cur.bulan, tahun: cur.tahun },
      current,
      delta,
    });
  }

  // Explicit month: validate shape, then reject only strictly-future months.
  // The current (in-progress) month is allowed so a report can be exported
  // before month-end. Mirrors GetFeedbackReport.resolveRange.
  private resolveRange(
    opts: MonthlyReportOptions,
  ): Result<MonthRange, DomainError> {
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
