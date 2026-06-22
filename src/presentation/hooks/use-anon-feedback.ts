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

const KEY = ["anon-feedback"] as const;

export function useAnonFeedbackList() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<AnonFeedbackDTO[]>("/kritik-saran"),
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
