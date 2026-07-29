"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type {
  AnalyticsOverview,
  InboxStats,
  PaginatedResult,
  TicketAttachmentDTO,
  TicketDetailDTO,
  TicketRowDTO,
} from "@/core/repositories/ITicketRepository";
import type { MonthlyReportView } from "@/core/use-cases/tickets/GetMonthlyReport";
import type { TicketStatus } from "@/core/entities/enums";
import type { HandlerOption } from "@/core/use-cases/tickets/ListBidangHandlers";
import { api, qs } from "@/presentation/lib/api-client";
import type { CreateTicketInput, UpdateTicketInput } from "@/shared/validations/ticket.validation";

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

export function useMyTickets(filter: { search?: string } = {}) {
  return useQuery({
    queryKey: [...KEY, "mine", filter],
    queryFn: () =>
      api.get<TicketRowDTO[]>(
        `/tickets${qs({ scope: "mine", q: filter.search || undefined })}`,
      ),
  });
}

export type InboxFilter = {
  status?: TicketStatus;
  statusIn?: TicketStatus[];
  statusNot?: TicketStatus;
  assignee?: "none";
  kategori?: string;
  search?: string;
  page?: number;
  pageSize?: number;
};

export function useInbox(filter: InboxFilter = {}) {
  return useQuery({
    queryKey: [...KEY, "inbox", filter],
    queryFn: () =>
      api.get<PaginatedResult<TicketRowDTO>>(
        `/tickets${qs({
          scope: "inbox",
          status: filter.status,
          statusIn: filter.statusIn?.join(","),
          statusNot: filter.statusNot,
          assignee: filter.assignee,
          kategori: filter.kategori,
          q: filter.search,
          page: filter.page,
          pageSize: filter.pageSize,
        })}`,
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

export function useMonthlyReport(opts?: { bulan: number; tahun: number }) {
  const qs = opts ? `?bulan=${opts.bulan}&tahun=${opts.tahun}` : "";
  return useQuery({
    queryKey: [...KEY, "laporan", opts?.bulan, opts?.tahun],
    queryFn: () => api.get<MonthlyReportView>(`/tickets/laporan${qs}`),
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

export function useUpdateTicket(kode: string) {
  return useTicketMutation<UpdateTicketInput>(
    (k, vars) => api.put<TicketDetailDTO>(`/tickets/${k}`, vars),
    kode,
  );
}

export function useDeleteTicket() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (kode: string) => api.delete<void>(`/tickets/${kode}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useBidangHandlers(kode: string | undefined, enabled = true) {
  return useQuery({
    queryKey: [...KEY, "handlers", kode],
    queryFn: () => api.get<HandlerOption[]>(`/tickets/${kode}/assignees`),
    enabled: !!kode && enabled,
  });
}

export function useAssignTicket(kode: string) {
  return useTicketMutation<{ assigneeId: string }>(
    (k, vars) => api.post<TicketDetailDTO>(`/tickets/${k}/assign`, vars),
    kode,
  );
}

export function useReplyTicket(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (teks: string) =>
      api.post<{ eventId: string }>(`/tickets/${kode}/replies`, { teks }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function useCloseTicket(kode: string) {
  return useTicketMutation<{ rating: number; ulasan?: string | null }>(
    (k, vars) => api.post<TicketDetailDTO>(`/tickets/${k}/close`, vars),
    kode,
  );
}

export function uploadTicketAttachmentFile(kode: string, file: File, eventId?: string) {
  const form = new FormData();
  form.append("file", file);
  if (eventId) form.append("eventId", eventId);
  return api.postForm<TicketAttachmentDTO>(`/tickets/${kode}/attachments`, form);
}

export function useUploadTicketAttachment(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadTicketAttachmentFile(kode, file),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export function ticketAttachmentUrl(kode: string, id: string): string {
  return `/api/v1/tickets/${encodeURIComponent(kode)}/attachments/${encodeURIComponent(id)}`;
}
