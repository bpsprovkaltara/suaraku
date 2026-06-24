"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { ForumCommentDTO, VoteResult } from "@/core/repositories/IForumRepository";
import { api } from "@/presentation/lib/api-client";

const KEY = (kode: string) => ["forum", kode] as const;

export function useForumComments(kode: string) {
  return useQuery({
    queryKey: KEY(kode),
    queryFn: () => api.get<ForumCommentDTO[]>(`/aspirasi/${kode}/comments`),
    enabled: !!kode,
  });
}

export function useAddForumComment(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (teks: string) => api.post(`/aspirasi/${kode}/comments`, { teks }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY(kode) }),
  });
}

export function useToggleThreadVote(kode: string) {
  return useMutation({ mutationFn: () => api.post<VoteResult>(`/aspirasi/${kode}/vote`) });
}

export function useToggleCommentVote(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (commentId: string) => api.post<VoteResult>(`/forum/comments/${commentId}/vote`),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY(kode) }),
  });
}

export function useMarkSolution(kode: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars: { commentId: string; solusi: boolean }) =>
      api.post(`/forum/comments/${vars.commentId}/solution`, { solusi: vars.solusi }),
    onSuccess: () => qc.invalidateQueries({ queryKey: KEY(kode) }),
  });
}
