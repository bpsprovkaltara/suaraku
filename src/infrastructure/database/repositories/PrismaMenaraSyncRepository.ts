import { randomUUID } from "node:crypto";

import type {
  IMenaraSyncRepository,
  MenaraSyncRun,
  MenaraSyncStateSnapshot,
} from "@/core/repositories/IMenaraSyncRepository";
import type { MenaraPegawaiRecord } from "@/core/ports/IMenaraDirectory";
import type { MenaraLinkCandidate, MenaraProfilePatch } from "@/core/use-cases/menara/menara-merge";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/infrastructure/database/prisma/client";
import { logError } from "@/infrastructure/logging/logger";

// Kepemilikan run dijaga compare-and-set pada satu baris MenaraSyncState, plus
// SELECT ... FOR UPDATE menjaga perubahan profil dan cursor tetap di bawah
// kepemilikan run yang sama hingga transaksi selesai.

export class MenaraLeaseLostError extends Error {
  readonly code = "MENARA_LEASE_LOST";
}

export class MenaraEmptySnapshotError extends Error {
  readonly code = "MENARA_EMPTY_SNAPSHOT";
}

/** Mengunci baris state dan memastikan transaksi ini masih pemilik run yang aktif. */
async function assertLease(tx: Prisma.TransactionClient, token: string): Promise<void> {
  const rows = await tx.$queryRaw<Array<{ runToken: string | null }>>`
    SELECT "runToken"
    FROM "MenaraSyncState"
    WHERE "id" = 'menara'
      AND "status" = 'RUNNING'
      AND "runToken" = ${token}
      AND "leaseExpiresAt" > (clock_timestamp() AT TIME ZONE 'UTC')
    FOR UPDATE
  `;
  if (!rows[0]) {
    throw new MenaraLeaseLostError("Lease sinkronisasi Menara hilang.");
  }
}

export class PrismaMenaraSyncRepository implements IMenaraSyncRepository {
  async withLease<T>(token: string, write: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return prisma.$transaction(async (tx) => {
      await assertLease(tx, token);
      return write(tx);
    }, { timeout: 45_000 });
  }

  async beginRun(mode: "snapshot" | "incremental", ttlMs: number): Promise<MenaraSyncRun | null> {
    const now = new Date();
    const token = randomUUID();

    await prisma.menaraSyncState.upsert({
      where: { id: "menara" },
      create: { id: "menara" },
      update: {},
    });

    const klaim = await prisma.menaraSyncState.updateMany({
      where: {
        id: "menara",
        OR: [{ status: { not: "RUNNING" } }, { leaseExpiresAt: { lt: now } }],
      },
      data: {
        status: "RUNNING",
        mode,
        runToken: token,
        leaseExpiresAt: new Date(now.getTime() + ttlMs),
        lastAttemptAt: now,
        lastError: null,
      },
    });
    if (klaim.count === 0) return null;

    const state = await prisma.menaraSyncState.findUniqueOrThrow({ where: { id: "menara" } });
    return { token, cursor: state.cursor?.toString() ?? null };
  }

  async renewRun(token: string, ttlMs: number): Promise<void> {
    await this.guardedUpdate(token, { leaseExpiresAt: new Date(Date.now() + ttlMs) });
  }

  async findLinkCandidates(
    records: readonly MenaraPegawaiRecord[],
    usernames: readonly string[],
  ): Promise<MenaraLinkCandidate[]> {
    if (records.length === 0) return [];
    const rows = await prisma.user.findMany({
      where: {
        OR: [
          { menaraPegawaiId: { in: records.map((r) => r.menaraPegawaiId) } },
          { nip: { in: records.map((r) => r.nip) } },
          // Tanpa cabang ini, tabrakan username baru terdeteksi sebagai error
          // unique constraint di tengah transaksi tulis, bukan sebagai konflik.
          { username: { in: [...usernames] } },
        ],
      },
      // Urutan eksplisit agar pencocokan fallback dapat direproduksi.
      orderBy: { id: "asc" },
      select: {
        id: true,
        menaraPegawaiId: true,
        nip: true,
        nipBps: true,
        nama: true,
        username: true,
        unitKerja: true,
        nomorWa: true,
        foto: true,
        aktif: true,
        roles: true,
        menaraUpdatedAt: true,
        email: true,
      },
    });
    return rows.map(({ roles, ...rest }) => ({
      ...rest,
      isSuperAdmin: roles.includes("SUPERADMIN"),
    }));
  }

