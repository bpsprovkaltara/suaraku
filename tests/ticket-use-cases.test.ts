import { describe, it, expect, beforeEach } from "bun:test";

import type { Actor } from "@/core/auth/Actor";
import type { TicketStatus } from "@/core/entities/enums";
import type {
  AnalyticsOverview,
  AttachmentRecord,
  CreateAttachmentDTO,
  InboxStats,
  ITicketRepository,
  MonthlyReport,
  PaginatedResult,
  TicketAttachmentDTO,
  TicketContext,
  TicketDetailDTO,
  TicketEventInput,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import { Ticket } from "@/core/entities/Ticket";
import { User } from "@/core/entities/User";
import type { Role } from "@/core/entities/enums";
import type { IUserRepository } from "@/core/repositories/IUserRepository";
import { AssignTicket } from "@/core/use-cases/tickets/AssignTicket";
import { ChangeTicketStatus } from "@/core/use-cases/tickets/ChangeTicketStatus";
import { CloseTicketWithRating } from "@/core/use-cases/tickets/CloseTicketWithRating";
import { AddTicketReply } from "@/core/use-cases/tickets/AddTicketReply";
import { UploadTicketAttachment } from "@/core/use-cases/tickets/UploadTicketAttachment";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import { GetTicketDetail } from "@/core/use-cases/tickets/GetTicketDetail";
import { isErr, isOk } from "@/shared-kernel/result";
import { assertOk } from "./helpers/assert-result";
import type { SlaPatch } from "@/core/services/tickets/sla-policy";

function ctx(overrides: Partial<TicketContext> = {}): TicketContext {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    status: "BARU",
    pelaporId: "owner",
    assigneeId: null,
    bidangId: "b-1",
    createdAt: new Date("2026-01-01T00:00:00.000Z"),
    tenggatAt: null,
    tertundaSejak: null,
    diselesaikanAt: null,
    ...overrides,
  };
}

function detail(overrides: Partial<TicketDetailDTO> = {}): TicketDetailDTO {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    judul: "Judul tiket uji",
    status: "BARU",
    prioritas: "SEDANG",
    updatedAt: "2026-01-01T00:00:00.000Z",
    rating: null,
    sla: null,
    kategori: { slug: "ti", label: "TI", icon: null, bidangColor: "0 0% 0%" },
    assignee: null,
    deskripsi: "Deskripsi panjang yang valid.",
    lokasi: null,
    ulasan: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    bidangLabel: "IPDS",
    pelaporId: "owner",
    bidangId: "b-1",
    pelapor: { nama: "Pelapor", inisial: "P" },
    attachments: [],
    events: [],
    ...overrides,
  };
}

// Minimal in-memory repo; writes are recorded, unused reads throw.
class FakeTicketRepo implements ITicketRepository {
  context: TicketContext | null = ctx();
  detailRow: TicketDetailDTO | null = detail();
  events: TicketEventInput[] = [];
  statusChanges: { id: string; next: TicketStatus }[] = [];
  slaPatches: (SlaPatch | undefined)[] = [];
  closed: { id: string; rating: number; ulasan: string | null }[] = [];
  handlerReply = false;

