"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useEffect, useMemo, useRef, useState } from "react";

import type { Role } from "@/core/entities/enums";
import { Icon, type IconName } from "@/presentation/components/icon";
import { qs } from "@/presentation/lib/api-client";
import { MIN_QUERY, useGlobalSearch, type SearchResultsDTO } from "@/presentation/hooks/use-search";

// TODO(ds-4.8): CommandSearch is available in @bpsprovkaltara/design-system 4.8.0.
// This module is still chrome.css-custom (debounce, see-all hrefs, role-scoped
// redirects); migrate when rewriting search UX rather than a drop-in swap.

// Topbar search input — input global dengan dropdown hasil lintas-modul.
// Mengikuti pola NotificationBell: ref + outside-click handler. Authorization
// tiket di-scope per-Actor di backend (route /api/v1/search).
const DEBOUNCE_MS = 200;
// Harus sama dengan limit yang dikirim ke useGlobalSearch — dipakai juga untuk
// mendeteksi kemungkinan hasil terpotong (tampilkan "lihat semua").
const DROPDOWN_LIMIT = 5;

// Client-side mirror of canAccessInbox (server: ticket-authorization.ts).
// PENEGASAN: ini HANYA untuk memilih halaman redirect saat Enter — keputusan
// autorisasi sebenarnya tetap di server lewat SearchAggregator.
function canAccessInboxClient(role: Role | undefined, bidangId: string | null | undefined): boolean {
  if (role === "SUPERADMIN" || role === "PIMPINAN") return true;
  if (role === "ADMIN" || role === "PEGAWAI") return bidangId != null;
  return false;
}

type SearchKind = "tiket" | "aspirasi" | "kb";

// Href "lihat semua hasil" per modul — hanya dipakai untuk navigasi UX, halaman
// tujuan tetap menegakkan authorization row-level-nya sendiri.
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

function HitRow({ hit, onNavigate }: { hit: SearchHit; onNavigate: () => void }) {
  const iconName: IconName =
    hit.kind === "tiket" ? "ticket" : hit.kind === "aspirasi" ? "messageCircle" : "book";
  return (
    <Link href={hit.href} className="t-tsearch__item" onClick={onNavigate}>
      <span className="t-tsearch__item-ico">
        <Icon name={iconName} size={15} />
      </span>
      <span className="t-tsearch__item-body">
        <span className="t-tsearch__item-judul">{hit.judul}</span>
        <span className="t-tsearch__item-sub">
          {hit.kode ? `${hit.kode}` : ""}
          {hit.kode && hit.sub ? " · " : ""}
          {hit.sub ?? ""}
        </span>
      </span>
      <Icon
        name="chevronRight"
        size={14}
        className="t-tsearch__item-arrow"
        aria-hidden="true"
      />
    </Link>
  );
}

function GroupBlock({
  kind,
  label,
  hits,
  seeAllHref,
  onNavigate,
}: {
  kind: SearchKind;
  label: string;
  hits: SearchHit[];
  seeAllHref: string;
  onNavigate: () => void;
}) {
  if (hits.length === 0) return null;
  return (
    <div className="t-tsearch__group">
      <div className="t-tsearch__group-label">{label}</div>
      {hits.map((hit, i) => (
        <HitRow key={`${hit.kind}-${hit.kode ?? hit.href}-${i}`} hit={hit} onNavigate={onNavigate} />
      ))}
      {hits.length >= DROPDOWN_LIMIT && (
        <Link href={seeAllHref} className="t-tsearch__seeall" onClick={onNavigate}>
          {SEE_ALL_LABEL[kind]}
          <Icon name="chevronRight" size={13} aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

export function TopbarSearch() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role as Role | undefined;
  const bidangId = (session?.user?.bidangId as string | null | undefined) ?? null;
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [q, setQ] = useState("");
  const [debouncedQ, setDebouncedQ] = useState("");
  const [open, setOpen] = useState(false);
  // Track pathname sebelumnya untuk reset state saat user pindah halaman.
  // Pola resmi React "adjust state when prop changes" tanpa useEffect.
  const [prevPath, setPrevPath] = useState(pathname);
  if (prevPath !== pathname) {
    setPrevPath(pathname);
    setQ("");
    setDebouncedQ("");
    setOpen(false);
  }

  const trimmed = debouncedQ.trim();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(q), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q]);

  // Outside-click & Esc handler.
  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    }
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const queryEnabled = trimmed.length >= MIN_QUERY;
  const { data, isFetching, isError } = useGlobalSearch(trimmed, DROPDOWN_LIMIT);

  const totalHits = useMemo(() => {
    if (!data) return 0;
    return data.tiket.length + data.aspirasi.length + data.kb.length;
  }, [data]);

  const showDropdown =
    open && (trimmed.length === 0 || queryEnabled);

  function handleFocus() {
    setOpen(true);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = q.trim();
    if (value.length === 0) return;
    setOpen(false);
    router.push(buildSeeAllHref("tiket", value, role, bidangId));
  }

  function clearInput() {
    setQ("");
    setDebouncedQ("");
    inputRef.current?.focus();
  }

  function onNavigate() {
    setOpen(false);
  }

  const trimmedQ = q.trim();
  const showEmptyState =
    showDropdown &&
    queryEnabled &&
    !isFetching &&
    !isError &&
    data !== undefined &&
    totalHits === 0;

  return (
    <div ref={containerRef} className="t-tsearch">
      <form className="t-tsearch__form" onSubmit={handleSubmit} role="search">
        <Icon name="search" size={14} className="t-tsearch__ico" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          className="t-tsearch__input"
          placeholder="Cari tiket, aspirasi, basis pengetahuan…"
          aria-label="Pencarian global"
          aria-controls="t-tsearch-listbox"
          autoComplete="off"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={handleFocus}
        />
        {trimmedQ.length > 0 && (
          <button
            type="button"
            className="t-tsearch__clear"
            aria-label="Hapus pencarian"
            onClick={clearInput}
          >
            <Icon name="x" size={14} />
          </button>
        )}
      </form>

      {showDropdown && (
        <div className="t-tsearch__drop" id="t-tsearch-listbox" role="listbox">
          {trimmed.length === 0 ? (
            <div className="t-tsearch__hint">
              Ketik minimal {MIN_QUERY} karakter untuk mulai mencari.
            </div>
          ) : isFetching ? (
            <div className="t-tsearch__hint">Mencari…</div>
          ) : isError ? (
            <div className="t-tsearch__hint">Pencarian gagal. Coba lagi.</div>
          ) : showEmptyState ? (
            <div className="t-tsearch__empty">
              Tidak ada hasil untuk &ldquo;{trimmed}&rdquo;.
            </div>
          ) : data ? (
            <>
              <GroupBlock
                kind="tiket"
                label="Tiket"
                hits={data.tiket}
                seeAllHref={buildSeeAllHref("tiket", trimmed, role, bidangId)}
                onNavigate={onNavigate}
              />
              <GroupBlock
                kind="aspirasi"
                label="Aspirasi"
                hits={data.aspirasi}
                seeAllHref={buildSeeAllHref("aspirasi", trimmed, role, bidangId)}
                onNavigate={onNavigate}
              />
              <GroupBlock
                kind="kb"
                label="Basis Pengetahuan"
                hits={data.kb}
                seeAllHref={buildSeeAllHref("kb", trimmed, role, bidangId)}
                onNavigate={onNavigate}
              />
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}
