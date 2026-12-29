import { describe, expect, it } from "bun:test";

import { Notification } from "@/core/entities/Notification";
import { User } from "@/core/entities/User";
import type { IBidangRepository } from "@/core/repositories/IBidangRepository";
import type {
  CreateNotificationDTO,
  INotificationRepository,
} from "@/core/repositories/INotificationRepository";
import type { ITicketRepository, TicketContext } from "@/core/repositories/ITicketRepository";
import type { IUserRepository, UserFilter } from "@/core/repositories/IUserRepository";
import { Bidang } from "@/core/entities/Bidang";
import { NotifyNewTicketInternal } from "@/core/use-cases/notifications/NotifyNewTicketInternal";
import { NotifyTicketAssigneeInternal } from "@/core/use-cases/notifications/NotifyTicketAssigneeInternal";
import { NotifyTicketReporterInternal } from "@/core/use-cases/notifications/NotifyTicketReporterInternal";
import { isOk } from "@/shared-kernel/result";

const CONTEXT: TicketContext = {
  id: "t-1",
  kode: "TKT-2026-0001",
  status: "BARU",
  pelaporId: "p-1",
  assigneeId: null,
  bidangId: "b-1",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  tenggatAt: null,
  tertundaSejak: null,
  diselesaikanAt: null,
};

function makeHandler(id: string): User {
  return User.create({
    id,
    nama: `Handler ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "hash",
    roles: ["ADMIN"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: null,
    aktif: true,
    bidangId: "b-1",
    foto: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function makePelapor(): User {
  return User.create({
    id: "p-1",
    nama: "Pelapor",
    nipBps: null,
    nip: null,
    username: "pelapor",
    passwordHash: "hash",
    roles: ["PEGAWAI"],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: null,
    aktif: true,
    bidangId: null,
    foto: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

function makeNotifRepoSpy() {
  const created: CreateNotificationDTO[] = [];
  const repo: INotificationRepository = {
    create: async (data) => {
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
    findById: async () => null,
    listByUser: async () => [],
    countUnread: async () => 0,
    markRead: async (id) =>
      Notification.create({
        id,
        judul: "x",
        teks: "y",
        dibaca: true,
        userId: "u",
        ticketId: null,
        createdAt: new Date(),
      }),
    markAllRead: async () => 0,
  };
  return { repo, created };
}

describe("NotifyNewTicketInternal", () => {
  it("membuat notifikasi untuk semua penanggung jawab bidang", async () => {
    const { repo, created } = makeNotifRepoSpy();
    const uc = new NotifyNewTicketInternal(
      { findContextById: async () => CONTEXT } as unknown as ITicketRepository,
      {
        list: async (filter?: UserFilter) => {
          expect(filter?.bidangId).toBe("b-1");
          return [makeHandler("h-1"), makeHandler("h-2")];
        },
      } as unknown as IUserRepository,
      {
        findById: async () =>
          Bidang.create({
            id: "b-1",
            slug: "ti",
            label: "TI",
            namaLengkap: "Teknologi Informasi",
            color: "214 89% 45%",
            createdAt: new Date(),
            updatedAt: new Date(),
          }),
      } as unknown as IBidangRepository,
      repo,
    );

    const result = await uc.execute({
      ticketId: "t-1",
      judul: "Printer rusak",
      prioritas: "SEDANG",
    });

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;
    expect(result.value).toEqual({ recipients: 2, created: 2 });
    expect(created).toHaveLength(2);
    expect(created[0]?.judul).toBe("Tiket baru: TKT-2026-0001");
    expect(created[0]?.ticketId).toBe("t-1");
  });
});

describe("NotifyTicketReporterInternal", () => {
  it("membuat notifikasi ke pelapor saat tiket selesai", async () => {
    const { repo, created } = makeNotifRepoSpy();
    const uc = new NotifyTicketReporterInternal(
      { findContextById: async () => CONTEXT } as unknown as ITicketRepository,
      { findById: async () => makePelapor() } as unknown as IUserRepository,
      repo,
    );

    const result = await uc.execute({
      ticketId: "t-1",
      event: "SELESAI",
      judul: "Printer rusak",
    });

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;
    expect(result.value.created).toBe(true);
    expect(created).toHaveLength(1);
    expect(created[0]?.userId).toBe("p-1");
    expect(created[0]?.judul).toBe("Tiket TKT-2026-0001 selesai");
  });
});

describe("NotifyTicketAssigneeInternal", () => {
  it("membuat notifikasi ke penanggung jawab yang ditugaskan", async () => {
    const { repo, created } = makeNotifRepoSpy();
    const uc = new NotifyTicketAssigneeInternal(
      { findContextById: async () => CONTEXT } as unknown as ITicketRepository,
      { findById: async () => makeHandler("h-1") } as unknown as IUserRepository,
      repo,
    );

    const result = await uc.execute({
      ticketId: "t-1",
      judul: "Printer rusak",
      assigneeId: "h-1",
    });

    expect(isOk(result)).toBe(true);
    if (!isOk(result)) return;
    expect(result.value.created).toBe(true);
    expect(created[0]?.userId).toBe("h-1");
    expect(created[0]?.judul).toBe("Penugasan tiket TKT-2026-0001");
  });
});