  async create(): Promise<Ticket> {
    throw new Error("unused");
  }
  async findContextByKode(): Promise<TicketContext | null> {
    return this.context;
  }
  async findContextById(): Promise<TicketContext | null> {
    return this.context;
  }
  async applyStatusChange(
    id: string,
    next: TicketStatus,
    event: TicketEventInput,
    sla?: SlaPatch,
  ): Promise<void> {
    this.statusChanges.push({ id, next });
    this.slaPatches.push(sla);
    this.events.push(event);
  }
  async assign(_id: string, _assigneeId: string, event: TicketEventInput): Promise<void> {
    this.events.push(event);
  }
  async addEvent(_id: string, event: TicketEventInput): Promise<string> {
    this.events.push(event);
    return `evt-${this.events.length}`;
  }
  async hasHandlerReply(): Promise<boolean> {
    return this.handlerReply;
  }
  async findEventById(id: string): Promise<{ id: string; ticketId: string } | null> {
    return { id, ticketId: this.context?.id ?? "t-1" };
  }
  async close(
    id: string,
    data: { rating: number; ulasan: string | null },
    event: TicketEventInput,
  ): Promise<void> {
    this.closed.push({ id, ...data });
    this.events.push(event);
  }
  async addAttachment(
    _ticketId: string,
    data: CreateAttachmentDTO,
  ): Promise<TicketAttachmentDTO> {
    return {
      id: "att-1",
      namaFile: data.namaFile,
      mime: data.mime,
      size: data.size,
      createdAt: new Date().toISOString(),
      uploadedBy: { nama: "Uploader", inisial: "U" },
    };
  }
  async countAttachments(): Promise<number> {
    return 0;
  }
  async findAttachmentById(): Promise<AttachmentRecord | null> {
    return null;
  }
  async getDetailByKode(): Promise<TicketDetailDTO | null> {
    return this.detailRow;
  }
  async listMine(): Promise<TicketRowDTO[]> {
    throw new Error("unused");
  }
  async listInbox(): Promise<PaginatedResult<TicketRowDTO>> {
    throw new Error("unused");
  }
  async update(): Promise<Ticket> {
    throw new Error("unused");
  }
  async delete(): Promise<void> {
    throw new Error("unused");
  }
  async countMyActive(): Promise<number> {
    throw new Error("unused");
  }
  async countInboxOpen(): Promise<number> {
    throw new Error("unused");
  }
  async inboxStats(): Promise<InboxStats> {
    throw new Error("unused");
  }
  async analyticsOverview(): Promise<AnalyticsOverview> {
    throw new Error("unused");
  }
  async monthlyReport(): Promise<MonthlyReport> {
    throw new Error("unused");
  }
}

const admin: Actor = { id: "admin-1", role: "ADMIN", bidangId: "b-1" };
const owner: Actor = { id: "owner", role: "PEGAWAI", bidangId: null };

