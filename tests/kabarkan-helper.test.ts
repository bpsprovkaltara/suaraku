import { beforeEach, describe, expect, it, mock } from "bun:test";

const mocks = { kabar: { tiketBaru: mock() }, kirim: mock() };

mock.module("@/application/composition/notifikasi", () => ({
  resolveKabarkanKejadianTiket: () => mocks.kabar,
  resolveKirimKirimanTertunda: () => ({ execute: mocks.kirim }),
}));

const { kabarkanTiket, kirimSetelahRespons } = await import("@/application/notifications/kabarkan");

beforeEach(() => {
  mocks.kabar.tiketBaru.mockReset();
  mocks.kirim.mockReset();
});

describe("kabarkanTiket", () => {
  it("menjalankan kejadian dengan KabarkanKejadianTiket", async () => {
    mocks.kabar.tiketBaru.mockResolvedValue({ notifikasi: 1, push: 1, wa: 0 });
    await kabarkanTiket("tiket baru", { ticketId: "t-1" }, (k) => k.tiketBaru("t-1"));
    expect(mocks.kabar.tiketBaru).toHaveBeenCalledWith("t-1");
  });

  it("kegagalan menyusun notifikasi tidak dilempar ke aksi tiket", async () => {
    mocks.kabar.tiketBaru.mockRejectedValue(new Error("db putus"));
    await kabarkanTiket("tiket baru", { ticketId: "t-1" }, (k) => k.tiketBaru("t-1"));
    expect(mocks.kirim).not.toHaveBeenCalled();
  });

  it("di luar konteks permintaan, pengiriman diserahkan ke cron tanpa melempar", () => {
    expect(() => kirimSetelahRespons()).not.toThrow();
    expect(mocks.kirim).not.toHaveBeenCalled();
  });
});
