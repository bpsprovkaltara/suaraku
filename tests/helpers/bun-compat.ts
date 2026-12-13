/**
 * Padanan helper Vitest yang tidak ada di `bun:test` Bun 1.4.x (pola sama
 * dengan menara, ADR 0003 project-rules). Impor eksplisit, bukan monkeypatch
 * `vi`, supaya TypeScript dan pembaca tahu asalnya. Hapus berkas ini begitu
 * Bun stabil menyediakan `vi.hoisted`/`vi.mocked`/`vi.stubEnv` sendiri.
 */
import type { Mock } from "bun:test";

/** Padanan `vi.hoisted`: `mock.module` Bun memakai live binding, jadi cukup dijalankan. */
export const hoisted = <T>(fn: () => T): T => fn();

/** Padanan `vi.mocked`: hanya penyempitan tipe, tanpa efek runtime. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- batasan generik fungsi, sama seperti tipe vi.mocked
export const mocked = <T extends (...args: any[]) => any>(fn: T): Mock<T> => fn as unknown as Mock<T>;

const envAsli = new Map<string, string | undefined>();
/** Padanan `vi.stubEnv`; pulihkan dengan `unstubAllEnvs()`. */
export function stubEnv(nama: string, nilai: string): void {
  if (!envAsli.has(nama)) envAsli.set(nama, process.env[nama]);
  process.env[nama] = nilai;
}
/** Padanan `vi.unstubAllEnvs`. */
export function unstubAllEnvs(): void {
  for (const [nama, asli] of envAsli) {
    if (asli === undefined) delete process.env[nama];
    else process.env[nama] = asli;
  }
  envAsli.clear();
}