function makeUser(id: string, role: Role, bidangId: string | null, aktif = true): User {
  return User.create({
    id,
    nama: `User ${id}`,
    nipBps: null,
    nip: null,
    username: id,
    passwordHash: "hash",
    roles: [role],
    mustChangePassword: false,
    inisial: null,
    unitKerja: null,
    nomorWa: "62800",
    aktif,
    bidangId,
    foto: null,
    menaraPegawaiId: null,
    email: null,
    jenisKelamin: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
}

class FakeUserRepo implements IUserRepository {
  constructor(private readonly users: User[]) {}
  async create(): Promise<User> {
    throw new Error("unused");
  }
  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }
  async findByUsername(): Promise<User | null> {
    return null;
  }
  async findByEmail(): Promise<User | null> {
    return null;
  }
  async list(): Promise<User[]> {
    return this.users;
  }
  async update(): Promise<User> {
    throw new Error("unused");
  }
}

let repo: FakeTicketRepo;
beforeEach(() => {
  repo = new FakeTicketRepo();
});

describe("ChangeTicketStatus", () => {
  it("admin bidang cocok + transisi legal → sukses & event tercatat", async () => {
    repo.context = ctx({ status: "BARU" });
    const res = await new ChangeTicketStatus(repo).execute(admin, "TKT-2026-0001", "DIPROSES");
    expect(isOk(res)).toBe(true);
    expect(repo.statusChanges).toEqual([{ id: "t-1", next: "DIPROSES" }]);
  });

  it("menjeda jam SLA saat TERTUNDA lalu menggeser tenggat saat dilanjutkan", async () => {
    const jeda = new Date("2026-01-02T00:00:00.000Z");
    repo.context = ctx({ status: "DIPROSES", tenggatAt: new Date("2026-01-03T00:00:00.000Z") });
    await new ChangeTicketStatus(repo, () => jeda).execute(admin, "TKT-2026-0001", "TERTUNDA");
    expect(repo.slaPatches.at(-1)).toEqual({ tertundaSejak: jeda });

    repo.context = ctx({
      status: "TERTUNDA",
      tenggatAt: new Date("2026-01-03T00:00:00.000Z"),
      tertundaSejak: jeda,
    });
    const lanjut = new Date("2026-01-02T06:00:00.000Z");
    await new ChangeTicketStatus(repo, () => lanjut).execute(admin, "TKT-2026-0001", "DIPROSES");
    expect(repo.slaPatches.at(-1)).toEqual({
      tenggatAt: new Date("2026-01-03T06:00:00.000Z"),
      tertundaSejak: null,
    });
  });

  it("admin bidang lain → AUTHORIZATION", async () => {
    repo.context = ctx({ bidangId: "b-2" });
    const res = await new ChangeTicketStatus(repo).execute(admin, "TKT-2026-0001", "DIPROSES");
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
    expect(repo.statusChanges).toHaveLength(0);
  });

  it("transisi ilegal → VALIDATION", async () => {
    repo.context = ctx({ status: "BARU" });
    const res = await new ChangeTicketStatus(repo).execute(admin, "TKT-2026-0001", "SELESAI");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("menandai SELESAI tanpa jawaban petugas → VALIDATION", async () => {
    repo.context = ctx({ status: "DIPROSES" });
    repo.handlerReply = false;
    const res = await new ChangeTicketStatus(repo).execute(admin, "TKT-2026-0001", "SELESAI");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(repo.statusChanges).toHaveLength(0);
  });

  it("menandai SELESAI setelah ada jawaban petugas → sukses", async () => {
    repo.context = ctx({ status: "DIPROSES" });
    repo.handlerReply = true;
    const res = await new ChangeTicketStatus(repo).execute(admin, "TKT-2026-0001", "SELESAI");
    expect(isOk(res)).toBe(true);
    expect(repo.statusChanges).toEqual([{ id: "t-1", next: "SELESAI" }]);
  });

  it("tiket tidak ada → NOT_FOUND", async () => {
    repo.context = null;
    const res = await new ChangeTicketStatus(repo).execute(admin, "X", "DIPROSES");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });
});

describe("AssignTicket (delegasi)", () => {
  it("admin menugaskan pegawai bidang yang sama → sukses & event mencatat nama", async () => {
    repo.context = ctx({ bidangId: "b-1" });
    const users = new FakeUserRepo([makeUser("peg-1", "PEGAWAI", "b-1")]);
    const res = await new AssignTicket(repo, users).execute(admin, "TKT-2026-0001", "peg-1");
    expect(isOk(res)).toBe(true);
    expect(repo.events[0]).toMatchObject({ tipe: "STATUS" });
    expect(repo.events[0].teks).toContain("User peg-1");
  });

  it("target di luar bidang tiket → VALIDATION", async () => {
    repo.context = ctx({ bidangId: "b-1" });
    const users = new FakeUserRepo([makeUser("adm-2", "ADMIN", "b-2")]);
    const res = await new AssignTicket(repo, users).execute(admin, "TKT-2026-0001", "adm-2");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
    expect(repo.events).toHaveLength(0);
  });

  it("target tidak aktif → VALIDATION", async () => {
    repo.context = ctx({ bidangId: "b-1" });
    const users = new FakeUserRepo([makeUser("peg-1", "PEGAWAI", "b-1", false)]);
    const res = await new AssignTicket(repo, users).execute(admin, "TKT-2026-0001", "peg-1");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("pegawai handler tidak boleh mendelegasikan → AUTHORIZATION", async () => {
    repo.context = ctx({ bidangId: "b-1" });
    const pegawai: Actor = { id: "peg-x", role: "PEGAWAI", bidangId: "b-1" };
    const users = new FakeUserRepo([makeUser("peg-1", "PEGAWAI", "b-1")]);
    const res = await new AssignTicket(repo, users).execute(pegawai, "TKT-2026-0001", "peg-1");
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
    expect(repo.events).toHaveLength(0);
  });

  it("tiket tidak ada → NOT_FOUND", async () => {
    repo.context = null;
    const users = new FakeUserRepo([makeUser("peg-1", "PEGAWAI", "b-1")]);
    const res = await new AssignTicket(repo, users).execute(admin, "X", "peg-1");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });
});

describe("CloseTicketWithRating", () => {
  it("pelapor menutup tiket SELESAI dengan rating → sukses", async () => {
    repo.context = ctx({ status: "SELESAI", pelaporId: "owner" });
    const res = await new CloseTicketWithRating(repo).execute(owner, "TKT-2026-0001", 5, " bagus ");
    expect(isOk(res)).toBe(true);
    expect(repo.closed).toEqual([{ id: "t-1", rating: 5, ulasan: "bagus" }]);
  });

  it("bukan pelapor → AUTHORIZATION", async () => {
    repo.context = ctx({ status: "SELESAI", pelaporId: "someone-else" });
    const res = await new CloseTicketWithRating(repo).execute(owner, "TKT-2026-0001", 5, null);
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
  });

  it("status belum SELESAI → CONFLICT", async () => {
    repo.context = ctx({ status: "DIPROSES", pelaporId: "owner" });
    const res = await new CloseTicketWithRating(repo).execute(owner, "TKT-2026-0001", 5, null);
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });

  it("rating di luar 1–5 → VALIDATION", async () => {
    repo.context = ctx({ status: "SELESAI", pelaporId: "owner" });
    const res = await new CloseTicketWithRating(repo).execute(owner, "TKT-2026-0001", 6, null);
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });
});

describe("AddTicketReply", () => {
  it("pelapor membalas tiket terbuka → event KOMENTAR tercatat", async () => {
    repo.context = ctx({ status: "DIPROSES", pelaporId: "owner" });
    const res = await new AddTicketReply(repo).execute(owner, "TKT-2026-0001", "halo");
    expect(isOk(res)).toBe(true);
    expect(repo.events[0]).toMatchObject({ tipe: "KOMENTAR", teks: "halo" });
  });

  it("balasan kosong → VALIDATION", async () => {
    const res = await new AddTicketReply(repo).execute(owner, "TKT-2026-0001", "   ");
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("orang luar (bukan owner / handler) → AUTHORIZATION", async () => {
    repo.context = ctx({ status: "DIPROSES", pelaporId: "owner", bidangId: "b-9" });
    const intruder: Actor = { id: "intruder", role: "PEGAWAI", bidangId: null };
    const res = await new AddTicketReply(repo).execute(intruder, "TKT-2026-0001", "halo");
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
  });

  it("tiket DITUTUP → CONFLICT", async () => {
    repo.context = ctx({ status: "DITUTUP", pelaporId: "owner" });
    const res = await new AddTicketReply(repo).execute(owner, "TKT-2026-0001", "halo");
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });
});

describe("GetTicketDetail authz", () => {
  it("pelapor boleh → ok", async () => {
    repo.detailRow = detail({ pelaporId: "owner" });
    const res = await new GetTicketDetail(repo).execute(owner, "TKT-2026-0001");
    expect(isOk(res)).toBe(true);
  });

  it("pegawai lain → AUTHORIZATION", async () => {
    repo.detailRow = detail({ pelaporId: "owner", bidangId: "b-1" });
    const intruder: Actor = { id: "intruder", role: "PEGAWAI", bidangId: null };
    const res = await new GetTicketDetail(repo).execute(intruder, "TKT-2026-0001");
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
  });

  it("tiket tidak ada → NOT_FOUND", async () => {
    repo.detailRow = null;
    const res = await new GetTicketDetail(repo).execute(owner, "X");
    expect(isErr(res) && res.error.code).toBe("NOT_FOUND");
  });
});

describe("GetTicketDetail redaksi SUPERADMIN", () => {
  it("STATUS event oleh SUPERADMIN → user dihapus, teks tetap", async () => {
    repo.detailRow = detail({
      pelaporId: "owner",
      events: [
        {
          id: "evt-1",
          tipe: "STATUS",
          teks: "Tiket ditugaskan kepada Margareta Herumarwati, S.Psi.",
          createdAt: "2026-01-01T00:00:00.000Z",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
          attachments: [],
        },
      ],
    });
    const res = await new GetTicketDetail(repo).execute(owner, "TKT-2026-0001");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.events[0].user).toBeNull();
    expect(res.value.events[0].teks).toBe("Tiket ditugaskan kepada Margareta Herumarwati, S.Psi.");
  });

  it("STATUS event oleh ADMIN → user tetap ada", async () => {
    repo.detailRow = detail({
      pelaporId: "owner",
      events: [
        {
          id: "evt-1",
          tipe: "STATUS",
          teks: "Status diubah menjadi DIPROSES.",
          createdAt: "2026-01-01T00:00:00.000Z",
          user: { nama: "Admin Bidang", inisial: "AB", role: "ADMIN", bidangColor: "0 0% 0%" },
          attachments: [],
        },
      ],
    });
    const res = await new GetTicketDetail(repo).execute(owner, "TKT-2026-0001");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.events[0].user?.nama).toBe("Admin Bidang");
  });

  it("KOMENTAR oleh SUPERADMIN → user tetap ada", async () => {
    repo.detailRow = detail({
      pelaporId: "owner",
      events: [
        {
          id: "evt-1",
          tipe: "KOMENTAR",
          teks: "Mohon lampirkan foto kondisi.",
          createdAt: "2026-01-01T00:00:00.000Z",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
          attachments: [],
        },
      ],
    });
    const res = await new GetTicketDetail(repo).execute(owner, "TKT-2026-0001");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.events[0].user?.nama).toBe("Super Admin");
  });

  it("campuran event → hanya SUPERADMIN non-KOMENTAR yang dihapus", async () => {
    repo.detailRow = detail({
      pelaporId: "owner",
      events: [
        {
          id: "evt-1",
          tipe: "STATUS",
          teks: "Tiket ditugaskan kepada Pegawai A.",
          createdAt: "2026-01-01T00:00:00.000Z",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
          attachments: [],
        },
        {
          id: "evt-2",
          tipe: "KOMENTAR",
          teks: "Balasan superadmin",
          createdAt: "2026-01-01T01:00:00.000Z",
          user: { nama: "Super Admin", inisial: "SA", role: "SUPERADMIN", bidangColor: null },
          attachments: [],
        },
        {
          id: "evt-3",
          tipe: "STATUS",
          teks: "Status diubah menjadi SELESAI.",
          createdAt: "2026-01-01T02:00:00.000Z",
          user: { nama: "Pegawai A", inisial: "PA", role: "PEGAWAI", bidangColor: "0 0% 0%" },
          attachments: [],
        },
      ],
    });
    const res = await new GetTicketDetail(repo).execute(owner, "TKT-2026-0001");
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.events[0].user).toBeNull();
    expect(res.value.events[1].user?.nama).toBe("Super Admin");
    expect(res.value.events[2].user?.nama).toBe("Pegawai A");
  });
});

class FakeStorage implements IFileStorage {
  async save() {
    return { path: "t-1/fake.pdf" };
  }
  async read() {
    return Buffer.from("file");
  }
  async delete() {}
}

const sampleFile = {
  namaFile: "bukti.pdf",
  mime: "application/pdf",
  size: 1024,
  buffer: Buffer.from("%PDF"),
};

describe("UploadTicketAttachment", () => {
  it("pelapor mengunggah lampiran pada tiket terbuka → sukses", async () => {
    repo.context = ctx({ status: "DIPROSES", pelaporId: "owner" });
    const res = await new UploadTicketAttachment(repo, new FakeStorage()).execute(
      owner,
      "TKT-2026-0001",
      sampleFile,
    );
    expect(isOk(res)).toBe(true);
    assertOk(res);
    expect(res.value.namaFile).toBe("bukti.pdf");
  });

  it("tipe berkas tidak didukung → VALIDATION", async () => {
    repo.context = ctx({ status: "BARU", pelaporId: "owner" });
    const res = await new UploadTicketAttachment(repo, new FakeStorage()).execute(owner, "TKT-2026-0001", {
      ...sampleFile,
      namaFile: "malware.exe",
      mime: "application/zip",
      buffer: Buffer.from([0x00, 0x01, 0x02, 0x03]),
    });
    expect(isErr(res) && res.error.code).toBe("VALIDATION");
  });

  it("orang luar → AUTHORIZATION", async () => {
    repo.context = ctx({ status: "DIPROSES", pelaporId: "owner", bidangId: "b-9" });
    const intruder: Actor = { id: "intruder", role: "PEGAWAI", bidangId: null };
    const res = await new UploadTicketAttachment(repo, new FakeStorage()).execute(
      intruder,
      "TKT-2026-0001",
      sampleFile,
    );
    expect(isErr(res) && res.error.code).toBe("AUTHORIZATION");
  });

  it("tiket DITUTUP → CONFLICT", async () => {
    repo.context = ctx({ status: "DITUTUP", pelaporId: "owner" });
    const res = await new UploadTicketAttachment(repo, new FakeStorage()).execute(
      owner,
      "TKT-2026-0001",
      sampleFile,
    );
    expect(isErr(res) && res.error.code).toBe("CONFLICT");
  });
});
