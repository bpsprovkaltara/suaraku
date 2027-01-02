import { Prisma } from "@/generated/prisma/client";

const TABEL = { TKT: Prisma.raw('"Ticket"'), ASP: Prisma.raw('"Aspirasi"') } as const;

/**
 * Kode berikutnya, mis. TKT-2027-0001. Panggil di dalam transaksi yang juga
 * membuat barisnya: baris penghitung terkunci sampai transaksi selesai, jadi
 * pembuatan bersamaan mengantre dan nomor yang dihapus tidak dipakai lagi.
 * GREATEST mengikuti baris yang ditulis di luar fungsi ini (seed, versi lama).
 */
export async function kodeBerikutnya(
  tx: Prisma.TransactionClient,
  jenis: keyof typeof TABEL,
): Promise<string> {
  const awalan = `${jenis}-${new Date().getFullYear()}-`;
  const [baris] = await tx.$queryRaw<{ terakhir: number }[]>`
    INSERT INTO "NomorKode" ("awalan", "terakhir")
    SELECT ${awalan}::text, COALESCE(MAX(SUBSTRING("kode" FROM '[0-9]+$')::int), 0) + 1
    FROM ${TABEL[jenis]}
    WHERE "kode" ~ ('^' || ${awalan}::text || '[0-9]{1,9}$')
    ON CONFLICT ("awalan") DO UPDATE
      SET "terakhir" = GREATEST("NomorKode"."terakhir" + 1, EXCLUDED."terakhir")
    RETURNING "terakhir"`;
  return awalan + String(baris!.terakhir).padStart(4, "0");
}
