import { describe, expect, it } from "bun:test";

import {
  shareTokenDariNext,
  votingMembukaPendaftaran,
} from "@/core/services/voting/share-registration";

describe("shareTokenDariNext", () => {
  it("mengambil token dari /v/s/<token>", () => {
    expect(shareTokenDariNext("/v/s/abc234defg")).toBe("abc234defg");
  });

  it("menolak next kosong atau bukan tautan voting", () => {
    expect(shareTokenDariNext(null)).toBeNull();
    expect(shareTokenDariNext("")).toBeNull();
    expect(shareTokenDariNext("/beranda")).toBeNull();
    expect(shareTokenDariNext("/voting/abc234defg")).toBeNull();
  });

  it("menolak path tambahan, query, huruf besar atau karakter lain", () => {
    expect(shareTokenDariNext("/v/s/abc234defg/opengraph-image")).toBeNull();
    expect(shareTokenDariNext("/v/s/abc234defg?x=1")).toBeNull();
    expect(shareTokenDariNext("/v/s/ABC234DEFG")).toBeNull();
    expect(shareTokenDariNext("/v/s/../admin")).toBeNull();
    expect(shareTokenDariNext("//evil.example/v/s/abc234defg")).toBeNull();
    expect(shareTokenDariNext("/v/s/ab")).toBeNull();
  });
});

describe("votingMembukaPendaftaran", () => {
  const now = new Date("2026-08-15T00:00:00Z");

  it("terbuka sebelum berakhir", () => {
    expect(
      votingMembukaPendaftaran(
        { berakhirPada: new Date("2026-08-31T00:00:00Z"), ditutupPaksaPada: null },
        now,
      ),
    ).toBe(true);
  });

  it("tertutup tepat pada atau setelah waktu berakhir", () => {
    expect(votingMembukaPendaftaran({ berakhirPada: now, ditutupPaksaPada: null }, now)).toBe(false);
  });

  it("tertutup bila ditutup paksa", () => {
    expect(
      votingMembukaPendaftaran(
        {
          berakhirPada: new Date("2026-08-31T00:00:00Z"),
          ditutupPaksaPada: new Date("2026-08-10T00:00:00Z"),
        },
        now,
      ),
    ).toBe(false);
  });
});
