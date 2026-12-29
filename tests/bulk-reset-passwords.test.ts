import { describe, it, expect } from "bun:test";

import { User } from "@/core/entities/User";
import { WaNotification } from "@/core/entities/WaNotification";
import type { IUserRepository, UpdateUserDTO, UserFilter } from "@/core/repositories/IUserRepository";
import type {
  CreateWaNotificationDTO,
  IWaNotificationRepository,
} from "@/core/repositories/IWaNotificationRepository";
import type { INotifier, SendNotificationInput } from "@/core/ports/INotifier";
import type { IPasswordHasher } from "@/core/ports/IPasswordHasher";
import { BulkResetPasswords } from "@/core/use-cases/users/BulkResetPasswords";
import { isOk } from "@/shared-kernel/result";
import { menaraIdOf, phoneOf } from "./helpers/wa-recipient";

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function makeUser(
  id: string,
  nomorWa: string | null,
  aktif = true,
  roles: ("PEGAWAI" | "ADMIN" | "SUPERADMIN" | "PIMPINAN")[] = ["PEGAWAI"],
  menaraPegawaiId: string | null = null,
): User {
  return User.create({
    id,
    nama: `User ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "old-hash",
    roles,
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa,
    aktif,
    bidangId: null,
    foto: null,
    menaraPegawaiId,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

type UserRepoSpy = {
  repo: IUserRepository;
  updates: { id: string; data: UpdateUserDTO }[];
};

function makeUserRepo(users: User[]): UserRepoSpy {
  const updates: { id: string; data: UpdateUserDTO }[] = [];
  const repo: IUserRepository = {
    list: async (filter?: UserFilter) => {
      let result = users;
      if (filter?.aktif !== undefined) result = result.filter((u) => u.aktif === filter.aktif);
      return result;
    },
    findById: async () => null,
    findByUsername: async () => null,
    findByEmail: async () => null,
    create: async () => { throw new Error("not implemented"); },
    update: async (id, data) => {
      updates.push({ id, data });
      // Return a mutated user (simulated)
      const u = users.find((u) => u.id === id)!;
      return u.update({ passwordHash: data.passwordHash ?? u.passwordHash, mustChangePassword: data.mustChangePassword ?? u.mustChangePassword });
    },
  };
  return { repo, updates };
}

type WaRepoSpy = {
  repo: IWaNotificationRepository;
  created: CreateWaNotificationDTO[];
  reminderIds: string[];
  failures: string[];
};

function makeWaRepo(): WaRepoSpy {
  const created: CreateWaNotificationDTO[] = [];
  const reminderIds: string[] = [];
  const failures: string[] = [];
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
    findByIdempotencyKey: async () => null,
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
        ticketId: null,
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
  return { repo, created, reminderIds, failures };
}

function makeHasher(): IPasswordHasher {
  return {
    hash: async (plain) => `hashed:${plain}`,
    verify: async (plain, hash) => hash === `hashed:${plain}`,
  };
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
      if (opts.failOn && phoneOf(input) === opts.failOn) throw new Error("send_failed");
      n += 1;
      return { id: `rem-${n}`, status: "QUEUED" };
    },
  };
  return { notifier, sent };
}

const APP_URL = "https://suaraku.test";
const GEN_PASSWORD = () => "TmpPass123";

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe("BulkResetPasswords", () => {
  it("(a) user tanpa nomorWa dilewati — tidak direset, tidak ada WA dibuat", async () => {
    const users = [
      makeUser("u1", "081111111111"),
      makeUser("u2", null),          // tanpa WA → dilewati
      makeUser("u3", ""),            // string kosong → dilewati
    ];
    const { repo, updates } = makeUserRepo(users);
    const wa = makeWaRepo();
    const { notifier } = makeNotifier();

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-x");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;

    expect(res.value.dilewati).toBe(2);
    expect(res.value.reset).toBe(1);
    expect(res.value.total).toBe(3); // candidates (u1, u2, u3) — actor-x excluded anyway

    // Hanya u1 yang direset
    expect(updates).toHaveLength(1);
    expect(updates[0].id).toBe("u1");
    // Hanya satu WA dibuat
    expect(wa.created).toHaveLength(1);
    expect(wa.created[0].phone).toBe("081111111111");
  });

  it("(b) actor (actorId) tidak termasuk dalam kandidat reset", async () => {
    const actor = makeUser("actor-self", "081999999999", true, ["SUPERADMIN"]);
    const other = makeUser("u1", "081111111111");
    const { repo, updates } = makeUserRepo([actor, other]);
    const wa = makeWaRepo();
    const { notifier } = makeNotifier();

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-self");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;

    // actor-self harus dikecualikan
    expect(res.value.total).toBe(1); // hanya u1
    expect(updates.map((u) => u.id)).not.toContain("actor-self");
    expect(updates.map((u) => u.id)).toContain("u1");
  });

  it("(c) tiap target mendapat update passwordHash baru dan mustChangePassword:true", async () => {
    const users = [makeUser("u1", "081111111111"), makeUser("u2", "082222222222")];
    const { repo, updates } = makeUserRepo(users);
    const wa = makeWaRepo();
    const { notifier } = makeNotifier();

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    await uc.execute("actor-x");

    expect(updates).toHaveLength(2);
    for (const upd of updates) {
      expect(upd.data.mustChangePassword).toBe(true);
      expect(upd.data.passwordHash).toBe("hashed:TmpPass123");
    }
  });

  it("(d) notifier sukses → terkirim++ dan setReminderId dipanggil", async () => {
    const users = [makeUser("u1", "081111111111"), makeUser("u2", "082222222222")];
    const { repo } = makeUserRepo(users);
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-x");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;

    expect(res.value.terkirim).toBe(2);
    expect(res.value.gagal).toBe(0);
    expect(sent).toHaveLength(2);
    expect(sent[0].callbackUrl).toBe(`${APP_URL}/api/webhooks/new-reminder`);
    // setReminderId dipanggil untuk tiap WA
    expect(wa.reminderIds).toHaveLength(2);
    expect(wa.reminderIds[0]).toMatch(/^wa-1:rem-1$/);
    expect(wa.reminderIds[1]).toMatch(/^wa-2:rem-2$/);
    // Password sementara tidak disimpan, di sini maupun di new-reminder.
    expect(sent.every((s) => s.sensitive === true)).toBe(true);
    expect(sent[0].message).toContain(GEN_PASSWORD());
    expect(wa.created.every((c) => c.message === "[isi pesan disembunyikan]")).toBe(true);
  });

  it("(e) notifier throw → gagal++ dan markFailed dipanggil, execute tidak throw", async () => {
    const users = [makeUser("u1", "081111111111"), makeUser("u2", "082222222222")];
    const { repo } = makeUserRepo(users);
    const wa = makeWaRepo();
    const { notifier } = makeNotifier({ failOn: "081111111111" });

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-x");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;

    expect(res.value.terkirim).toBe(1);
    expect(res.value.gagal).toBe(1);
    // markFailed dipanggil untuk u1
    expect(wa.failures).toHaveLength(1);
    expect(wa.failures[0]).toContain("send_failed");
    // setReminderId hanya untuk u2 yang berhasil
    expect(wa.reminderIds).toHaveLength(1);
  });

  it("(f) total hitungan konsisten: total = reset + dilewati; terkirim + gagal = reset", async () => {
    const users = [
      makeUser("u1", "081111111111"),
      makeUser("u2", null),            // dilewati
      makeUser("u3", "083333333333"),
    ];
    const { repo } = makeUserRepo(users);
    const wa = makeWaRepo();
    // u1 gagal, u3 sukses
    const { notifier } = makeNotifier({ failOn: "081111111111" });

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-x");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;

    const { total, reset, terkirim, gagal, dilewati } = res.value;
    expect(total).toBe(3);
    expect(reset + dilewati).toBe(total);
    expect(terkirim + gagal).toBe(reset);
  });

  it("(g) user tertaut Menara tanpa nomor lokal tetap direset dan dikirimi lewat ID Menara", async () => {
    const users = [makeUser("u1", null, true, ["PEGAWAI"], "peg-1")];
    const { repo, updates } = makeUserRepo(users);
    const wa = makeWaRepo();
    const { notifier, sent } = makeNotifier();

    const uc = new BulkResetPasswords(repo, makeHasher(), wa.repo, notifier, APP_URL, GEN_PASSWORD);
    const res = await uc.execute("actor-x");

    expect(isOk(res)).toBe(true);
    if (!isOk(res)) return;
    expect(res.value).toMatchObject({ reset: 1, terkirim: 1, dilewati: 0 });
    expect(updates[0].id).toBe("u1");
    expect(sent[0].recipient).toEqual({ menaraPegawaiId: "peg-1" });
    expect(menaraIdOf(sent[0])).toBe("peg-1");
    expect(sent[0].topic).toBe("Akun Suaraku");
    expect(wa.created[0].phone).toBeNull();
  });
});
