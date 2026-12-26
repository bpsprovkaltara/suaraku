"use client";

import { useState } from "react";

import type { TicketAttachmentDTO } from "@/core/repositories/ITicketRepository";
import { Icon } from "@/presentation/components/icon";
import { ticketAttachmentUrl } from "@/presentation/hooks/use-tickets";
import { EXPAND_IN } from "@/presentation/lib/motion-classes";

function canPreview(mime: string): boolean {
  return mime.startsWith("image/") || mime === "application/pdf";
}

export function TicketAttachments({
  kode,
  attachments,
  embedded = false,
}: {
  kode: string;
  attachments: TicketAttachmentDTO[];
  embedded?: boolean;
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);

  if (attachments.length === 0) return null;

  const images = attachments.filter((a) => a.mime.startsWith("image/"));
  const files = attachments.filter((a) => !a.mime.startsWith("image/"));

  const preview = attachments.find((a) => a.id === previewId && canPreview(a.mime)) ?? null;
  const previewHref = preview ? ticketAttachmentUrl(kode, preview.id) : null;

  // `embedded` renders the section inside another card (the report card) with a
  // top divider; standalone keeps its own panel chrome.
  const wrapperClass = embedded ? undefined : "t-panel";
  const wrapperStyle = embedded
    ? { borderTop: "1px solid hsl(var(--border-subtle))", padding: "14px 18px 16px" }
    : { padding: "14px 16px 16px" };

  function toggle(id: string) {
    setPreviewId((cur) => (cur === id ? null : id));
  }

  return (
    <div className={wrapperClass} style={wrapperStyle}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 7,
          marginBottom: 12,
          fontSize: 12,
          fontWeight: 700,
          color: "hsl(var(--content-secondary))",
        }}
      >
        <Icon name="paperclip" size={14} />
        <span>Lampiran</span>
        <span
          style={{
            fontSize: 11,
            background: "hsl(var(--surface-sunken))",
            border: "1px solid hsl(var(--border-subtle))",
            color: "hsl(var(--content-secondary))",
            padding: "1px 6px",
            borderRadius: 9999,
            fontWeight: 600,
          }}
        >
          {attachments.length}
        </span>
      </div>

      {images.length > 0 && (
        <div className="t-attach-grid">
          {images.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`t-attach-tile${previewId === a.id ? " is-active" : ""}`}
              onClick={() => toggle(a.id)}
              aria-expanded={previewId === a.id}
              title={a.namaFile}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={ticketAttachmentUrl(kode, a.id)} alt={a.namaFile} />
            </button>
          ))}
        </div>
      )}

      {files.length > 0 && (
        <div className="t-attach-chips" style={{ marginTop: images.length > 0 ? 8 : 0 }}>
          {files.map((a) => {
            const href = ticketAttachmentUrl(kode, a.id);
            if (canPreview(a.mime)) {
              return (
                <button
                  key={a.id}
                  type="button"
                  className={`t-attach-chip${previewId === a.id ? " is-active" : ""}`}
                  onClick={() => toggle(a.id)}
                  aria-expanded={previewId === a.id}
                  title={a.namaFile}
                >
                  <Icon name="fileText" size={15} />
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {a.namaFile}
                  </span>
                </button>
              );
            }
            return (
              <a
                key={a.id}
                href={`${href}?download=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="t-attach-chip"
                title={`Unduh ${a.namaFile}`}
              >
                <Icon name="fileText" size={15} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {a.namaFile}
                </span>
                <Icon name="download" size={13} />
              </a>
            );
          })}
        </div>
      )}

      {preview && previewHref && (
        <div key={preview.id} className={`t-attach-preview ${EXPAND_IN}`} aria-live="polite">
          <div className="t-attach-preview__head">
            <span className="t-attach-preview__title">{preview.namaFile}</span>
            <span style={{ display: "flex", gap: 6 }}>
              <a
                href={`${previewHref}?download=1`}
                target="_blank"
                rel="noopener noreferrer"
                className="t-attach-action"
              >
                <Icon name="download" size={14} />
                Unduh
              </a>
              <button type="button" className="t-attach-action" onClick={() => setPreviewId(null)}>
                <Icon name="x" size={14} />
                Tutup
              </button>
            </span>
          </div>
          {preview.mime.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={previewHref} alt={preview.namaFile} className="t-attach-preview__image" />
          ) : (
            <iframe
              src={previewHref}
              title={`Pratinjau ${preview.namaFile}`}
              className="t-attach-preview__pdf"
            />
          )}
        </div>
      )}
    </div>
  );
}
