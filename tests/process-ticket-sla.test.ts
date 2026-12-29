import { describe, expect, it } from "bun:test";

import type { NotifEvent } from "@/core/entities/enums";
import type { ITicketSlaRepository, SlaCandidate } from "@/core/repositories/ITicketSlaRepository";
import type { SlaAksi } from "@/core/services/tickets/sla-policy";
import { ProcessTicketSla } from "@/core/use-cases/sla/ProcessTicketSla";
import { assertOk } from "./helpers/assert-result";
import { FakeTiketRepo, pipaTerbit } from "./helpers/notifikasi-fakes";

const T0 = new Date("2026-12-01T00:00:00.000Z");
const jam = (n: number) => new Date(T0.getTime() + n * 60 * 60 * 1000);

function candidate(overrides: Partial<SlaCandidate> = {}): SlaCandidate {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    judul: "AC ruang rapat mati",
    status: "DIPROSES",
    prioritas: "TINGGI",
    bidangId: "b-1",
    assigneeId: null,
    mulaiAt: T0,
    tenggatAt: jam(10),
    slaMendekatiAt: null,
    slaTerlampauiAt: null,
    slaPengingatKe: 0,
    slaPengingatAt: null,
    ...overrides,
  };
}

class FakeSlaRepo implements ITicketSlaRepository {
  claims: { id: string; aksi: Exclude<SlaAksi, null> }[] = [];
  refuse = new Set<string>();
  constructor(private readonly rows: SlaCandidate[]) {}
  async listCandidates(): Promise<SlaCandidate[]> {
    return this.rows;
  }
  async claim(c: SlaCandidate, aksi: Exclude<SlaAksi, null>): Promise<boolean> {
    if (this.refuse.has(c.id)) return false;
    this.claims.push({ id: c.id, aksi });
    return true;
  }
}

function setup(rows: SlaCandidate[], now: Date) {
  const slaRepo = new FakeSlaRepo(rows);
  const tiketRepo = new FakeTiketRepo();
  const pipa = pipaTerbit(now);
  const events: { event: NotifEvent; data: Record<string, unknown> }[] = [];
  const uc = new ProcessTicketSla(
    slaRepo,
    tiketRepo,
    pipa.terbitkan,
    { baseUrl: "https://suaraku.example.go.id" },
    async (event, data) => {
      events.push({ event, data });
    },
    () => now,
  );
  return { uc, slaRepo, events, ...pipa };
}

describe("ProcessTicketSla", () => {
  it("tidak melakukan apa pun untuk tiket yang masih aman", async () => {
    const s = setup([candidate()], jam(1));
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toEqual({ diperiksa: 1, mendekati: 0, terlampaui: 0, pengingat: 0, notifikasi: 0, push: 0, wa: 0 });
    expect(s.slaRepo.claims).toHaveLength(0);
  });

  it("mendekati tenggat: aplikasi + push ke semua petugas bila belum ditugaskan, tanpa WA", async () => {
    const s = setup([candidate()], jam(9));
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ mendekati: 1, notifikasi: 3, push: 3, wa: 0 });
    expect(s.notif.created[0]!.teks).toContain("sekitar 1 jam");
    expect(s.events).toHaveLength(0);
  });

  it("lewat tenggat: WA wajib ke penanggung jawab dan admin bidang, plus webhook", async () => {
    const s = setup([candidate({ assigneeId: "pegawai-2", slaMendekatiAt: jam(8) })], jam(11));
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ terlampaui: 1, notifikasi: 2, push: 2, wa: 2 });
    const wa = s.outbox.rows.filter((r) => r.kanal === "WA");
    expect(wa.map((r) => r.userId).sort()).toEqual(["admin-1", "pegawai-2"]);
    expect(wa.every((r) => r.wajib)).toBe(true);
    expect(wa[0]!.teks).not.toContain("AC ruang rapat mati");
    expect(s.events).toEqual([
      {
        event: "SLA_TERLAMPAUI",
        data: expect.objectContaining({ ticketId: "t-1", kode: "TKT-2026-0001", ditugaskan: true }),
      },
    ]);
  });

  it("pengingat ulang: aplikasi saja, tanpa webhook kedua", async () => {
    const s = setup(
      [candidate({ assigneeId: "pegawai-1", slaMendekatiAt: jam(8), slaTerlampauiAt: jam(10), slaPengingatKe: 1, slaPengingatAt: jam(34) })],
      jam(60),
    );
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ pengingat: 1, notifikasi: 1, push: 0, wa: 0 });
    expect(s.notif.created[0]!.teks).toContain("2 hari");
    expect(s.outbox.rows).toHaveLength(0);
    expect(s.events).toHaveLength(0);
  });

  it("klaim yang kalah (cron tumpang tindih) tidak mengirim apa pun", async () => {
    const s = setup([candidate()], jam(11));
    s.slaRepo.refuse.add("t-1");
    const res = await s.uc.execute();
    assertOk(res);
    expect(res.value.terlampaui).toBe(0);
    expect(s.notif.created).toHaveLength(0);
    expect(s.events).toHaveLength(0);
  });
});
