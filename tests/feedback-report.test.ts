import { describe, it, expect } from "vitest";

import type {
  AnonFeedbackRecap,
  IAnonFeedbackRepository,
} from "@/core/repositories/IAnonFeedbackRepository";
import type { AnonFeedback } from "@/core/entities/AnonFeedback";
import { GetFeedbackReport } from "@/core/use-cases/anon-feedback/GetFeedbackReport";
import { isOk } from "@/shared-kernel/result";

function makeRecap(masuk: number): AnonFeedbackRecap {
  return { masuk, perKategori: [], entri: [] };
}

// Fake repo keyed by range.start ISO for deterministic lookup.
class FakeRecapRepo implements IAnonFeedbackRepository {
  readonly calls: { start: Date }[] = [];

  constructor(private readonly recaps: Map<string, AnonFeedbackRecap>) {}

  async recap(range: { start: Date; end: Date }): Promise<AnonFeedbackRecap> {
    this.calls.push({ start: range.start });
    const r = this.recaps.get(range.start.toISOString());
    if (!r) throw new Error(`No recap stub for start=${range.start.toISOString()}`);
    return r;
  }

  async create(): Promise<AnonFeedback> { throw new Error("unused"); }
  async list(): Promise<AnonFeedback[]> { throw new Error("unused"); }
}

// Fixed "now" = 2026-06-23 local → last full month = Mei 2026, prior = April 2026.
const fixedNow = () => new Date(2026, 5, 23);
const MEI_START = new Date(2026, 4, 1);
const APR_START = new Date(2026, 3, 1);

describe("GetFeedbackReport", () => {
  it("requests exactly two ranges: current (Mei 2026) and prior (April 2026)", async () => {
    const recaps = new Map([
      [MEI_START.toISOString(), makeRecap(10)],
      [APR_START.toISOString(), makeRecap(6)],
    ]);
    const repo = new FakeRecapRepo(recaps);
    await new GetFeedbackReport(repo, fixedNow).execute();

    expect(repo.calls).toHaveLength(2);
    const starts = new Set(repo.calls.map((c) => c.start.toISOString()));
    expect(starts.has(MEI_START.toISOString())).toBe(true);
    expect(starts.has(APR_START.toISOString())).toBe(true);
  });

  it("periode.label = 'Mei 2026'", async () => {
    const recaps = new Map([
      [MEI_START.toISOString(), makeRecap(10)],
      [APR_START.toISOString(), makeRecap(6)],
    ]);
    const result = await new GetFeedbackReport(new FakeRecapRepo(recaps), fixedNow).execute();

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.periode.label).toBe("Mei 2026");
      expect(result.value.periode.bulan).toBe(4);
      expect(result.value.periode.tahun).toBe(2026);
    }
  });

  it("delta.masuk = current - prior", async () => {
    const recaps = new Map([
      [MEI_START.toISOString(), makeRecap(10)],
      [APR_START.toISOString(), makeRecap(6)],
    ]);
    const result = await new GetFeedbackReport(new FakeRecapRepo(recaps), fixedNow).execute();

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.delta.masuk).toBe(4);
      expect(result.value.current.masuk).toBe(10);
    }
  });

  it("zero prior edge: delta equals current", async () => {
    const recaps = new Map([
      [MEI_START.toISOString(), makeRecap(5)],
      [APR_START.toISOString(), makeRecap(0)],
    ]);
    const result = await new GetFeedbackReport(new FakeRecapRepo(recaps), fixedNow).execute();

    expect(isOk(result)).toBe(true);
    if (isOk(result)) {
      expect(result.value.delta.masuk).toBe(5);
    }
  });
});
