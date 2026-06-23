"use client";

import Link from "next/link";
import { useState } from "react";

import { formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
import { StaggerItem, StaggerList } from "@/presentation/components/fade-in";
import { TCat, TStatus } from "@/presentation/components/ticket-atoms";
import { TablePagination } from "@/presentation/components/table-pagination";
import { usePublicTickets } from "@/presentation/hooks/use-tickets";

const PAGE_SIZE = 10;

export function PublicBoard() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isError } = usePublicTickets({ page, pageSize: PAGE_SIZE });

  const items = data?.items ?? [];

  return (
    <div>
      <div className="t-pagehead">
        <h1>Forum Aspirasi</h1>
        <p>Tiket terbuka dari seluruh pegawai. Beri dukungan dan ikut berdiskusi.</p>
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
          <div className="t-empty__title">Belum ada aspirasi publik.</div>
          <div className="t-empty__sub">Tiket yang ditandai publik akan muncul di sini.</div>
        </div>
      ) : (
        <>
          <StaggerList className="t-tklist">
            {items.map((t) => (
              <StaggerItem key={t.id}>
                <Link href={`/tiket/${t.kode}`} className="t-tkcard">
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
                    <span style={{ fontWeight: 700, fontSize: 15 }}>{t.voteCount}</span>
                  </div>
                  <div className="t-tkcard__main">
                    <div className="t-tkcard__id">{t.kode}</div>
                    <div className="t-tkcard__title">{t.judul}</div>
                    <div className="t-tkcard__meta">
                      <TStatus status={t.status} size="sm" />
                      <TCat
                        label={t.kategori.label}
                        icon={t.kategori.icon}
                        bidangColor={t.kategori.bidangColor}
                      />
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
                    <span className="t-tkcard__time">{formatRelative(t.updatedAt)}</span>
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
