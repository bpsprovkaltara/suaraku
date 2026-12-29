"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { JenisKelamin, Role } from "@/core/entities/enums";
import { api, qs } from "@/presentation/lib/api-client";
import type { ChangePasswordInput, CreateUserInput, UpdateUserInput } from "@/shared/validations/user.validation";

export type BulkResetSummary = {
  total: number;
  reset: number;
  terkirim: number;
  gagal: number;
  dilewati: number;
};

export type UserDTO = {
  id: string;
  nama: string;
  nipBps: string | null;
  nip: string | null;
  username: string;
  /** Full set of roles the user holds (the API never sends a single `role`). */
  roles: Role[];
  inisial: string | null;
  unitKerja: string | null;
  nomorWa: string | null;
  aktif: boolean;
  bidangId: string | null;
  /** Foto pegawai dari Menara; null bila belum tertaut atau Menara tak menyediakannya. */
  foto: string | null;
  /** Lokal murni Suaraku (bukan dari Menara). Null = belum diisi (user lama). */
  jenisKelamin: JenisKelamin | null;
  /** Terisi bila pegawai ini berasal dari Menara. */
  menaraPegawaiId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type UserListFilter = { role?: Role; bidangId?: string; aktif?: boolean; search?: string };

const KEY = ["users"] as const;

export function useUserList(filter: UserListFilter = {}) {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: () =>
      api.get<UserDTO[]>(
        `/users${qs({
          role: filter.role,
          bidangId: filter.bidangId,
          aktif: filter.aktif === undefined ? undefined : String(filter.aktif),
          search: filter.search,
        })}`,
      ),
  });
}

export function useUser(id: string | undefined) {
  return useQuery({
    queryKey: [...KEY, id],
    queryFn: () => api.get<UserDTO>(`/users/${id}`),
    enabled: !!id,
  });
}

export function useCreateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => api.post<UserDTO>("/users", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateUser(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateUserInput) => api.patch<UserDTO>(`/users/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeactivateUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/users/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: ChangePasswordInput) => api.post("/users/me/password", input),
  });
}

export function useBulkResetPasswords() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<BulkResetSummary>("/users/reset-passwords", {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
