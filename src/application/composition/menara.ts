import { resolveCreateUserUseCase } from "@/application/composition/users";
import { SyncPegawaiFromMenara } from "@/core/use-cases/menara/SyncPegawaiFromMenara";
import { PrismaMenaraSyncRepository } from "@/infrastructure/database/repositories/PrismaMenaraSyncRepository";
import { PrismaUserRepository } from "@/infrastructure/database/repositories/PrismaUserRepository";
import { MenaraDirectoryClient } from "@/infrastructure/menara/MenaraDirectoryClient";
import { isMenaraReadOnly } from "@/shared/config/menara-feature";

const STALE_MS = 30 * 60_000;

// Disusun per-request agar validasi env terjadi di jalur eksekusi, bukan saat import.
export function resolveSyncPegawaiUseCase(): SyncPegawaiFromMenara {
  const client = new MenaraDirectoryClient({
    baseUrl: process.env.MENARA_BASE_URL ?? "",
    apiKey: process.env.MENARA_API_KEY ?? "",
  });
  const repo = new PrismaMenaraSyncRepository();
  return new SyncPegawaiFromMenara(client, repo, {
    execute: (input, token) => repo.withLease(token, (tx) =>
      resolveCreateUserUseCase(new PrismaUserRepository(tx)).execute(input),
    ),
  });
}

export async function getMenaraSyncStatus() {
  const state = await new PrismaMenaraSyncRepository().readState();
  const readOnly = isMenaraReadOnly();
  if (!state) {
    return {
      status: "IDLE" as const,
      mode: null,
      cursor: null,
      lastAttemptAt: null,
      lastSuccessAt: null,
      lastFailureAt: null,
      lastError: null,
      summary: null,
      conflicts: [],
      isStale: true,
      readOnly,
    };
  }
  return {
    ...state,
    isStale: !state.lastSuccessAt || Date.now() - state.lastSuccessAt.getTime() > STALE_MS,
    readOnly,
  };
}
