"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api } from "@/presentation/lib/api-client";

export type PreferensiNotifikasiDTO = { waDimatikan: boolean };

const KEY = ["preferensi-notifikasi"] as const;

export function usePreferensiNotifikasi() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<PreferensiNotifikasiDTO>("/users/me/notifikasi"),
  });
}

export function useUbahPreferensiNotifikasi() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: PreferensiNotifikasiDTO) => api.patch<PreferensiNotifikasiDTO>("/users/me/notifikasi", data),
    onSuccess: (data) => qc.setQueryData(KEY, data),
  });
}
