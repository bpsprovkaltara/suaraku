import type { MenaraPegawaiRecord } from "@/core/ports/IMenaraDirectory";
import type { MenaraLinkCandidate, MenaraProfilePatch } from "@/core/use-cases/menara/menara-merge";

export type MenaraSyncRun = {
  /** Token pemilik run; setiap write memverifikasinya. */
  token: string;
  cursor: string | null;
};

export type MenaraSyncStateSnapshot = {
  status: "IDLE" | "RUNNING" | "SUCCEEDED" | "FAILED";
  mode: string | null;
  cursor: string | null;
  lastAttemptAt: Date | null;
  lastSuccessAt: Date | null;
  lastFailureAt: Date | null;
  lastError: string | null;
  summary: unknown;
};

export interface IMenaraSyncRepository {
  /** `null` bila run lain sedang berjalan dan lease-nya belum kedaluwarsa. */
  beginRun(mode: "snapshot" | "incremental", ttlMs: number): Promise<MenaraSyncRun | null>;
  renewRun(token: string, ttlMs: number): Promise<void>;
  /** Kandidat dicari by menaraPegawaiId, nip, DAN username — tabrakan username harus terlihat. */
  findLinkCandidates(
    records: readonly MenaraPegawaiRecord[],
    usernames: readonly string[],
  ): Promise<MenaraLinkCandidate[]>;
  applyPatches(
    token: string,
    patches: ReadonlyArray<{ userId: string; patch: MenaraProfilePatch }>,
    options?: { cursor?: string },
  ): Promise<void>;
  /** Nonaktifkan user tertaut yang tak muncul di snapshot. Mengembalikan jumlah baris. */
  deactivateLinkedExcept(token: string, seenMenaraIds: readonly string[]): Promise<number>;
  advanceCursor(token: string, cursor: string): Promise<void>;
  complete(
    token: string,
    input: { cursor?: string; summary: unknown; recordSuccess: boolean },
  ): Promise<void>;
  fail(token: string, safeError: string): Promise<void>;
  readState(): Promise<MenaraSyncStateSnapshot | null>;
}
