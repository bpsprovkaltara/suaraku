"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { WaStatus } from "@/core/entities/enums";
import { api, qs } from "@/presentation/lib/api-client";

export type WaNotificationDTO = {
  id: string;
  phone: string | null; // null bila dialamatkan dengan ID Menara
  viaMenara: boolean;
  status: WaStatus;
  ticketKode: string | null;
  recipientNama: string | null;
  lastError: string | null;
  sentAt: string | null;
  createdAt: string;
};

export type WaStatusCounts = {
  total: number;
  QUEUED: number;
  SENT: number;
  FAILED: number;
  EXPIRED: number;
};

export type WaDashboard = {
  items: WaNotificationDTO[];
  counts: WaStatusCounts;
};

export type WaNotificationFilter = { status?: WaStatus; search?: string };

const KEY = ["wa-notifications"] as const;

export function useWaNotifications(filter: WaNotificationFilter = {}) {
  return useQuery({
    queryKey: [...KEY, filter],
    queryFn: () =>
      api.get<WaDashboard>(
        `/wa-notifications${qs({ status: filter.status, search: filter.search })}`,
      ),
    refetchInterval: 15_000,
  });
}

export function useRetryWaNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post(`/wa-notifications/${id}/retry`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
