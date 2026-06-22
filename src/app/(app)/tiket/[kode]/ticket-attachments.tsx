"use client";

import { useState } from "react";

import { formatRelative } from "@/application/format";
import type { TicketAttachmentDTO } from "@/core/repositories/ITicketRepository";
import { formatBytes } from "@/core/use-cases/tickets/attachment-policy";
import { Icon } from "@/presentation/components/icon";
import { ticketAttachmentUrl } from "@/presentation/hooks/use-tickets";

function attachmentIcon(mime: string) {
  if (mime.startsWith("image/")) return "eye" as const;
  return "fileText" as const;
}

function canPreview(mime: string): boolean {
  return mime.startsWith("image/") || mime === "application/pdf";
}

export function TicketAttachments({
  kode,
  attachments,
}: {
  kode: string;
  attachments: TicketAttachmentDTO[];
}) {
  const [previewId, setPreviewId] = useState<string | null>(null);

  if (attachments.length === 0) return null;

  const preview = attachments.find((a) => a.id === previewId && canPreview(a.mime)) ?? null;
  const previewHref = preview ? ticketAttachmentUrl(kode, preview.id) : null;

  return (
    <div className="t-panel" style={{ padding: 0, marginBottom: 22 }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          padding: "12px 16px",
          borderBottom: "1px solid hsl(var(--border-subtle))",
          background: "hsl(var(--surface-sunken))",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Icon name="paperclip" size={15} />
          <span style={{ fontWeight: 700, fontSize: 13 }}>Lampiran</span>
          <span
            style={{
              fontSize: 11,
              background: "hsl(var(--surface-raised))",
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
      </div>

      <div style={{ padding: "14px 16px 16px" }}>
        <ul className="t-attach-list">
          {attachments.map((a) => {
            const href = ticketAttachmentUrl(kode, a.id);
            const isImage = a.mime.startsWith("image/");
            const isPreviewable = canPreview(a.mime);
            const isSelected = previewId === a.id;
            return (
              <li key={a.id} className="t-attach-item">
                <div className="t-attach-item__link">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={href} alt={a.namaFile} className="t-attach-thumb" />
                  ) : (
                    <span className="t-attach-icon">
                      <Icon name={attachmentIcon(a.mime)} size={18} />
                    </span>
                  )}
                  <span className="t-attach-item__meta">
                    <span className="t-attach-item__name">{a.namaFile}</span>
                    <span className="t-attach-item__sub">
                      {formatBytes(a.size)}
                      {a.uploadedBy ? ` · ${a.uploadedBy.nama}` : ""}
                      {" · "}
                      {formatRelative(a.createdAt)}
                    </span>
                  </span>
                  <span className="t-attach-actions">
                    {isPreviewable && (
                      <button
                        type="button"
                        className="t-attach-action"
                        onClick={() => setPreviewId(isSelected ? null : a.id)}
                        aria-expanded={isSelected}
                      >
                        <Icon name="eye" size={14} />
                        {isSelected ? "Tutup" : "Lihat"}
                      </button>
                    )}
                    <a
                      href={`${href}?download=1`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="t-attach-action"
                    >
                      <Icon name="download" size={14} />
                      Unduh
                    </a>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>

        {preview && previewHref && (
          <div className="t-attach-preview" aria-live="polite">
            <div className="t-attach-preview__head">
              <span className="t-attach-preview__title">{preview.namaFile}</span>
              <button
                type="button"
                className="t-attach-action"
                onClick={() => setPreviewId(null)}
              >
                <Icon name="x" size={14} />
                Tutup
              </button>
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
    </div>
  );
}
