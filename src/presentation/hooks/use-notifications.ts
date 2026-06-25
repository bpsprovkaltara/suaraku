"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { api, qs } from "@/presentation/lib/api-client";

export type NotificationDTO = {
  id: string;
  judul: string;
  teks: string;
  dibaca: boolean;
  userId: string;
  ticketId: string | null;
  ticketKode: string | null;
  createdAt: string;
};

export type NotificationsResponse = {
  items: NotificationDTO[];
  unreadCount: number;
};

const KEY = ["notifications"] as const;

export function useNotifications(unreadOnly = false) {
  return useQuery({
    queryKey: [...KEY, { unreadOnly }],
    queryFn: () =>
      api.get<NotificationsResponse>(
        `/notifications${qs({ unread: unreadOnly ? "true" : undefined })}`,
      ),
    refetchInterval: 30_000,
  });
}

export function useMarkNotificationRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => api.post<NotificationDTO>(`/notifications/${id}/read`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useMarkAllNotificationsRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<{ updated: number }>("/notifications/read-all"),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}
