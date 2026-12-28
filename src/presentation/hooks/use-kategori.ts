"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, qs } from "@/presentation/lib/api-client";
import type { CreateKategoriInput, UpdateKategoriInput } from "@/shared/validations/kategori.validation";

export type KategoriDTO = {
  id: string;
  slug: string;
  label: string;
  deskripsi: string | null;
  icon: string | null;
  aktif: boolean;
  slaJam: number | null;
  bidangId: string;
  createdAt: string;
  updatedAt: string;
};

export type KategoriListFilter = { bidangId?: string; aktif?: boolean; search?: string };

const KEY = ["kategori"] as const;

export function useKategoriList(filter: KategoriListFilter = {}) {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: () =>
      api.get<KategoriDTO[]>(
        `/kategori${qs({ bidangId: filter.bidangId, aktif: filter.aktif === undefined ? undefined : String(filter.aktif), search: filter.search })}`,
      ),
  });
}

export function useKategori(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<KategoriDTO>(`/kategori/${id}`),
    enabled: !!id,
  });
}

export function useCreateKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateKategoriInput) => api.post<KategoriDTO>("/kategori", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateKategori(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateKategoriInput) => api.patch<KategoriDTO>(`/kategori/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/kategori/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useToggleKategori() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, aktif }: { id: string; aktif: boolean }) =>
      api.patch<KategoriDTO>(`/kategori/${id}`, { aktif }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
