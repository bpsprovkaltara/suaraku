"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AspirasiAttachmentDTO,
  AspirasiDetailDTO,
  AspirasiRowDTO,
} from "@/core/repositories/IAspirasiRepository";
import type { PaginatedResult } from "@/core/repositories/ITicketRepository";
import { api, qs } from "@/presentation/lib/api-client";
import type {
  CreateAspirasiInput,
  UpdateAspirasiInput,
} from "@/shared/validations/aspirasi.validation";

const KEY = ["aspirasi"] as const;

export type AspirasiListFilter = {
  q?: string;
  page?: number;
  pageSize?: number;
  sort?: "terpopuler" | "terbaru";
  range?: "7" | "30" | "90";
};

export function useAspirasiList(filter: AspirasiListFilter = {}) {
  return useQuery({
    queryKey: [...KEY, "list", filter],
    queryFn: () =>
      api.get<PaginatedResult<AspirasiRowDTO>>(
        `/aspirasi${qs({
          q: filter.q,
          page: filter.page,
          pageSize: filter.pageSize,
          sort: filter.sort,
          range: filter.range,
        })}`,
      ),
  });
}

export function useAspirasi(kode: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", kode],
    queryFn: () => api.get<AspirasiDetailDTO>(`/aspirasi/${kode}`),
    enabled: !!kode,
  });
}

export function useCreateAspirasi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateAspirasiInput) => api.post<{ kode: string }>("/aspirasi", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateAspirasi(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateAspirasiInput) =>
      api.put<AspirasiDetailDTO>(`/aspirasi/${kode}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteAspirasi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kode: string) => api.delete<void>(`/aspirasi/${kode}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function uploadAspirasiAttachmentFile(kode: string, file: File) {
  const form = new FormData();
  form.append("file", file);
  return api.postForm<AspirasiAttachmentDTO>(`/aspirasi/${kode}/attachments`, form);
}

export function aspirasiAttachmentUrl(kode: string, id: string): string {
  return `/api/v1/aspirasi/${encodeURIComponent(kode)}/attachments/${encodeURIComponent(id)}`;
}
