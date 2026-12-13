import { describe, expect, it } from "bun:test";

import { searchQuerySchema } from "@/shared/validations/search.validation";
import { assertSuccess } from "./helpers/assert-result";

describe("searchQuerySchema", () => {
  it("menerima q valid dan limit opsional", () => {
    const parsed = searchQuerySchema.safeParse({ q: "vpn" });
    expect(parsed.success).toBe(true);
    assertSuccess(parsed);
    expect(parsed.data.q).toBe("vpn");
    expect(parsed.data.limit).toBeUndefined();
  });

  it("men-trim spasi dan menerima limit numerik (coerce)", () => {
    const parsed = searchQuerySchema.safeParse({ q: "  vpn  ", limit: "5" });
    expect(parsed.success).toBe(true);
    assertSuccess(parsed);
    expect(parsed.data.q).toBe("vpn");
    expect(parsed.data.limit).toBe(5);
  });

  it("menolak q kosong setelah trim", () => {
    const parsed = searchQuerySchema.safeParse({ q: "   " });
    expect(parsed.success).toBe(false);
  });

  it("menolak q lebih dari 100 karakter", () => {
    const parsed = searchQuerySchema.safeParse({ q: "a".repeat(101) });
    expect(parsed.success).toBe(false);
  });

  it("menolak limit non-numeric atau di luar rentang", () => {
    expect(searchQuerySchema.safeParse({ q: "x", limit: "abc" }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "x", limit: 0 }).success).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "x", limit: 21 }).success).toBe(false);
  });

  it("menerima limit batas atas (20)", () => {
    expect(searchQuerySchema.safeParse({ q: "x", limit: 20 }).success).toBe(true);
  });
});