  async applyPatches(
    token: string,
    patches: ReadonlyArray<{ userId: string; patch: MenaraProfilePatch }>,
    options?: { cursor?: string },
  ): Promise<void> {
    if (patches.length === 0 && options?.cursor === undefined) return;
    await this.withLease(token, async (tx) => {
      for (const { userId, patch } of patches) {
        await tx.user.update({ where: { id: userId }, data: patch });
      }
      if (options?.cursor !== undefined) {
        await tx.menaraSyncState.update({
          where: { id: "menara" },
          data: { cursor: BigInt(options.cursor) },
        });
      }
    });
  }

  async deactivateLinkedExcept(token: string, seenMenaraIds: readonly string[]): Promise<number> {
    // `notIn: []` cocok dengan SEMUA baris. Snapshot kosong berarti upstream
    // bermasalah, bukan "semua pegawai keluar" — tolak, jangan nonaktifkan massal.
    if (seenMenaraIds.length === 0) {
      throw new MenaraEmptySnapshotError("Snapshot Menara kosong; reconcile dibatalkan.");
    }
    return this.withLease(token, async (tx) => {
      const hasil = await tx.user.updateMany({
        where: {
          menaraPegawaiId: { not: null, notIn: [...seenMenaraIds] },
          aktif: true,
          // Pertahankan invariant "minimal satu SUPERADMIN aktif" yang dijaga
          // UpdateUser; jalur sync tidak melewatinya.
          NOT: { roles: { has: "SUPERADMIN" } },
        },
        data: { aktif: false },
      });
      return hasil.count;
    });
  }

  async advanceCursor(token: string, cursor: string): Promise<void> {
    await this.guardedUpdate(token, { cursor: BigInt(cursor) });
  }

  async complete(
    token: string,
    input: { cursor?: string; summary: unknown; recordSuccess: boolean },
  ): Promise<void> {
    await this.guardedUpdate(token, {
      status: "SUCCEEDED",
      runToken: null,
      leaseExpiresAt: null,
      cursor: input.cursor === undefined ? undefined : BigInt(input.cursor),
      summary: input.summary as never,
      lastSuccessAt: input.recordSuccess ? new Date() : undefined,
    });
  }

  async fail(token: string, safeError: string): Promise<void> {
    // `lastError` di database ditimpa tiap run; jejak yang bisa dicari harus ada di log.
    // Hanya kode teknis — pesan upstream tak pernah sampai ke sini.
    logError("Sinkronisasi Menara gagal", { code: safeError });
    await prisma.menaraSyncState.updateMany({
      where: { id: "menara", runToken: token },
      data: {
        status: "FAILED",
        runToken: null,
        leaseExpiresAt: null,
        lastFailureAt: new Date(),
        lastError: safeError,
      },
    });
  }

  async readState(): Promise<MenaraSyncStateSnapshot | null> {
    const state = await prisma.menaraSyncState.findUnique({ where: { id: "menara" } });
    if (!state) return null;
    return {
      status: state.status,
      mode: state.mode,
      cursor: state.cursor?.toString() ?? null,
      lastAttemptAt: state.lastAttemptAt,
      lastSuccessAt: state.lastSuccessAt,
      lastFailureAt: state.lastFailureAt,
      lastError: state.lastError,
      summary: state.summary,
    };
  }

  private async guardedUpdate(token: string, data: Record<string, unknown>): Promise<void> {
    const hasil = await prisma.menaraSyncState.updateMany({
      where: {
        id: "menara",
        status: "RUNNING",
        runToken: token,
        leaseExpiresAt: { gt: new Date() },
      },
      data: data as never,
    });
    if (hasil.count === 0) throw new MenaraLeaseLostError("Lease sinkronisasi Menara hilang.");
  }
}
