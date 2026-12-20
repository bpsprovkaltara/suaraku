import { describe, it, expect } from "bun:test";
import { ok, err, isOk, isErr } from "@/shared-kernel/result";

describe("Result<T,E>", () => {
  it("ok membungkus nilai sukses", () => {
    const r = ok(42);
    expect(r.ok).toBe(true);
    expect(r.value).toBe(42);
    expect(isOk(r)).toBe(true);
    expect(isErr(r)).toBe(false);
  });

  it("err membungkus kegagalan", () => {
    const r = err("gagal");
    expect(r.ok).toBe(false);
    expect(r.error).toBe("gagal");
    expect(isErr(r)).toBe(true);
    expect(isOk(r)).toBe(false);
  });
});
