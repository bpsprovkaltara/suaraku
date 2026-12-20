import { describe, it, expect } from "bun:test";

import { Bidang } from "@/core/entities/Bidang";
import { User } from "@/core/entities/User";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type { ITicketRepository, TicketContext } from "@/core/repositories/ITicketRepository";
import type { IUserRepository, UserFilter } from "@/core/repositories/IUserRepository";
import type {
  CreateWaNotificationDTO,
  IWaNotificationRepository,
} from "@/core/repositories/IWaNotificationRepository";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import { WaNotification } from "@/core/entities/WaNotification";
import { NotifyNewTicketAdmins } from "@/core/use-cases/notifications/NotifyNewTicketAdmins";
import { isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeAdmin(id: string, nomorWa: string | null, aktif = true): User {
  return makeHandler(id, "ADMIN", nomorWa, aktif);
}

function makePegawai(id: string, nomorWa: string | null, aktif = true): User {
  return makeHandler(id, "PEGAWAI", nomorWa, aktif);
}

function makeHandler(
  id: string,
  role: "ADMIN" | "PEGAWAI",
  nomorWa: string | null,
  aktif = true,
): User {
  return User.create({
    id,
    nama: `${role} ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "hash",
    roles: [role],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa,
    aktif,
    bidangId: "b-1",
    foto: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

const CONTEXT: TicketContext = {
  id: "t-1",
  kode: "TKT-2026-0001",
  status: "BARU",
  pelaporId: "p-1",
  assigneeId: null,
  bidangId: "b-1",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
};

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

function makeBidangRepo(): IBidangRepository {
  return { findById: async () => makeBidang() } as unknown as IBidangRepository;
}

function makeUserRepo(admins: User[]): IUserRepository {
  return {
    list: async (filter?: UserFilter) => {
      // Penerima kini berbasis bidang (ADMIN + PEGAWAI bidang), bukan role tunggal.
      expect(filter?.role).toBeUndefined();
      expect(filter?.bidangId).toBe("b-1");
      expect(filter?.aktif).toBe(true);
      // Repo memfilter aktif; kembalikan hanya yang aktif untuk meniru perilaku DB.
      return admins.filter((a) => a.aktif);
    },
  } as unknown as IUserRepository;
}

type WaRepoSpy = {
  repo: IWaNotificationRepository;
  created: CreateWaNotificationDTO[];
  reminderIds: string[];
  failures: string[];
  existingKeys: Set<string>;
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
            message: "x",
            status: "QUEUED",
            idempotencyKey: key,
            lastError: null,
            sentAt: null,
            ticketId: "t-1",
            recipientUserId: null,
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
        message: "x",
        status: "QUEUED",
        idempotencyKey,
        lastError: null,
        sentAt: null,
        ticketId: "t-1",
        recipientUserId: null,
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
  return { repo, created, reminderIds, failures, existingKeys };
}

function makeNotifier(opts: { failOn?: string } = {}): {
  notifier: INotifier;
  sent: SendNotificationInput[];
} {
  const sent: SendNotificationInput[] = [];
  let n = 0;
  const notifier: INotifier = {
    send: async (input) => {
      sent.push(input);
      if (opts.failOn && input.phone === opts.failOn) throw new Error("unknown_user");
      n += 1;
      return { id: `rem-${n}`, status: "QUEUED" };
    },
  };
  return { notifier, sent };
}

const APP_URL = "https://suaraku.test";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("NotifyNewTicketAdmins", () => {
  it("kirim ke tiap admin aktif bernomor dengan idempotencyKey benar", async () => {
    const admins = [makeAdmin("a1", "081111"), makeAdmin("a2", "6282222")];
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo(admins),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "SEDANG" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ recipients: 2, queued: 2, failed: 0 });
    expect(sent.map((s) => s.phone)).toEqual(["081111", "6282222"]);
    expect(sent.map((s) => s.idempotencyKey)).toEqual([
      "suaraku:tiket:t-1:a1",
      "suaraku:tiket:t-1:a2",
    ]);
    expect(sent[0].callbackUrl).toBe(`${APP_URL}/api/webhooks/new-reminder`);
    expect(sent[0].message).toContain("TKT-2026-0001");
    expect(wa.reminderIds).toEqual(["wa-1:rem-1", "wa-2:rem-2"]);
  });

  it("termasuk pegawai bidang sebagai penerima (bukan hanya admin)", async () => {
    const recipients = [makeAdmin("a1", "081111"), makePegawai("p2", "082222")];
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo(recipients),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "SEDANG" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ recipients: 2, queued: 2, failed: 0 });
    expect(sent.map((s) => s.phone)).toEqual(["081111", "082222"]);
    expect(sent.map((s) => s.idempotencyKey)).toEqual([
      "suaraku:tiket:t-1:a1",
      "suaraku:tiket:t-1:p2",
    ]);
  });

  it("lewati admin tanpa nomor dan admin non-aktif", async () => {
    const admins = [
      makeAdmin("a1", "081111"),
      makeAdmin("a2", null),
      makeAdmin("a3", "083333", false),
    ];
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo(admins),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "TINGGI" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ recipients: 1, queued: 1, failed: 0 });
    expect(sent.map((s) => s.phone)).toEqual(["081111"]);
  });

  it("tanpa admin bernomor: tidak kirim, tidak throw", async () => {
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo([makeAdmin("a1", null)]),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "RENDAH" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.recipients).toBe(0);
    expect(sent).toHaveLength(0);
    expect(wa.created).toHaveLength(0);
  });

  it("gagal kirim ke satu admin tidak menghentikan yang lain & tidak throw", async () => {
    const admins = [makeAdmin("a1", "081111"), makeAdmin("a2", "6282222")];
    const wa = makeWaRepo();
    const { notifier } = makeNotifier({ failOn: "081111" });
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo(admins),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "SEDANG" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ recipients: 2, queued: 1, failed: 1 });
    expect(wa.failures).toHaveLength(1);
    expect(wa.failures[0]).toContain("unknown_user");
    expect(wa.reminderIds).toEqual(["wa-2:rem-1"]);
  });

  it("idempoten: lewati admin yang idempotencyKey-nya sudah ada", async () => {
    const admins = [makeAdmin("a1", "081111"), makeAdmin("a2", "6282222")];
    const wa = makeWaRepo(["suaraku:tiket:t-1:a1"]);
    const { notifier, sent } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(),
      makeUserRepo(admins),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "t-1", judul: "Tes", prioritas: "SEDANG" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value).toEqual({ recipients: 2, queued: 1, failed: 0 });
    expect(sent.map((s) => s.phone)).toEqual(["6282222"]);
  });

  it("tiket tidak ditemukan: aman, recipients 0", async () => {
    const wa = makeWaRepo();
    const { notifier } = makeNotifier();
    const uc = new NotifyNewTicketAdmins(
      makeTicketRepo(null),
      makeUserRepo([makeAdmin("a1", "081111")]),
      makeBidangRepo(),
      wa.repo,
      notifier,
      APP_URL,
    );

    const res = await uc.execute({ ticketId: "missing", judul: "Tes", prioritas: "SEDANG" });

    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.recipients).toBe(0);
  });
});
