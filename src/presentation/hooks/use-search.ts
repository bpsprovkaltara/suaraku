"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { SearchResultsDTO } from "@/core/use-cases/search/types";
import { api, qs } from "@/presentation/lib/api-client";

const KEY = ["search"] as const;

const MIN_QUERY = 2;

export function useGlobalSearch(q: string, limit = 5) {
  const trimmed = q.trim();
  const enabled = trimmed.length >= MIN_QUERY;
  return useQuery({
    queryKey: [...KEY, "global", trimmed, limit],
    queryFn: () =>
      api.get<SearchResultsDTO>(`/search${qs({ q: trimmed, limit })}`),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export { MIN_QUERY };
export type { SearchResultsDTO };
