import { describe, it, expect } from "bun:test";

import { Bidang } from "@/core/entities/Bidang";
import { User } from "@/core/entities/User";
import { WaNotification } from "@/core/entities/WaNotification";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { ITicketRepository, TicketContext } from "@/core/repositories/ITicketRepository";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import type {
  CreateWaNotificationDTO,
  IWaNotificationRepository,
} from "@/core/repositories/IWaNotificationRepository";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import { NotifyTicketReporter } from "@/core/use-cases/notifications/NotifyTicketReporter";
import { isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";
import { menaraIdOf, phoneOf } from "./helpers/wa-recipient";

const APP_URL = "https://suaraku.test";

const CONTEXT: TicketContext = {
  id: "t-1",
  kode: "TKT-2026-0001",
  status: "DIPROSES",
  pelaporId: "p-1",
  assigneeId: "a-1",
  bidangId: "b-1",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  tenggatAt: null,
  tertundaSejak: null,
  diselesaikanAt: null,
};

function makePelapor(nomorWa: string | null, menaraPegawaiId: string | null = null): User {
  return User.create({
    id: "p-1",
    nama: "Pelapor Satu",
    nipBps: null,
    nip: null,
    username: "pelapor",
    passwordHash: "hash",
    roles: ["PEGAWAI"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa,
    aktif: true,
    bidangId: null,
    foto: null,
    menaraPegawaiId,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function makeBidang(): Bidang {
  return Bidang.create({
    id: "b-1",
    slug: "ti",
    label: "TI",
    namaLengkap: "Teknologi Informasi",
    color: "214 89% 45%",
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function makeTicketRepo(ctx: TicketContext | null = CONTEXT): ITicketRepository {
  return { findContextById: async () => ctx } as unknown as ITicketRepository;
}

function makeUserRepo(pelapor: User | null): IUserRepository {
  return { findById: async () => pelapor } as unknown as IUserRepository;
}

function makeBidangRepo(): IBidangRepository {
  return { findById: async () => makeBidang() } as unknown as IBidangRepository;
}

type WaRepoSpy = {
  repo: IWaNotificationRepository;
  created: CreateWaNotificationDTO[];
  reminderIds: string[];
  failures: string[];
};

function makeWaRepo(existing: string[] = []): WaRepoSpy {
  const created: CreateWaNotificationDTO[] = [];
  const reminderIds: string[] = [];
  const failures: string[] = [];
  const existingKeys = new Set(existing);
  let seq = 0;
  const repo: IWaNotificationRepository = {
    create: async (data) => {
      created.push(data);
      seq += 1;
      return WaNotification.create({
        id: `wa-${seq}`,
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
    findByIdempotencyKey: async (key) =>
      existingKeys.has(key)
        ? WaNotification.create({
            id: "wa-existing",
            reminderId: "rem-existing",
            phone: "62800",
            menaraPegawaiId: null,
            topic: null,
            message: "x",
            status: "QUEUED",
            idempotencyKey: key,
            lastError: null,
            sentAt: null,
            ticketId: "t-1",
            recipientUserId: "p-1",
            createdAt: new Date(),
            updatedAt: new Date(),
          })
        : null,
    findById: async () => null,
    resetForRetry: async (id, idempotencyKey) =>
      WaNotification.create({
        id,
        reminderId: null,
        phone: "62800",
        menaraPegawaiId: null,
        topic: null,
        message: "x",
        status: "QUEUED",
        idempotencyKey,
        lastError: null,
        sentAt: null,
        ticketId: "t-1",
        recipientUserId: "p-1",
        createdAt: new Date(),
        updatedAt: new Date(),
      }),
    setReminderId: async (id, reminderId) => {
      reminderIds.push(`${id}:${reminderId}`);
    },
    markFailed: async (id, error) => {
      failures.push(`${id}:${error}`);
    },
    updateStatusByReminderId: async () => undefined,
    list: async () => [],
    statusCounts: async () => ({ total: 0, QUEUED: 0, SENT: 0, FAILED: 0, EXPIRED: 0 }),
  };
  return { repo, created, reminderIds, failures };
}

function makeNotifier(opts: { fail?: boolean } = {}): {
  notifier: INotifier;
  sent: SendNotificationInput[];
} {
  const sent: SendNotificationInput[] = [];
  const notifier: INotifier = {
    send: async (input) => {
      sent.push(input);
      if (opts.fail) throw new Error("send_failed");
      return { id: "rem-1", status: "QUEUED" };
    },
  };
  return { notifier, sent };
}

function build(
  pelapor: User | null,
  wa = makeWaRepo(),
  notifier = makeNotifier(),
  ctx: TicketContext | null = CONTEXT,
) {
  const uc = new NotifyTicketReporter(
    makeTicketRepo(ctx),
    makeUserRepo(pelapor),
    makeBidangRepo(),
    wa.repo,
    notifier.notifier,
    APP_URL,
  );
  return { uc, wa, notifier };
}

describe("NotifyTicketReporter", () => {
  it("DIPROSES: kirim ke pelapor dengan template & callback benar", async () => {
    const { uc, wa, notifier } = build(makePelapor("081234"));
    const res = await uc.execute({ ticketId: "t-1", event: "DIPROSES", judul: "AC rusak" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ sent: true, skipped: null });
    expect(notifier.sent).toHaveLength(1);
    expect(phoneOf(notifier.sent[0])).toBe("081234");
    expect(notifier.sent[0].idempotencyKey).toBe("suaraku:tiket:t-1:pelapor:DIPROSES");
    expect(notifier.sent[0].callbackUrl).toBe(`${APP_URL}/api/webhooks/new-reminder`);
    expect(notifier.sent[0].message).toContain("sedang diproses");
    expect(wa.created[0].recipientUserId).toBe("p-1");
    expect(wa.reminderIds).toEqual(["wa-1:rem-1"]);
  });

  it("ASSIGNED: idempotencyKey menyertakan assigneeId", async () => {
    const { uc, notifier } = build(makePelapor("081234"));
    await uc.execute({
      ticketId: "t-1",
      event: "ASSIGNED",
      judul: "AC rusak",
      assigneeName: "Budi",
      assigneeId: "a-1",
    });
    expect(notifier.sent[0].idempotencyKey).toBe("suaraku:tiket:t-1:pelapor:ASSIGNED:a-1");
    expect(notifier.sent[0].message).toContain("Budi");
  });

  it("SELESAI: pesan meminta konfirmasi & penilaian", async () => {
    const { uc, notifier } = build(makePelapor("081234"));
    await uc.execute({ ticketId: "t-1", event: "SELESAI", judul: "AC rusak" });
    expect(notifier.sent[0].message).toContain("penilaian");
  });

  it("pelapor tanpa nomor: tidak kirim, tidak throw", async () => {
    const { uc, wa, notifier } = build(makePelapor(null));
    const res = await uc.execute({ ticketId: "t-1", event: "DIPROSES", judul: "x" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.skipped).toBe("no-phone");
    expect(notifier.sent).toHaveLength(0);
    expect(wa.created).toHaveLength(0);
  });

  it("idempoten: lewati bila key sudah ada", async () => {
    const wa = makeWaRepo(["suaraku:tiket:t-1:pelapor:DIPROSES"]);
    const { uc, notifier } = build(makePelapor("081234"), wa);
    const res = await uc.execute({ ticketId: "t-1", event: "DIPROSES", judul: "x" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.skipped).toBe("duplicate");
    expect(notifier.sent).toHaveLength(0);
  });

  it("gagal kirim: dicatat sebagai gagal, tidak throw", async () => {
    const wa = makeWaRepo();
    const { uc } = build(makePelapor("081234"), wa, makeNotifier({ fail: true }));
    const res = await uc.execute({ ticketId: "t-1", event: "DIPROSES", judul: "x" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.sent).toBe(false);
    expect(wa.failures).toHaveLength(1);
    expect(wa.failures[0]).toContain("send_failed");
  });

  it("tiket tidak ditemukan: aman", async () => {
    const { uc, notifier } = build(makePelapor("081234"), makeWaRepo(), makeNotifier(), null);
    const res = await uc.execute({ ticketId: "missing", event: "DIPROSES", judul: "x" });
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.skipped).toBe("no-ticket");
    expect(notifier.sent).toHaveLength(0);
  });

  it("pelapor tertaut Menara: dialamatkan dengan ID Menara, urgent, tanpa nomor", async () => {
    const { uc, wa, notifier } = build(makePelapor(null, "peg-9"));
    const res = await uc.execute({ ticketId: "t-1", event: "SELESAI", judul: "AC rusak" });

    assertOk(res);
    expect(res.value).toEqual({ sent: true, skipped: null });
    expect(notifier.sent[0].recipient).toEqual({ menaraPegawaiId: "peg-9" });
    expect(menaraIdOf(notifier.sent[0])).toBe("peg-9");
    expect(notifier.sent[0].priority).toBe("urgent");
    expect(notifier.sent[0].topic).toBe("Layanan Tiket");
    expect(wa.created[0].phone).toBeNull();
    expect(wa.created[0].menaraPegawaiId).toBe("peg-9");
  });
});
