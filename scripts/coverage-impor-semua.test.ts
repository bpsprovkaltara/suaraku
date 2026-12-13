/**
 * Hanya dijalankan oleh scripts/coverage-gate.ts. `bun test --coverage` tidak
 * melaporkan berkas yang tidak pernah di-import, sehingga penyebut menyusut;
 * run ini memuat semua berkas dalam cakupan supaya daftar barisnya tercatat.
 * Hit dari run ini TIDAK dipakai (import saja menjalankan baris top-level).
 */
import { it } from "bun:test";
import { Glob } from "bun";
import { dalamCakupan } from "./coverage-scope";

const berkas = [
  ...new Glob("src/**/*.ts").scanSync("."),
  ...new Glob("src/**/*.tsx").scanSync("."),
]
  .filter(dalamCakupan)
  .sort();

it("memuat semua berkas dalam cakupan", async () => {
  const gagal: string[] = [];
  for (const f of berkas) {
    try {
      await import(`${process.cwd()}/${f}`);
    } catch (e) {
      gagal.push(`${f} :: ${(e as Error).message.slice(0, 100)}`);
    }
  }
  // Berkas yang gagal dimuat (mis. next/font di luar Next) tidak terhitung; gate mencetaknya.
  console.log(`COVERAGE_IMPOR ok=${berkas.length - gagal.length} gagal=${gagal.length}`);
  for (const g of gagal) console.log(`COVERAGE_IMPOR_GAGAL ${g}`);
}, 120_000);
