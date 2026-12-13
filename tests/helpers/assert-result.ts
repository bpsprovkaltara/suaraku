/**
 * Penegasan yang sekaligus mempersempit tipe. Menggantikan
 * `if (isOk(res)) expect(...)`, yang lulus diam-diam bila hasilnya cabang lain
 * (TESTING.md §5b, `no-conditional-expect`).
 */
import { expect } from "bun:test";

export function assertOk<R extends { ok: boolean }>(r: R): asserts r is Extract<R, { ok: true }> {
  expect(r).toMatchObject({ ok: true });
}

export function assertErr<R extends { ok: boolean }>(r: R): asserts r is Extract<R, { ok: false }> {
  expect(r).toMatchObject({ ok: false });
}

/** Untuk hasil `safeParse` Zod. */
export function assertSuccess<R extends { success: boolean }>(r: R): asserts r is Extract<R, { success: true }> {
  expect(r).toMatchObject({ success: true });
}
