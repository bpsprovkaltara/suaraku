"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, qs } from "@/presentation/lib/api-client";
import type { CreateBidangInput, UpdateBidangInput } from "@/shared/validations/bidang.validation";

export type BidangDTO = {
  id: string;
  slug: string;
  label: string;
  namaLengkap: string;
  color: string;
  createdAt: string;
  updatedAt: string;
};

const KEY = ["bidang"] as const;

export function useBidangList(search?: string) {
  return useQuery({
    queryKey: [...KEY, { search }],
    queryFn: () => api.get<BidangDTO[]>(`/bidang${qs({ search })}`),
  });
}

export function useBidang(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<BidangDTO>(`/bidang/${id}`),
    enabled: !!id,
  });
}

export function useCreateBidang() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateBidangInput) => api.post<BidangDTO>("/bidang", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateBidang(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateBidangInput) => api.patch<BidangDTO>(`/bidang/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteBidang() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/bidang/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
