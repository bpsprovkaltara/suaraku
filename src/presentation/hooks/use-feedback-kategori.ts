"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, qs } from "@/presentation/lib/api-client";
import type {
  CreateFeedbackKategoriInput,
  UpdateFeedbackKategoriInput,
} from "@/shared/validations/feedback-kategori.validation";

export type FeedbackKategoriDTO = {
  id: string;
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: string | null;
  aktif: boolean;
  createdAt: string;
  updatedAt: string;
};

export type FeedbackKategoriListFilter = { aktif?: boolean; search?: string };

const KEY = ["feedback-kategori"] as const;

export function useFeedbackKategoriList(filter: FeedbackKategoriListFilter = {}) {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: () =>
      api.get<FeedbackKategoriDTO[]>(
        `/kritik-saran/kategori${qs({
          aktif: filter.aktif === undefined ? undefined : String(filter.aktif),
          search: filter.search,
        })}`,
      ),
  });
}

export function useFeedbackKategori(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<FeedbackKategoriDTO>(`/kritik-saran/kategori/${id}`),
    enabled: !!id,
  });
}

export function useCreateFeedbackKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateFeedbackKategoriInput) =>
      api.post<FeedbackKategoriDTO>("/kritik-saran/kategori", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateFeedbackKategori(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateFeedbackKategoriInput) =>
      api.patch<FeedbackKategoriDTO>(`/kritik-saran/kategori/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteFeedbackKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/kritik-saran/kategori/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useToggleFeedbackKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, aktif }: { id: string; aktif: boolean }) =>
      api.patch<FeedbackKategoriDTO>(`/kritik-saran/kategori/${id}`, { aktif }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
