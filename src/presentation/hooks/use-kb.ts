"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, qs } from "@/presentation/lib/api-client";
import type {
  CreateKbArticleInput,
  UpdateKbArticleInput,
} from "@/shared/validations/kb.validation";

export type KbArticleDTO = {
  id: string;
  pertanyaan: string;
  jawaban: string;
  tag: string | null;
  populer: boolean;
  kategoriId: string;
  createdAt: string;
  updatedAt: string;
};

export type KbListFilter = {
  kategoriId?: string;
  populer?: boolean;
  search?: string;
};

const KEY = ["kb"] as const;

export function useKbList(filter: KbListFilter = {}) {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: () =>
      api.get<KbArticleDTO[]>(
        `/kb${qs({
          kategoriId: filter.kategoriId,
          populer: filter.populer === undefined ? undefined : String(filter.populer),
          search: filter.search,
        })}`,
      ),
  });
}

export function useKbArticle(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<KbArticleDTO>(`/kb/${id}`),
    enabled: !!id,
  });
}

export function useCreateKbArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateKbArticleInput) => api.post<KbArticleDTO>("/kb", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateKbArticle(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateKbArticleInput) => api.patch<KbArticleDTO>(`/kb/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteKbArticle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/kb/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useToggleKbPopuler() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, populer }: { id: string; populer: boolean }) =>
      api.patch<KbArticleDTO>(`/kb/${id}`, { populer }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
