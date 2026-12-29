import { describe, expect, it } from "bun:test";

import { Notification } from "@/core/entities/Notification";
import { WaNotification } from "@/core/entities/WaNotification";
import { User } from "@/core/entities/User";
import type { NotifEvent } from "@/core/entities/enums";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import type {
  CreateNotificationDTO,
  INotificationRepository,
} from "@/core/repositories/INotificationRepository";
import type { ITicketSlaRepository, SlaCandidate } from "@/core/repositories/ITicketSlaRepository";
import type { IUserRepository, UserFilter } from "@/core/repositories/IUserRepository";
import type {
  CreateWaNotificationDTO,
  IWaNotificationRepository,
} from "@/core/repositories/IWaNotificationRepository";
import type { SlaAksi } from "@/core/services/tickets/sla-policy";
import { ProcessTicketSla } from "@/core/use-cases/sla/ProcessTicketSla";
import { assertOk } from "./helpers/assert-result";
import { menaraIdOf, phoneOf } from "./helpers/wa-recipient";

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

function user(id: string, aktif = true, wa: { nomorWa?: string; menaraPegawaiId?: string } = {}): User {
  return User.create({
    id,
    nama: `Petugas ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "hash",
    roles: ["ADMIN"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: wa.nomorWa ?? null,
    aktif,
    bidangId: "b-1",
    foto: null,
    menaraPegawaiId: wa.menaraPegawaiId ?? null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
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

function userRepo(users: User[]): IUserRepository {
  return {
    findById: async (id: string) => users.find((u) => u.id === id) ?? null,
    list: async (f?: UserFilter) =>
      users.filter((u) => (f?.bidangId ? u.bidangId === f.bidangId : true) && (f?.aktif ? u.aktif : true)),
  } as unknown as IUserRepository;
}

function notifRepo() {
  const created: CreateNotificationDTO[] = [];
  const repo = {
    create: async (data: CreateNotificationDTO) => {
      created.push(data);
      return Notification.create({
        id: `n-${created.length}`,
        judul: data.judul,
        teks: data.teks,
        dibaca: false,
        userId: data.userId,
        ticketId: data.ticketId ?? null,
        createdAt: new Date(),
      });
    },
  } as unknown as INotificationRepository;
  return { repo, created };
}

function waRepo() {
  const created: CreateWaNotificationDTO[] = [];
  const existing = new Set<string>();
  const repo = {
    create: async (data: CreateWaNotificationDTO) => {
      created.push(data);
      return WaNotification.create({
        id: `wa-${created.length}`,
        reminderId: null,
        phone: data.phone,
        menaraPegawaiId: data.menaraPegawaiId,
        topic: data.topic,
        message: data.message,
        status: "QUEUED",
        idempotencyKey: data.idempotencyKey,
        lastError: null,
        sentAt: null,
        ticketId: data.ticketId ?? null,
        recipientUserId: data.recipientUserId ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    },
    findByIdempotencyKey: async (key: string) => (existing.has(key) ? ({} as WaNotification) : null),
    setReminderId: async () => undefined,
    markFailed: async () => undefined,
  } as unknown as IWaNotificationRepository;
  return { repo, created, existing };
}

function notifier() {
  const sent: SendNotificationInput[] = [];
  const n: INotifier = {
    send: async (input) => {
      sent.push(input);
      return { id: `rem-${sent.length}`, status: "QUEUED" };
    },
  };
  return { notifier: n, sent };
}

function setup(rows: SlaCandidate[], now: Date, users = [user("a-1"), user("a-2")]) {
  const sla = new FakeSlaRepo(rows);
  const notif = notifRepo();
  const wa = waRepo();
  const gateway = notifier();
  const events: { event: NotifEvent; data: Record<string, unknown> }[] = [];
  const uc = new ProcessTicketSla(
    sla,
    userRepo(users),
    notif.repo,
    wa.repo,
    gateway.notifier,
    "https://suaraku.test/",
    async (event, data) => {
      events.push({ event, data });
    },
    () => now,
  );
  return { uc, sla, notif, events, wa, sent: gateway.sent };
}

describe("ProcessTicketSla", () => {
  it("tidak melakukan apa pun untuk tiket yang masih aman", async () => {
    const { uc, sla, notif, events } = setup([candidate()], jam(3));
    const res = await uc.execute();
    assertOk(res);
    const summary = res.value;
    expect(summary).toEqual({ diperiksa: 1, mendekati: 0, terlampaui: 0, pengingat: 0, notifikasi: 0, waDiantrekan: 0, waGagal: 0 });
    expect(sla.claims).toHaveLength(0);
    expect(notif.created).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  it("peringatan mendekati tenggat ke semua petugas bidang bila belum ditugaskan", async () => {
    const { uc, notif, events } = setup([candidate()], jam(8.5));
    const res = await uc.execute();
    assertOk(res);
    const summary = res.value;
    expect(summary.mendekati).toBe(1);
    expect(notif.created.map((n) => n.userId)).toEqual(["a-1", "a-2"]);
    expect(notif.created[0]).toMatchObject({
      judul: "Tenggat tiket TKT-2026-0001 segera tiba",
      ticketId: "t-1",
    });
    expect(notif.created[0]?.teks).toContain("sekitar 2 jam");
    expect(events).toHaveLength(0);
  });

  it("lewat tenggat: hanya ke penanggung jawab dan memicu webhook SLA_TERLAMPAUI", async () => {
    const { uc, notif, events } = setup([candidate({ assigneeId: "a-2" })], jam(11));
    const res = await uc.execute();
    assertOk(res);
    const summary = res.value;
    expect(summary.terlampaui).toBe(1);
    expect(notif.created.map((n) => n.userId)).toEqual(["a-2"]);
    expect(events).toEqual([
      {
        event: "SLA_TERLAMPAUI",
        data: {
          ticketId: "t-1",
          kode: "TKT-2026-0001",
          judul: "AC ruang rapat mati",
          prioritas: "TINGGI",
          status: "DIPROSES",
          tenggatAt: jam(10).toISOString(),
          ditugaskan: true,
        },
      },
    ]);
  });

  it("penanggung jawab nonaktif → kembali ke petugas bidang yang aktif", async () => {
    const { uc, notif } = setup(
      [candidate({ assigneeId: "x-1" })],
      jam(11),
      [user("x-1", false), user("a-1")],
    );
    const res = await uc.execute();
    assertOk(res);
    expect(notif.created.map((n) => n.userId)).toEqual(["a-1"]);
  });

  it("pengingat ulang tanpa webhook kedua", async () => {
    const row = candidate({ slaTerlampauiAt: jam(11), slaPengingatAt: jam(11), slaMendekatiAt: jam(9) });
    const { uc, notif, events } = setup([row], jam(36));
    const res = await uc.execute();
    assertOk(res);
    const summary = res.value;
    expect(summary.pengingat).toBe(1);
    expect(notif.created[0]?.judul).toBe("Pengingat: tiket TKT-2026-0001 masih lewat tenggat");
    expect(notif.created[0]?.teks).toContain("1 hari");
    expect(events).toHaveLength(0);
  });

  it("klaim yang kalah (cron tumpang tindih) tidak mengirim apa pun", async () => {
    const { uc, sla, notif, events } = setup([candidate()], jam(11));
    sla.refuse.add("t-1");
    const res = await uc.execute();
    assertOk(res);
    const summary = res.value;
    expect(summary).toEqual({ diperiksa: 1, mendekati: 0, terlampaui: 0, pengingat: 0, notifikasi: 0, waDiantrekan: 0, waGagal: 0 });
    expect(notif.created).toHaveLength(0);
    expect(events).toHaveLength(0);
  });

  it("WhatsApp ke penerima yang bisa dihubungi, dengan kunci per tahap dan tautan tiket", async () => {
    const users = [
      user("a-1", true, { menaraPegawaiId: "mp-1" }),
      user("a-2", true, { nomorWa: "62811" }),
      user("a-3"),
    ];
    const { uc, wa, sent } = setup([candidate()], jam(11), users);
    const res = await uc.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ notifikasi: 3, waDiantrekan: 2, waGagal: 0 });
    expect(sent.map(menaraIdOf)).toEqual(["mp-1", undefined]);
    expect(sent.map(phoneOf)).toEqual([undefined, "62811"]);
    expect(sent[0]).toMatchObject({ topic: "Layanan Tiket", priority: "normal" });
    expect(sent[0]?.message).toContain("https://suaraku.test/tiket/TKT-2026-0001");
    expect(wa.created.map((r) => r.idempotencyKey)).toEqual([
      "suaraku:sla:t-1:terlampaui:a-1",
      "suaraku:sla:t-1:terlampaui:a-2",
    ]);
  });

  it("WhatsApp pengingat memakai nomor tahap dan dilewati bila kuncinya sudah ada", async () => {
    const row = candidate({
      assigneeId: "a-1",
      slaTerlampauiAt: jam(11),
      slaPengingatAt: jam(11),
      slaMendekatiAt: jam(9),
      slaPengingatKe: 1,
    });
    const { uc, wa, sent } = setup([row], jam(60), [user("a-1", true, { nomorWa: "62811" })]);
    wa.existing.add("suaraku:sla:t-1:pengingat-2:a-1");
    const res = await uc.execute();
    assertOk(res);
    expect(res.value).toMatchObject({ pengingat: 1, notifikasi: 1, waDiantrekan: 0 });
    expect(sent).toHaveLength(0);
  });

  it("satu penanggung jawab dikirimi WhatsApp dengan prioritas segera", async () => {
    const { uc, sent } = setup(
      [candidate({ assigneeId: "a-1" })],
      jam(8.5),
      [user("a-1", true, { nomorWa: "62811" })],
    );
    const res = await uc.execute();
    assertOk(res);
    expect(sent[0]).toMatchObject({ priority: "urgent" });
  });
});
