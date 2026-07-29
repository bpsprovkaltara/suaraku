import { describe, it, expect } from "vitest";

import type {
  AnalyticsOverview,
  AttachmentRecord,
  InboxStats,
  ITicketRepository,
  MonthlyReport,
  PaginatedResult,
  TicketAttachmentDTO,
  TicketContext,
  TicketDetailDTO,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import type { Ticket } from "@/core/entities/Ticket";
import { GetMonthlyReport } from "@/core/use-cases/tickets/GetMonthlyReport";
import { isErr, isOk } from "@/shared-kernel/result";

// Minimal MonthlyReport stub.
function makeReport(overrides: Partial<MonthlyReport["ringkasan"]> = {}): MonthlyReport {
  return {
    ringkasan: {
      masuk: 10,
      selesai: 8,
      selesaiPct: 80,
      avgHari: 2.5,
      kepuasan: 4.2,
      jumlahPenilaian: 6,
      ...overrides,
    },
    kategori: [],
    admin: [],
    status: [
      { status: "BARU", n: 2 },
      { status: "DIPROSES", n: 3 },
      { status: "TERTUNDA", n: 1 },
      { status: "SELESAI", n: 2 },
      { status: "DITUTUP", n: 2 },
    ],
    kepuasan: [
      { star: 5, n: 3 },
      { star: 4, n: 2 },
      { star: 3, n: 1 },
      { star: 2, n: 0 },
      { star: 1, n: 0 },
    ],
  };
}

// Fake repo: keyed by range.start ISO string for deterministic lookup.
// Only monthlyReport is implemented; everything else throws.
class FakeMonthlyRepo implements ITicketRepository {
  readonly calls: { bidangId: string | null; start: Date }[] = [];

  constructor(private readonly reports: Map<string, MonthlyReport>) {}

  async monthlyReport(
    bidangId: string | null,
    range: { start: Date; end: Date },
  ): Promise<MonthlyReport> {
    this.calls.push({ bidangId, start: range.start });
    const key = range.start.toISOString();
    const report = this.reports.get(key);
    if (!report) throw new Error(`No report stub for start=${key}`);
    return report;
  }

  // Unused stubs — all throw so accidental calls fail loudly.
  async create(): Promise<Ticket> { throw new Error("unused"); }
  async findContextByKode(): Promise<TicketContext | null> { throw new Error("unused"); }
  async findContextById(): Promise<TicketContext | null> { throw new Error("unused"); }
  async applyStatusChange(): Promise<void> { throw new Error("unused"); }
  async assign(): Promise<void> { throw new Error("unused"); }
  async addEvent(): Promise<string> { throw new Error("unused"); }
  async hasHandlerReply(): Promise<boolean> { throw new Error("unused"); }
  async findEventById(): Promise<{ id: string; ticketId: string } | null> { throw new Error("unused"); }
  async close(): Promise<void> { throw new Error("unused"); }
  async addAttachment(): Promise<TicketAttachmentDTO> { throw new Error("unused"); }
  async countAttachments(): Promise<number> { throw new Error("unused"); }
  async findAttachmentById(): Promise<AttachmentRecord | null> { throw new Error("unused"); }
  async getDetailByKode(): Promise<TicketDetailDTO | null> { throw new Error("unused"); }
  async listMine(): Promise<TicketRowDTO[]> { throw new Error("unused"); }
  async listInbox(): Promise<PaginatedResult<TicketRowDTO>> { throw new Error("unused"); }
  async update(): Promise<Ticket> { throw new Error("unused"); }
  async delete(): Promise<void> { throw new Error("unused"); }
  async countMyActive(): Promise<number> { throw new Error("unused"); }
  async countInboxOpen(): Promise<number> { throw new Error("unused"); }
  async inboxStats(): Promise<InboxStats> { throw new Error("unused"); }
  async analyticsOverview(): Promise<AnalyticsOverview> { throw new Error("unused"); }
}

// Fixed "now" for deterministic tests: 2026-06-23 local time.
// → last full month = Mei 2026, prior month = April 2026.
const fixedNow = () => new Date(2026, 5, 23); // month 5 = June (0-indexed)

// Compute expected start dates in local time (matches analytics-math.lastFullMonth/priorMonth).
// Mei 2026: start = 2026-05-01, end = 2026-06-01
const MEI_START = new Date(2026, 4, 1);   // month 4 = May
// April 2026: start = 2026-04-01, end = 2026-05-01
const APR_START = new Date(2026, 3, 1);   // month 3 = April

describe("GetMonthlyReport", () => {
  it("requests exactly two ranges: current (Mei 2026) and prior (April 2026)", async () => {
    const reports = new Map([
      [MEI_START.toISOString(), makeReport()],
      [APR_START.toISOString(), makeReport()],
    ]);
    const repo = new FakeMonthlyRepo(reports);
    const uc = new GetMonthlyReport(repo, fixedNow);

    await uc.execute(null);

    expect(repo.calls).toHaveLength(2);
    // Both calls for bidangId=null
    expect(repo.calls.every((c) => c.bidangId === null)).toBe(true);
    // The two start dates must be Mei and April (order may vary due to Promise.all)
    const startISOs = new Set(repo.calls.map((c) => c.start.toISOString()));
    expect(startISOs.has(MEI_START.toISOString())).toBe(true);
    expect(startISOs.has(APR_START.toISOString())).toBe(true);
  });

  it("periode.label = 'Mei 2026'", async () => {
    const reports = new Map([
      [MEI_START.toISOString(), makeReport()],
      [APR_START.toISOString(), makeReport()],
    ]);
    const uc = new GetMonthlyReport(new FakeMonthlyRepo(reports), fixedNow);
    const result = await uc.execute(null);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.periode.label).toBe("Mei 2026");
      expect(result.value.periode.bulan).toBe(4); // May (0-indexed)
      expect(result.value.periode.tahun).toBe(2026);
    }
  });

  it("delta is computed correctly (current − prior)", async () => {
    const current = makeReport({ masuk: 10, selesai: 8, selesaiPct: 80, avgHari: 2.5, kepuasan: 4.2 });
    const prior = makeReport({ masuk: 6, selesai: 5, selesaiPct: 83, avgHari: 3.0, kepuasan: 3.8 });
    const reports = new Map([
      [MEI_START.toISOString(), current],
      [APR_START.toISOString(), prior],
    ]);
    const uc = new GetMonthlyReport(new FakeMonthlyRepo(reports), fixedNow);
    const result = await uc.execute(null);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      const d = result.value.delta;
      expect(d.masuk).toBe(4);    // 10 - 6
      expect(d.selesai).toBe(3);  // 8 - 5
      expect(d.selesaiPct).toBe(-3); // 80 - 83
      // floating-point: allow approximate
      expect(Math.round((d.avgHari) * 10) / 10).toBe(-0.5); // 2.5 - 3.0
      expect(Math.round((d.kepuasan) * 10) / 10).toBe(0.4);  // 4.2 - 3.8
    }
  });

  it("prior month zero-activity edge: deltas equal current values", async () => {
    const current = makeReport({ masuk: 5, selesai: 3, selesaiPct: 60, avgHari: 1.0, kepuasan: 5.0 });
    const zero = makeReport({ masuk: 0, selesai: 0, selesaiPct: 0, avgHari: 0, kepuasan: 0 });
    const reports = new Map([
      [MEI_START.toISOString(), current],
      [APR_START.toISOString(), zero],
    ]);
    const uc = new GetMonthlyReport(new FakeMonthlyRepo(reports), fixedNow);
    const result = await uc.execute(null);

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      const d = result.value.delta;
      expect(d.masuk).toBe(5);
      expect(d.selesai).toBe(3);
      expect(d.selesaiPct).toBe(60);
      expect(d.avgHari).toBe(1.0);
      expect(d.kepuasan).toBe(5.0);
    }
  });

  it("passes bidangId through to both repo calls", async () => {
    const reports = new Map([
      [MEI_START.toISOString(), makeReport()],
      [APR_START.toISOString(), makeReport()],
    ]);
    const repo = new FakeMonthlyRepo(reports);
    const uc = new GetMonthlyReport(repo, fixedNow);
    await uc.execute("b-1");

    expect(repo.calls.every((c) => c.bidangId === "b-1")).toBe(true);
  });

  // --- explicit month selection (opts) ---

  it("menggunakan monthRange(bulan, tahun) saat opts diberikan", async () => {
    // Meminta April 2026 eksplisit; prior = Maret 2026.
    const MAR_START = new Date(2026, 2, 1);
    const reports = new Map([
      [APR_START.toISOString(), makeReport({ masuk: 7 })],
      [MAR_START.toISOString(), makeReport({ masuk: 3 })],
    ]);
    const repo = new FakeMonthlyRepo(reports);
    const result = await new GetMonthlyReport(repo, fixedNow).execute(null, {
      bulan: 3,
      tahun: 2026,
    });

    expect(isOk(result)).toBe(true);
    const starts = new Set(repo.calls.map((c) => c.start.toISOString()));
    expect(starts.has(APR_START.toISOString())).toBe(true);
    expect(starts.has(MAR_START.toISOString())).toBe(true);
    if (isOk(result)) {
      expect(result.value.periode.label).toBe("April 2026");
      expect(result.value.delta.masuk).toBe(4); // 7 - 3
    }
  });

  it("menerima bulan berjalan (current month) — tidak perlu tunggu akhir bulan", async () => {
    // fixedNow = 2026-06-23 → current month = Jun 2026 (bulan 5). Meminta Juni
    // eksplisit diterima; prior = Mei 2026.
    const JUN_START = new Date(2026, 5, 1);
    const reports = new Map([
      [JUN_START.toISOString(), makeReport({ masuk: 9 })],
      [MEI_START.toISOString(), makeReport({ masuk: 4 })],
    ]);
    const result = await new GetMonthlyReport(
      new FakeMonthlyRepo(reports),
      fixedNow,
    ).execute(null, { bulan: 5, tahun: 2026 });

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.periode.label).toBe("Juni 2026");
      expect(result.value.delta.masuk).toBe(5); // 9 - 4
    }
  });

  it("menolak bulan di masa depan", async () => {
    const result = await new GetMonthlyReport(
      new FakeMonthlyRepo(new Map()),
      fixedNow,
    ).execute(null, { bulan: 7, tahun: 2026 }); // Jul 2026

    expect(isErr(result)).toBe(true);
    if (isErr(result)) {
      expect(result.error.code).toBe("VALIDATION");
    }
  });
});
