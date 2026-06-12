"use client";

import { useMemo, useState } from "react";
import { Badge } from "@bpsprovkaltara/design-system";

import { useAnonFeedbackList } from "@/presentation/hooks/use-anon-feedback";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function FeedbackReview() {
  const { data, isLoading, isError, error } = useAnonFeedbackList();
  const [activeFilter, setActiveFilter] = useState<string>("Semua");

  const distinctKategori = useMemo(() => {
    if (!data) return [];
    const cats = new Set(data.map((d) => d.kategoriBebas).filter(Boolean) as string[]);
    return Array.from(cats).sort();
  }, [data]);

  const filterOptions = ["Semua", ...distinctKategori];

  const shown = useMemo(() => {
    if (!data) return [];
    if (activeFilter === "Semua") return data;
    return data.filter((d) => d.kategoriBebas === activeFilter);
  }, [data, activeFilter]);

  return (
    <div>
      <div className="t-pagehead">
        <h1>Tinjau Kritik &amp; Saran</h1>
        <p>
          Masukan anonim dari seluruh pegawai.
          {data && (
            <> &mdash; <strong>{data.length}</strong> masukan diterima.</>
          )}
        </p>
      </div>

      {isLoading && <div className="t-empty">Memuat…</div>}

      {isError && (
        <div className="t-empty">
          {error instanceof Error ? error.message : "Gagal memuat data."}
        </div>
      )}

      {!isLoading && !isError && data && (
        <>
          {/* Category filter chips */}
          {distinctKategori.length > 0 && (
            <div className="t-priorow" style={{ marginBottom: 16 }}>
              {filterOptions.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  className={`t-priochip${activeFilter === opt ? " is-sel" : ""}`}
                  onClick={() => setActiveFilter(opt)}
                >
                  {opt}
                </button>
              ))}
            </div>
          )}

          {shown.length === 0 ? (
            <div className="t-empty">Belum ada masukan.</div>
          ) : (
            <div className="t-tklist">
              {shown.map((item) => (
                <div key={item.id} className="t-tkcard" style={{ cursor: "default" }}>
                  <div className="t-tkcard__main">
                    <p
                      className="t-tkcard__title"
                      style={{ whiteSpace: "pre-wrap", fontWeight: 400 }}
                    >
                      {item.isi}
                    </p>
                    <div className="t-tkcard__meta">
                      {item.kategoriBebas && (
                        <Badge variant="secondary">{item.kategoriBebas}</Badge>
                      )}
                      <span
                        className="t-tkcard__time"
                        style={{ marginLeft: "auto" }}
                      >
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
