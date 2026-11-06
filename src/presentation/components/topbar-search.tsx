"use client";

import {
  CommandGroup,
  CommandItem,
} from "@/presentation/components/ui/command";
import { CommandSearch } from "@/presentation/components/ui/command-search";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useState } from "react";

import type { Role } from "@/core/entities/enums";
import { qs } from "@/presentation/lib/api-client";
import { MIN_QUERY, useGlobalSearch, type SearchResultsDTO } from "@/presentation/hooks/use-search";

const DEBOUNCE_MS = 200;
const DROPDOWN_LIMIT = 5;

function canAccessInboxClient(role: Role | undefined, bidangId: string | null | undefined): boolean {
  if (role === "SUPERADMIN" || role === "PIMPINAN") return true;
  if (role === "ADMIN" || role === "PEGAWAI") return bidangId != null;
  return false;
}

type SearchKind = "tiket" | "aspirasi" | "kb";

export function buildSeeAllHref(
  kind: SearchKind,
  q: string,
  role: Role | undefined,
  bidangId: string | null | undefined,
): string {
  switch (kind) {
    case "tiket":
      return `${canAccessInboxClient(role, bidangId) ? "/kotak-masuk" : "/tiket-saya"}${qs({ q })}`;
    case "aspirasi":
      return `/forum${qs({ q })}`;
    case "kb":
      return `/kb${qs({ tab: "bahan", q })}`;
  }
}

const SEE_ALL_LABEL: Record<SearchKind, string> = {
  tiket: "Lihat semua tiket",
  aspirasi: "Lihat semua aspirasi",
  kb: "Lihat semua basis pengetahuan",
};

type SearchHit = SearchResultsDTO["tiket"][number];

export function TopbarSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role as Role | undefined;
  const bidangId = (session?.user?.bidangId as string | null | undefined) ?? null;

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setQ("");
    setDebouncedQ("");
  }

  const trimmed = debouncedQ.trim();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  const queryEnabled = trimmed.length >= MIN_QUERY;
  const { data, isFetching, isError } = useGlobalSearch(trimmed, DROPDOWN_LIMIT);

  const totalHits = useMemo(() => {
    if (!data) return 0;
    return data.tiket.length + data.aspirasi.length + data.kb.length;
  }, [data]);

  function go(href: string) {
    setQ("");
    setDebouncedQ("");
    router.push(href);
  }

  const emptyLabel =
    trimmed.length > 0 && trimmed.length < MIN_QUERY
      ? `Ketik minimal ${MIN_QUERY} karakter untuk mulai mencari.`
      : isError
        ? "Pencarian gagal. Coba lagi."
        : queryEnabled && !isFetching && data !== undefined && totalHits === 0
          ? `Tidak ada hasil untuk “${trimmed}”.`
          : "Tidak ada hasil.";

  const groups: { kind: SearchKind; label: string; hits: SearchHit[] }[] = data
    ? [
        { kind: "tiket", label: "Tiket", hits: data.tiket },
        { kind: "aspirasi", label: "Aspirasi", hits: data.aspirasi },
        { kind: "kb", label: "Basis Pengetahuan", hits: data.kb },
      ]
    : [];

  const hasResults = groups.some((g) => g.hits.length > 0);

  return (
    <CommandSearch
      value={q}
      onValueChange={setQ}
      placeholder="Cari tiket, aspirasi, basis pengetahuan…"
      label="Pencarian global"
      loading={queryEnabled && isFetching}
      loadingLabel="Mencari…"
      emptyLabel={emptyLabel}
      className="max-w-md"
    >
      {hasResults
        ? groups.map((group) =>
            group.hits.length === 0 ? null : (
              <CommandGroup key={group.kind} heading={group.label}>
                {group.hits.map((hit, i) => (
                  <CommandItem
                    key={`${hit.kind}-${hit.kode ?? hit.href}-${i}`}
                    value={`${group.kind}-${hit.kode ?? hit.href}-${i}`}
                    onSelect={() => go(hit.href)}
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {hit.judul}
                      {hit.kode || hit.sub ? (
                        <span className="ml-2 text-xs text-content-tertiary">
                          {[hit.kode, hit.sub].filter(Boolean).join(" · ")}
                        </span>
                      ) : null}
                    </span>
                  </CommandItem>
                ))}
                {group.hits.length >= DROPDOWN_LIMIT ? (
                  <CommandItem
                    value={`see-all-${group.kind}`}
                    onSelect={() => go(buildSeeAllHref(group.kind, trimmed, role, bidangId))}
                  >
                    {SEE_ALL_LABEL[group.kind]}
                  </CommandItem>
                ) : null}
              </CommandGroup>
            ),
          )
        : null}
    </CommandSearch>
  );
}
