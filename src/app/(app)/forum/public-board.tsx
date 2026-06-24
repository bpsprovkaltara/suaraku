"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input } from "@bpsprovkaltara/design-system";

import { formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { TablePagination } from "@/presentation/components/table-pagination";
import { useAspirasiList } from "@/presentation/hooks/use-aspirasi";

const PAGE_SIZE = 10;

export function PublicBoard() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const { data, isLoading, isError } = useAspirasiList({ q: q.trim() || undefined, page, pageSize: PAGE_SIZE });

  const items = data?.items ?? [];

  return (
    <div>
      <div
        className="t-pagehead"
        style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}
      >
        <div>
          <h1>Forum Aspirasi</h1>
          <p>Aspirasi terbuka dari seluruh pegawai. Beri dukungan dan ikut berdiskusi.</p>
        </div>
        <Button onClick={() => router.push("/forum/buat")} style={{ flexShrink: 0 }}>
          <Icon name="plus" size={15} /> Buat Aspirasi
        </Button>
      </div>

      {/* Search bar */}
      <div className="t-filterbar">
        <div className="t-search t-search--grow">
          <Icon name="search" size={14} className="t-search__ico" />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari aspirasi berdasarkan judul atau isi…"
            style={{ paddingLeft: 32, height: 36 }}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="t-tklist" aria-hidden>
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="t-tkcard t-tkcard--skeleton">
              <div className="t-tkcard__main">
                <div className="t-skel" style={{ width: 90, height: 11 }} />
                <div className="t-skel" style={{ width: "55%", height: 15, margin: "8px 0 10px" }} />
                <div className="t-skel" style={{ width: 180, height: 20 }} />
              </div>
              <div className="t-skel" style={{ width: 60, height: 12 }} />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="t-empty">
          <div className="t-empty__ico">
            <Icon name="alert" size={24} />
          </div>
          <div className="t-empty__title">Aspirasi tidak dapat dimuat.</div>
          <div className="t-empty__sub">Periksa koneksi Anda lalu coba lagi.</div>
        </div>
      ) : items.length === 0 ? (
        <div className="t-empty">
          <div className="t-empty__ico">
            <Icon name="messageCircle" size={24} />
          </div>
          <div className="t-empty__title">
            {q.trim() ? "Tidak ada aspirasi yang cocok." : "Belum ada aspirasi."}
          </div>
          <div className="t-empty__sub">
            {q.trim() ? "Coba kata kunci lain." : "Jadilah yang pertama membuat aspirasi."}
          </div>
        </div>
      ) : (
        <>
          <StaggerList className="t-tklist">
            {items.map((a) => (
              <StaggerItem key={a.id}>
                <Link href={`/forum/${a.kode}`} className="t-tkcard">
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      minWidth: 48,
                      padding: "0 8px 0 0",
                      color: "hsl(var(--content-secondary))",
                    }}
                  >
                    <Icon name="caretUp" size={18} />
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{a.voteCount}</span>
                  </div>
                  <div className="t-tkcard__main">
                    <div className="t-tkcard__id">{a.kode}</div>
                    <div className="t-tkcard__title">{a.judul}</div>
                    <div className="t-tkcard__meta">
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 5,
                          fontSize: 12.5,
                          color: "hsl(var(--content-tertiary))",
                        }}
                      >
                        <Icon name="messageCircle" size={14} /> {a.commentCount} komentar
                      </span>
                      <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
                        oleh {a.pelapor.nama}
                      </span>
                    </div>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "flex-end",
                      gap: 8,
                    }}
                  >
                    <span className="t-tkcard__time">{formatRelative(a.createdAt)}</span>
                    <Icon
                      name="chevronRight"
                      size={16}
                      style={{ color: "hsl(var(--content-tertiary))" }}
                    />
                  </div>
                </Link>
              </StaggerItem>
            ))}
          </StaggerList>

          <TablePagination
            page={data?.page ?? 1}
            totalPages={data?.totalPages ?? 1}
            total={data?.total ?? 0}
            unit="aspirasi"
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
