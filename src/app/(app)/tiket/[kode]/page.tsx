import Link from "next/link";
import { notFound } from "next/navigation";

import { requireUser } from "@/application/auth/session";
import { formatDate, formatRelative } from "@/application/format";
import { getTicketByKode } from "@/application/tickets/queries";
import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketEventType } from "@/generated/prisma/client";
import { Icon, type IconName } from "@/presentation/components/icon";
import {
  Avatar,
  Stars,
  TCat,
  TPriority,
  TStatus,
} from "@/presentation/components/ticket-atoms";
import {
  AssignButton,
  RatingClose,
  ReplyBox,
  StatusControls,
} from "./ticket-actions";

const tlIcon = (tipe: TicketEventType): IconName =>
  tipe === "BUAT" ? "plus" : tipe === "TUTUP" ? "check" : tipe === "STATUS" ? "clock" : "message";

export default async function TicketDetailPage({
  params,
}: {
  params: Promise<{ kode: string }>;
}) {
  const { kode } = await params;
  const user = await requireUser();
  const ticket = await getTicketByKode(decodeURIComponent(kode));
  if (!ticket) notFound();

  const isOwner = ticket.pelaporId === user.id;
  const isHandler =
    user.role === "SUPERADMIN" ||
    user.role === "PIMPINAN" ||
    (user.role === "ADMIN" && ticket.bidangId === user.bidangId);
  if (!isOwner && !isHandler) notFound();

  // PIMPINAN is read-only (oversight); only ADMIN-in-scope / SUPERADMIN mutate.
  const canHandle =
    user.role === "SUPERADMIN" ||
    (user.role === "ADMIN" && ticket.bidangId === user.bidangId);
  const canReply = (canHandle || isOwner) && ticket.status !== "DITUTUP";
  const canClose = isOwner && ticket.status === "SELESAI";
  const canAssign =
    canHandle &&
    !ticket.assignee &&
    ticket.status !== "DITUTUP" &&
    ticket.status !== "SELESAI";
  const showStatusControls =
    canHandle &&
    (ticket.status === "BARU" ||
      ticket.status === "DIPROSES" ||
      ticket.status === "TERTUNDA");

  const backHref = user.role === "PEGAWAI" ? "/tiket-saya" : "/kotak-masuk";

  return (
    <div>
      <Link href={backHref} className="t-back">
        <Icon name="arrowLeft" size={16} /> Kembali
      </Link>

      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 6 }}>
        <span
          style={{
            fontFamily: "var(--font-mono)",
            fontSize: 12.5,
            color: "hsl(var(--content-tertiary))",
          }}
        >
          {ticket.kode}
        </span>
        <TStatus status={ticket.status} />
      </div>
      <h1
        style={{
          fontSize: 21,
          fontWeight: 700,
          color: "hsl(var(--content-primary))",
          margin: 0,
          letterSpacing: "-.01em",
        }}
      >
        {ticket.judul}
      </h1>

      <div
        style={{
          display: "flex",
          gap: 9,
          alignItems: "center",
          margin: "12px 0 22px",
          flexWrap: "wrap",
        }}
      >
        <TCat
          label={ticket.kategori.label}
          icon={ticket.kategori.icon}
          bidangColor={ticket.kategori.bidangColor}
        />
        <TPriority level={ticket.prioritas} />
        <span className="t-dot-sep" />
        <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
          Dibuat {formatDate(ticket.createdAt, true)}
        </span>
      </div>

      <div className="t-detail">
        <div>
          {/* original report */}
          <div className="t-panel" style={{ padding: 0, marginBottom: 22 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                padding: "12px 16px",
                borderBottom: "1px solid hsl(var(--border-subtle))",
                background: "hsl(var(--surface-sunken))",
              }}
            >
              <Avatar inisial={ticket.pelapor.inisial} nama={ticket.pelapor.nama} size={28} />
              <div style={{ flex: 1 }}>
                <span style={{ fontWeight: 700, fontSize: 13 }}>{ticket.pelapor.nama}</span>
                <span style={{ fontSize: 12, color: "hsl(var(--content-tertiary))" }}>
                  {" "}
                  membuka laporan ini
                </span>
              </div>
              <span style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))" }}>
                {formatRelative(ticket.createdAt)}
              </span>
            </div>
            <div
              style={{
                padding: "16px 18px",
                fontSize: 14,
                lineHeight: 1.6,
                color: "hsl(var(--content-primary))",
                whiteSpace: "pre-wrap",
              }}
            >
              {ticket.deskripsi}
            </div>
          </div>

          {/* timeline */}
          <div className="t-meta-row__k" style={{ marginBottom: 14 }}>
            Riwayat penanganan
          </div>
          <div className="t-timeline">
            {ticket.events.map((r) => (
              <div className="t-tl" key={r.id}>
                <span
                  className="t-tl__dot"
                  style={
                    r.tipe === "TUTUP"
                      ? {
                          borderColor: "hsl(var(--feedback-success))",
                          color: "hsl(var(--feedback-success))",
                        }
                      : undefined
                  }
                >
                  <Icon name={tlIcon(r.tipe)} size={13} />
                </span>
                <div className="t-tl__head">
                  <span className="t-tl__who">{r.user?.nama ?? "Sistem"}</span>{" "}
                  {r.tipe === "KOMENTAR" ? "menulis" : ""}
                </div>
                <div className="t-tl__time">{formatDate(r.createdAt, true)}</div>
                {r.tipe === "KOMENTAR" ? (
                  <div className="t-tl__body">{r.teks}</div>
                ) : (
                  <div
                    style={{
                      fontSize: 13,
                      color: "hsl(var(--content-secondary))",
                      marginTop: 3,
                    }}
                  >
                    {r.teks}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* owner: rate & close when admin marked resolved */}
          {canClose && <RatingClose kode={ticket.kode} />}

          {/* admin/owner: reply while open */}
          {canReply && <ReplyBox kode={ticket.kode} isAdmin={canHandle} />}

          {/* closed: rating */}
          {ticket.status === "DITUTUP" && ticket.rating != null && (
            <div
              className="t-replybox"
              style={{
                background: "hsl(var(--feedback-success-bg))",
                borderColor: "hsl(var(--feedback-success))",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Stars value={ticket.rating} size={20} />
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: "hsl(var(--content-primary))",
                  }}
                >
                  {ticket.rating}/5 dari pelapor
                </span>
              </div>
              {ticket.ulasan && (
                <div
                  style={{
                    fontSize: 13.5,
                    color: "hsl(var(--content-primary))",
                    fontStyle: "italic",
                  }}
                >
                  &ldquo;{ticket.ulasan}&rdquo;
                </div>
              )}
            </div>
          )}
        </div>

        {/* sidebar */}
        <div className="t-meta-card">
          <div className="t-meta-row">
            <div className="t-meta-row__k">Status</div>
            <TStatus status={ticket.status} />
            <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 6 }}>
              {STATUS_CONFIG[ticket.status].desc}
            </div>
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Pelapor</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar inisial={ticket.pelapor.inisial} nama={ticket.pelapor.nama} size={24} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>{ticket.pelapor.nama}</span>
            </div>
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Ditugaskan kepada</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Avatar
                inisial={ticket.assignee?.inisial}
                nama={ticket.assignee?.nama}
                color={ticket.assignee?.bidangColor}
                size={24}
              />
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 500,
                  color: ticket.assignee
                    ? "hsl(var(--content-primary))"
                    : "hsl(var(--content-tertiary))",
                }}
              >
                {ticket.assignee ? ticket.assignee.nama : "Belum ditugaskan"}
              </span>
            </div>
            {canAssign && <AssignButton kode={ticket.kode} />}
          </div>
          <div className="t-meta-row">
            <div className="t-meta-row__k">Kategori</div>
            <TCat
              label={ticket.kategori.label}
              icon={ticket.kategori.icon}
              bidangColor={ticket.kategori.bidangColor}
            />
            <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 6 }}>
              Ditangani {ticket.bidangLabel}
            </div>
          </div>
          {showStatusControls && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Tindakan admin</div>
              <StatusControls kode={ticket.kode} status={ticket.status} />
            </div>
          )}
          {canHandle && ticket.status === "SELESAI" && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Tindakan admin</div>
              <div style={{ fontSize: 12, color: "hsl(var(--content-secondary))" }}>
                Menunggu konfirmasi &amp; penilaian dari pelapor.
              </div>
            </div>
          )}
          {ticket.lokasi && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Lokasi</div>
              <div style={{ fontSize: 13 }}>{ticket.lokasi}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
