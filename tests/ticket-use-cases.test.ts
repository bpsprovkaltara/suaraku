import { describe, it, expect, beforeEach } from "vitest";

import type { Actor } from "@/core/auth/Actor";
import type { TicketStatus } from "@/core/entities/enums";
import type {
  AnalyticsOverview,
  AttachmentRecord,
  CreateAttachmentDTO,
  InboxStats,
  ITicketRepository,
  PaginatedResult,
  TicketAttachmentDTO,
  TicketContext,
  TicketDetailDTO,
  TicketEventInput,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import { Ticket } from "@/core/entities/Ticket";
import { ChangeTicketStatus } from "@/core/use-cases/tickets/ChangeTicketStatus";
import { CloseTicketWithRating } from "@/core/use-cases/tickets/CloseTicketWithRating";
import { AddTicketReply } from "@/core/use-cases/tickets/AddTicketReply";
import { UploadTicketAttachment } from "@/core/use-cases/tickets/UploadTicketAttachment";
import type { IFileStorage } from "@/core/repositories/IFileStorage";
import { GetTicketDetail } from "@/core/use-cases/tickets/GetTicketDetail";
import { isErr, isOk } from "@/shared-kernel/result";

function ctx(overrides: Partial<TicketContext> = {}): TicketContext {
  return {
    id: "t-1",
    kode: "TKT-2026-0001",
    status: "BARU",
    pelaporId: "owner",
    assigneeId: null,
    bidangId: "b-1",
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
  closed: { id: string; rating: number; ulasan: string | null }[] = [];

  async create(): Promise<Ticket> {
    throw new Error("unused");
  }
  async findContextByKode(): Promise<TicketContext | null> {
    return this.context;
  }
  async findContextById(): Promise<TicketContext | null> {
    return this.context;
  }
  async applyStatusChange(id: string, next: TicketStatus, event: TicketEventInput): Promise<void> {
    this.statusChanges.push({ id, next });
    this.events.push(event);
  }
  async assign(_id: string, _assigneeId: string, event: TicketEventInput): Promise<void> {
    this.events.push(event);
  }
  async addEvent(_id: string, event: TicketEventInput): Promise<void> {
    this.events.push(event);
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
}

const admin: Actor = { id: "admin-1", role: "ADMIN", bidangId: "b-1" };
const owner: Actor = { id: "owner", role: "PEGAWAI", bidangId: null };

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

  it("tiket tidak ada → NOT_FOUND", async () => {
    repo.context = null;
    const res = await new ChangeTicketStatus(repo).execute(admin, "X", "DIPROSES");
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
    if (isOk(res)) expect(res.value.namaFile).toBe("bukti.pdf");
  });

  it("tipe berkas tidak didukung → VALIDATION", async () => {
    repo.context = ctx({ status: "BARU", pelaporId: "owner" });
    const res = await new UploadTicketAttachment(repo, new FakeStorage()).execute(owner, "TKT-2026-0001", {
      ...sampleFile,
      mime: "application/zip",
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
