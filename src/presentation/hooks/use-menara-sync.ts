"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/presentation/lib/api-client";

export type MenaraSyncConflict = { menaraPegawaiId: string; nip: string; alasan: string };

export type MenaraSyncSummaryDTO = {
  mode: "snapshot" | "incremental";
  dryRun: boolean;
  pages: number;
  created: number;
  linked: number;
  updated: number;
  deactivated: number;
  /** Absen pada ringkasan yang tersimpan sebelum field ini ada. */
  reactivated?: number;
  unchanged: number;
  skipped: number;
  usernameChanged: number;
  needsReview: number;
  conflicts: MenaraSyncConflict[];
};

export type MenaraSyncStatusDTO = {
  status: "IDLE" | "RUNNING" | "SUCCEEDED" | "FAILED";
  mode: "snapshot" | "incremental" | null;
  cursor: string | null;
  lastAttemptAt: string | null;
  lastSuccessAt: string | null;
  lastFailureAt: string | null;
  lastError: string | null;
  summary: MenaraSyncSummaryDTO | null;
  conflicts: MenaraSyncConflict[];
  isStale: boolean;
  readOnly: boolean;
};

export type MenaraSyncRequest =
  | { mode: "incremental" }
  | { mode: "snapshot"; dryRun: true }
  | { mode: "snapshot"; confirm: true };

const KEY = ["integrations", "menara", "sync"] as const;

export function useMenaraSyncStatus(enabled: boolean) {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<MenaraSyncStatusDTO>("/integrations/menara/sync"),
    enabled,
  });
}

export function useRunMenaraSync() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: MenaraSyncRequest) =>
      api.post<MenaraSyncSummaryDTO>("/integrations/menara/sync", body),
    onSuccess: (summary) => {
      void client.invalidateQueries({ queryKey: KEY });
      // Dry-run tidak menulis apa pun, jadi daftar pengguna tak perlu dimuat ulang.
      if (!summary.dryRun) void client.invalidateQueries({ queryKey: ["users"] });
    },
  });
}
