import { describe, expect, it } from "bun:test";

import {
  castBallotSchema,
  createVotingSchema,
  updateVotingSchema,
} from "@/shared/validations/voting.validation";

const valid = {
  judul: "Penghargaan Triwulan III",
  deskripsi: null,
  mulaiPada: "2026-08-20T00:00:00.000Z",
  berakhirPada: "2026-08-31T00:00:00.000Z",
  kategori: [
    {
      label: "Pegawai Terbaik",
      deskripsi: null,
      minPilih: 1,
      maxPilih: 1,
      urutan: 0,
      kandidatIds: ["u-1", "u-2"],
    },
  ],
};

describe("createVotingSchema", () => {
  it("payload sah lolos", () => {
    expect(createVotingSchema.safeParse(valid).success).toBe(true);
  });

  it("berakhirPada sebelum mulaiPada ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      berakhirPada: "2026-08-01T00:00:00.000Z",
    });
    expect(res.success).toBe(false);
  });

  it("maxPilih kurang dari minPilih ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], minPilih: 3, maxPilih: 2 }],
    });
    expect(res.success).toBe(false);
  });

  it("kandidat kurang dari 2 ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], kandidatIds: ["u-1"] }],
    });
    expect(res.success).toBe(false);
  });

  it("kandidat ganda ditolak", () => {
    const res = createVotingSchema.safeParse({
      ...valid,
      kategori: [{ ...valid.kategori[0], kandidatIds: ["u-1", "u-1"] }],
    });
    expect(res.success).toBe(false);
  });

  it("kategori kosong ditolak", () => {
    expect(createVotingSchema.safeParse({ ...valid, kategori: [] }).success).toBe(false);
  });
});

describe("updateVotingSchema", () => {
  it("payload parsial (hanya judul) lolos", () => {
    expect(updateVotingSchema.safeParse({ judul: "Judul Baru" }).success).toBe(
      true,
    );
  });

  it("kategori dengan id (existing) lolos", () => {
    const res = updateVotingSchema.safeParse({
      kategori: [{ ...valid.kategori[0], id: "k-1" }],
    });
    expect(res.success).toBe(true);
  });

  it("kategori tanpa id (kategori baru) tetap lolos", () => {
    const res = updateVotingSchema.safeParse({ kategori: [valid.kategori[0]] });
    expect(res.success).toBe(true);
  });

  it("berakhirPada <= mulaiPada saat keduanya dikirim ditolak", () => {
    const res = updateVotingSchema.safeParse({
      mulaiPada: "2026-08-20T00:00:00.000Z",
      berakhirPada: "2026-08-01T00:00:00.000Z",
    });
    expect(res.success).toBe(false);
  });
});

describe("castBallotSchema", () => {
  it("satu kandidat lolos", () => {
    expect(castBallotSchema.safeParse({ kandidatIds: ["c-1"] }).success).toBe(true);
  });

  it("array kosong ditolak — tidak ada penarikan suara", () => {
    expect(castBallotSchema.safeParse({ kandidatIds: [] }).success).toBe(false);
  });
});