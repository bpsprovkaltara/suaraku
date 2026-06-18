"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AnalyticsOverview,
  InboxStats,
  TicketDetailDTO,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import type { TicketStatus } from "@/core/entities/enums";
import { api, qs } from "@/presentation/lib/api-client";
import type { CreateTicketInput } from "@/shared/validations/ticket.validation";

const KEY = ["tickets"] as const;

export type TicketBadges = {
  myActive: number | null;
  inboxOpen: number | null;
};

export type TicketStats = InboxStats & {
  badges: TicketBadges;
};

function fetchTicketStats() {
  return api.get<TicketStats>("/tickets/stats");
}

export function useMyTickets() {
  return useQuery({
    queryKey: [...KEY, "mine"],
    queryFn: () => api.get<TicketRowDTO[]>(`/tickets${qs({ scope: "mine" })}`),
  });
}

export function useInbox(filter: { status?: TicketStatus; kategori?: string } = {}) {
  return useQuery({
    queryKey: [...KEY, "inbox", filter],
    queryFn: () =>
      api.get<TicketRowDTO[]>(
        `/tickets${qs({ scope: "inbox", status: filter.status, kategori: filter.kategori })}`,
      ),
  });
}

export function useInboxStats() {
  return useQuery({
    queryKey: [...KEY, "stats"],
    queryFn: fetchTicketStats,
  });
}

export function useTicketBadges() {
  return useQuery({
    queryKey: [...KEY, "stats"],
    queryFn: fetchTicketStats,
    select: (stats) => stats.badges,
  });
}

export function useServiceAnalytics() {
  return useQuery({
    queryKey: [...KEY, "analytics"],
    queryFn: () => api.get<AnalyticsOverview>("/tickets/analytics"),
  });
}

export function useTicket(kode: string | undefined) {
  return useQuery({
    queryKey: [...KEY, "detail", kode],
    queryFn: () => api.get<TicketDetailDTO>(`/tickets/${kode}`),
    enabled: !!kode,
  });
}

export function useCreateTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTicketInput) => api.post<{ kode: string }>("/tickets", input),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

function useTicketMutation<V>(fn: (kode: string, vars: V) => Promise<TicketDetailDTO>, kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: V) => fn(kode, vars),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useChangeTicketStatus(kode: string) {
  return useTicketMutation<{ status: TicketStatus }>(
    (k, vars) => api.patch<TicketDetailDTO>(`/tickets/${k}`, vars),
    kode,
  );
}

export function useAssignTicket(kode: string) {
  return useTicketMutation<void>((k) => api.post<TicketDetailDTO>(`/tickets/${k}/assign`), kode);
}

export function useReplyTicket(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (teks: string) => api.post(`/tickets/${kode}/replies`, { teks }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCloseTicket(kode: string) {
  return useTicketMutation<{ rating: number; ulasan?: string | null }>(
    (k, vars) => api.post<TicketDetailDTO>(`/tickets/${k}/close`, vars),
    kode,
  );
}
