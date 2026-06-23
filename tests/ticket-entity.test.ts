import { describe, it, expect } from "vitest";
import { Ticket, type TicketProps } from "@/core/entities/Ticket";
import { ValidationError } from "@/core/errors";

function baseProps(overrides: Partial<TicketProps> = {}): TicketProps {
  return {
    id: "t-1",
    kode: "TKT-001",
    judul: "Printer rusak di lantai 2",
    deskripsi: "Printer di ruang IPDS tidak bisa mencetak sejak pagi.",
    prioritas: "SEDANG",
    status: "BARU",
    visibilitas: "PRIVAT",
    lokasi: null,
    rating: null,
    ulasan: null,
    views: 0,
    kategoriId: "k-1",
    pelaporId: "u-1",
    assigneeId: null,
    createdAt: new Date("2026-01-01"),
    updatedAt: new Date("2026-01-01"),
    ...overrides,
  };
}

describe("Ticket entity", () => {
  it("create memvalidasi invarian judul & deskripsi", () => {
    expect(() => Ticket.create(baseProps({ judul: "ab" }))).toThrow(ValidationError);
    expect(() => Ticket.create(baseProps({ deskripsi: "pendek" }))).toThrow(ValidationError);
    expect(Ticket.create(baseProps()).kode).toBe("TKT-001");
  });

  it("state machine status: hanya transisi legal", () => {
    expect(Ticket.canChangeStatus("BARU", "DIPROSES")).toBe(true);
    expect(Ticket.canChangeStatus("BARU", "SELESAI")).toBe(false);
    expect(Ticket.canChangeStatus("TERTUNDA", "DIPROSES")).toBe(true);
    expect(() => Ticket.create(baseProps()).changeStatus("SELESAI")).toThrow(ValidationError);
  });

  it("changeStatus mengembalikan instance baru (immutable)", () => {
    const t = Ticket.create(baseProps());
    const t2 = t.changeStatus("DIPROSES");
    expect(t.status).toBe("BARU");
    expect(t2.status).toBe("DIPROSES");
  });

  it("assignTo menolak tiket yang sudah ditugaskan", () => {
    const t = Ticket.create(baseProps({ assigneeId: "admin-1" }));
    expect(() => t.assignTo("admin-2")).toThrow(ValidationError);
  });

  it("closeWithRating hanya dari SELESAI dan rating 1–5", () => {
    const open = Ticket.create(baseProps());
    expect(() => open.closeWithRating(5, null)).toThrow(ValidationError);

    const done = Ticket.create(baseProps({ status: "SELESAI" }));
    const closed = done.closeWithRating(4, "Cepat ditangani");
    expect(closed.status).toBe("DITUTUP");
    expect(closed.toJSON().rating).toBe(4);

    expect(() => done.closeWithRating(6, null)).toThrow(ValidationError);
  });
});
