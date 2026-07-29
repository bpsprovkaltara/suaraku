"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/presentation/lib/api-client";
import type { CreateAnonFeedbackInput } from "@/shared/validations/anon-feedback.validation";

// No `id`: the server omits it on purpose to keep the feedback channel
// zero-knowledge (a cuid id would leak the exact submission timestamp).
export type AnonFeedbackDTO = {
  isi: string;
  kategoriBebas: string | null;
  createdAt: string;
};

// Zero-knowledge recap shape — mirrors AnonFeedbackRecap, createdAt as ISO string.
export type FeedbackReportDTO = {
  periode: { label: string; bulan: number; tahun: number };
  current: {
    masuk: number;
    perKategori: { kategori: string | null; n: number }[];
    entri: { isi: string; kategoriBebas: string | null; createdAt: string }[];
  };
  delta: { masuk: number };
};

const KEY = ["anon-feedback"] as const;
const REPORT_KEY = ["anon-feedback", "report"] as const;

export function useAnonFeedbackList() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<AnonFeedbackDTO[]>("/kritik-saran"),
  });
}

export function useFeedbackReport(
  opts: { bulan?: number; tahun?: number; enabled?: boolean } = {},
) {
  const { bulan, tahun, enabled = true } = opts;
  const hasMonth = bulan !== undefined && tahun !== undefined;
  const queryKey = hasMonth
    ? ([...REPORT_KEY, bulan, tahun] as const)
    : REPORT_KEY;
  const qs = hasMonth ? `?bulan=${bulan}&tahun=${tahun}` : "";
  return useQuery({
    queryKey,
    queryFn: () => api.get<FeedbackReportDTO>(`/kritik-saran/report${qs}`),
    enabled,
  });
}

export function useSubmitAnonFeedback() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAnonFeedbackInput) =>
      api.post<{ ok: boolean }>("/kritik-saran", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
