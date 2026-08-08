import { resolveCreateUserUseCase } from "@/application/composition/users";
import { SyncPegawaiFromMenara } from "@/core/use-cases/menara/SyncPegawaiFromMenara";
import { PrismaMenaraSyncRepository } from "@/infrastructure/database/repositories/PrismaMenaraSyncRepository";
import { MenaraDirectoryClient } from "@/infrastructure/menara/MenaraDirectoryClient";
import { isMenaraReadOnly } from "@/shared/config/menara-feature";

const STALE_MS = 30 * 60_000;

// Disusun per-request agar validasi env terjadi di jalur eksekusi, bukan saat import.
export function resolveSyncPegawaiUseCase(): SyncPegawaiFromMenara {
  const client = new MenaraDirectoryClient({
    baseUrl: process.env.MENARA_BASE_URL ?? "",
    apiKey: process.env.MENARA_API_KEY ?? "",
  });
  return new SyncPegawaiFromMenara(
    client,
    new PrismaMenaraSyncRepository(),
    resolveCreateUserUseCase(),
  );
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
