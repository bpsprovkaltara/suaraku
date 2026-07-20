"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { NotifEvent } from "@/core/entities/enums";
import { api } from "@/presentation/lib/api-client";
import type {
  CreateWebhookInput,
  UpdateWebhookInput,
} from "@/shared/validations/webhook.validation";

export type WebhookDTO = {
  id: string;
  nama: string;
  url: string;
  events: NotifEvent[];
  aktif: boolean;
  createdAt: string;
  updatedAt: string;
};

const KEY = ["webhooks"] as const;

export function useWebhookList() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<WebhookDTO[]>("/webhooks"),
  });
}

export function useCreateWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateWebhookInput) => api.post<WebhookDTO>("/webhooks", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useUpdateWebhook(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateWebhookInput) => api.patch<WebhookDTO>(`/webhooks/${id}`, input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useDeleteWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.delete(`/webhooks/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useTestWebhook() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/webhooks/${id}/test`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
