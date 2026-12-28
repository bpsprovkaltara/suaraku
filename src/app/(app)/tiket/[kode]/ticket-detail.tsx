"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { ConfirmDialog } from "@/presentation/components/ui/confirm-action-dialog";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";

import { formatDate, formatRelative } from "@/application/format";
import { PRIORITY_CONFIG, STATUS_CONFIG } from "@/application/tickets/status";
import { isWithinEditWindow } from "@/core/services/edit-window";
import type { Priority, Role, TicketEventType } from "@/core/entities/enums";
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
  RatingCloseTrigger,
  ReplyBox,
  StatusControls,
} from "./ticket-actions";
import { TicketAttachments } from "./ticket-attachments";
import { SlaBadge } from "@/presentation/components/sla-badge";
import { TicketCreatedToast } from "./ticket-created-toast";
import { Drawer } from "@/presentation/components/drawer";
import { TicketDetailSkeleton } from "@/presentation/components/skeleton";
import { useDeleteTicket, useTicket, useUpdateTicket } from "@/presentation/hooks/use-tickets";
import { ApiClientError } from "@/presentation/lib/api-client";
import { useNewKeys } from "@/presentation/hooks/use-new-keys";
import { FADE_IN, REVEAL } from "@/presentation/lib/motion-classes";
import { cn } from "@/presentation/lib/utils";

const PRIORITIES: Priority[] = ["RENDAH", "SEDANG", "TINGGI", "KRITIS"];

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

type Viewer = {
  id: string;
  role: Role;
  bidangId: string | null;
};

const getTlIcon = (tipe: TicketEventType, teks: string): IconName => {
  if (tipe === "BUAT") return "plus";
  if (tipe === "TUTUP") return "check";
  if (tipe === "STATUS") {
    if (teks.toLowerCase().includes("ditugaskan")) return "user";
    return "clock";
  }
  return "message";
};

export function TicketDetail({ kode, viewer }: { kode: string; viewer: Viewer }) {
  const router = useRouter();
  const { data: ticket, isLoading, isError, error } = useTicket(kode);

  const updateTicket = useUpdateTicket(kode);
  const deleteTicket = useDeleteTicket();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [prioritas, setPrioritas] = useState<Priority>("SEDANG");
  const [lokasi, setLokasi] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const isNewEvent = useNewKeys(ticket?.events.map((e) => e.id) ?? [], !!ticket);

  if (isLoading) {
    return <TicketDetailSkeleton />;
  }

  if (isError || !ticket) {
    const message =
      error instanceof ApiClientError
        ? error.message
        : "Detail tiket tidak dapat dimuat.";
    const hint =
      error instanceof ApiClientError && error.status === 500
        ? "Coba muat ulang halaman. Jika masih gagal, jalankan pnpm db:push lalu restart server dev."
        : null;

    return (
      <div className="t-panel" style={{ padding: 18 }}>
        <div>{message}</div>
        {hint && (
          <div style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))", marginTop: 8 }}>
            {hint}
          </div>
        )}
      </div>
    );
  }

  const isOwner = ticket.pelaporId === viewer.id;
  // Handler = SUPERADMIN, or an ADMIN/PEGAWAI scoped to the ticket's bidang.
  // PIMPINAN is read-only (oversight).
  const inBidang = ticket.bidangId === viewer.bidangId;
  const canHandle =
    viewer.role === "SUPERADMIN" ||
    ((viewer.role === "ADMIN" || viewer.role === "PEGAWAI") &&
      viewer.bidangId !== null &&
      inBidang);
  // Only a SUPERADMIN or the bidang ADMIN may delegate the ticket to someone.
  const canDelegate =
    viewer.role === "SUPERADMIN" || (viewer.role === "ADMIN" && inBidang);
  const canReply = (canHandle || isOwner) && ticket.status !== "DITUTUP";
  const canClose = isOwner && ticket.status === "SELESAI";
  // Server enforces this by userId; here we gate the UI using the event author.
  const hasHandlerReply = ticket.events.some(
    (e) => e.tipe === "KOMENTAR" && e.user != null && e.user.nama !== ticket.pelapor.nama,
  );
  const canAssign =
    canDelegate && ticket.status !== "DITUTUP" && ticket.status !== "SELESAI";
  const showStatusControls =
    canHandle &&
    (ticket.status === "BARU" ||
      ticket.status === "DIPROSES" ||
      ticket.status === "TERTUNDA");

  // PEGAWAI viewing their own ticket came from /tiket-saya; viewing a bidang
  // ticket from /kotak-masuk. All other roles always come from /kotak-masuk.
  const backHref =
    viewer.role === "PEGAWAI"
      ? isOwner
        ? "/tiket-saya"
        : "/kotak-masuk"
      : "/kotak-masuk";

  // Edit/delete: reporter only, still unassigned, within the 24h window.
  const canEdit =
    isOwner && ticket.assignee === null && isWithinEditWindow(new Date(ticket.createdAt));
  const editFormValid = judul.trim().length >= 5 && deskripsi.trim().length >= 15;

  function openEdit() {
    if (!ticket) return;
    setJudul(ticket.judul);
    setDeskripsi(ticket.deskripsi);
    setPrioritas(ticket.prioritas);
    setLokasi(ticket.lokasi ?? "");
    setFormError(null);
    setEditOpen(true);
  }

  async function handleSaveEdit() {
    setFormError(null);
    try {
      await updateTicket.mutateAsync({ judul, deskripsi, prioritas, lokasi: lokasi.trim() || null });
      setEditOpen(false);
    } catch (e) {
      setFormError(getErrorMessage(e));
    }
  }

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteTicket.mutateAsync(kode);
      router.push(backHref);
      return true;
    } catch (e) {
      setDeleteError(getErrorMessage(e));
      return false;
    }
  }

  return (
    <div className={FADE_IN}>
      <Suspense>
        <TicketCreatedToast kode={ticket.kode} />
      </Suspense>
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
        <span key={ticket.status} className={cn("inline-flex", FADE_IN)}>
          <TStatus status={ticket.status} />
        </span>
        {canEdit && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 6 }}>
            <Button variant="ghost" size="sm" onClick={openEdit}>
              <Icon name="edit" size={15} /> Ubah
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setDeleteError(null);
                setDeleteOpen(true);
              }}
              style={{ color: "hsl(var(--feedback-danger))" }}
            >
              <Icon name="trash" size={15} /> Hapus
            </Button>
          </div>
        )}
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
            <TicketAttachments
              kode={ticket.kode}
              attachments={ticket.attachments ?? []}
              embedded
            />
          </div>

          {/* timeline — comments + history, chronological (GitHub issue style) */}
          <div className="t-meta-row__k" style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}>
            <span>Riwayat &amp; diskusi</span>
            <span style={{ 
              fontSize: 11, 
              background: "hsl(var(--surface-sunken))", 
              border: "1px solid hsl(var(--border-subtle))",
              color: "hsl(var(--content-secondary))",
              padding: "1px 6px",
              borderRadius: "9999px",
              fontWeight: 600,
            }}>
              {ticket.events.length} aktivitas
            </span>
          </div>
          <div className="t-timeline">
            {ticket.events.map((r) => {
              const isPelapor = r.user?.nama === ticket.pelapor.nama;
              const isAdmin = r.user?.role === "ADMIN" || r.user?.role === "SUPERADMIN";
              const isPimpinan = r.user?.role === "PIMPINAN";

              // Define custom dot colors/icons for better visual hierarchy
              let dotBg = "hsl(var(--surface-sunken))";
              let dotBorder = "hsl(var(--border-strong))";
              let dotColor = "hsl(var(--content-secondary))";
              
              if (r.tipe === "BUAT") {
                dotBg = "hsl(var(--brand-primary) / .08)";
                dotBorder = "hsl(var(--brand-primary) / .3)";
                dotColor = "hsl(var(--brand-primary))";
              } else if (r.tipe === "TUTUP") {
                dotBg = "hsl(var(--feedback-success) / .08)";
                dotBorder = "hsl(var(--feedback-success) / .3)";
                dotColor = "hsl(var(--feedback-success))";
              } else if (r.tipe === "STATUS") {
                dotBg = "hsl(var(--brand-accent) / .08)";
                dotBorder = "hsl(var(--brand-accent) / .3)";
                dotColor = "hsl(var(--brand-accent))";
              } else if (r.tipe === "KOMENTAR") {
                dotBg = "hsl(262 80% 50% / .08)";
                dotBorder = "hsl(262 80% 50% / .25)";
                dotColor = "hsl(262 80% 50%)";
              }

              return (
                <div
                  className={cn(r.tipe === "KOMENTAR" ? "t-tl t-tl--comment" : "t-tl", isNewEvent(r.id) && REVEAL)}
                  key={r.id}
                >
                  <span
                    className="t-tl__dot"
                    style={{
                      background: `linear-gradient(${dotBg}, ${dotBg}), hsl(var(--surface-canvas))`,
                      borderColor: dotBorder,
                      color: dotColor,
                    }}
                  >
                    <Icon name={getTlIcon(r.tipe, r.teks)} size={12} strokeWidth={2.5} />
                  </span>

                  {r.tipe === "KOMENTAR" ? (
                    <div 
                      className="t-tl__body"
                      style={{
                        background: isAdmin ? "hsl(var(--brand-primary) / .02)" : "hsl(var(--surface-raised))",
                        borderColor: isAdmin ? "hsl(var(--brand-primary) / .14)" : "hsl(var(--border-subtle))",
                        borderWidth: "1.5px",
                        borderStyle: "solid",
                        borderRadius: "12px",
                        padding: "16px",
                        boxShadow: "var(--shadow-xs)",
                        transition: "var(--t-transition-ui-base)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                        <Avatar inisial={r.user?.inisial} nama={r.user?.nama} color={r.user?.bidangColor} size={28} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 700, fontSize: 13.5, color: "hsl(var(--content-primary))" }}>
                              {r.user?.nama ?? "Sistem"}
                            </span>
                            {isAdmin && (
                              <span style={{ 
                                fontSize: 10, 
                                fontWeight: 700, 
                                background: "hsl(var(--brand-primary) / .08)", 
                                color: "hsl(var(--brand-primary))", 
                                padding: "2px 6px", 
                                borderRadius: "4px" 
                              }}>
                                Petugas
                              </span>
                            )}
                            {isPelapor && (
                              <span style={{ 
                                fontSize: 10, 
                                fontWeight: 700, 
                                background: "hsl(var(--navy-500) / .08)", 
                                color: "hsl(var(--navy-600))", 
                                padding: "2px 6px", 
                                borderRadius: "4px" 
                              }}>
                                Pelapor
                              </span>
                            )}
                            {isPimpinan && (
                              <span style={{ 
                                fontSize: 10, 
                                fontWeight: 700, 
                                background: "hsl(var(--amber-500) / .08)", 
                                color: "hsl(var(--amber-600))", 
                                padding: "2px 6px", 
                                borderRadius: "4px" 
                              }}>
                                Pimpinan
                              </span>
                            )}
                          </div>
                          <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 1 }}>
                            {formatRelative(r.createdAt)} · {formatDate(r.createdAt, true)}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: 14, color: "hsl(var(--content-primary))", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                        {r.teks}
                      </div>
                      {r.attachments.length > 0 && (
                        <div style={{ marginTop: 4 }}>
                          <TicketAttachments kode={ticket.kode} attachments={r.attachments} embedded />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ paddingLeft: 4, paddingTop: 1 }}>
                      <div style={{ fontSize: 13.5, color: "hsl(var(--content-secondary))", lineHeight: 1.5 }}>
                        {r.user && (
                          <span style={{ fontWeight: 600, color: "hsl(var(--content-primary))", marginRight: 4 }}>
                            {r.user.nama}
                          </span>
                        )}
                        <span>{r.teks}</span>
                      </div>
                      <div style={{ fontSize: 11, color: "hsl(var(--content-tertiary))", marginTop: 3 }}>
                        {formatRelative(r.createdAt)} · {formatDate(r.createdAt, true)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* admin/owner reply into the handling timeline.
              Owner closes via the modal trigger placed left of the submit. */}
          {canReply && (
            <ReplyBox
              kode={ticket.kode}
              isAdmin={canHandle}
              leadingAction={canClose ? <RatingCloseTrigger kode={ticket.kode} /> : undefined}
            />
          )}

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
            <span key={ticket.status} className={cn("inline-flex", FADE_IN)}>
              <TStatus status={ticket.status} />
            </span>
            <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 6 }}>
              {STATUS_CONFIG[ticket.status].desc}
            </div>
          </div>
          {ticket.sla && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Target penyelesaian</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>
                  {formatDate(ticket.sla.tenggatAt, true)}
                </span>
                <SlaBadge status={ticket.status} sla={ticket.sla} />
              </div>
              {ticket.status === "TERTUNDA" && (
                <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 6 }}>
                  Waktu berhenti selama tiket tertunda; tenggat bergeser saat dilanjutkan.
                </div>
              )}
            </div>
          )}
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
              <div className="t-meta-row__k">Tindakan penanganan</div>
              <StatusControls
                kode={ticket.kode}
                status={ticket.status}
                canResolve={hasHandlerReply}
              />
            </div>
          )}
          {canHandle && ticket.status === "SELESAI" && (
            <div className="t-meta-row">
              <div className="t-meta-row__k">Tindakan penanganan</div>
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

      {/* Edit drawer */}
      <Drawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        icon="edit"
        title="Ubah Tiket"
        desc="Perbarui laporan Anda. Hanya bisa selama 24 jam & sebelum ditugaskan."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={updateTicket.isPending}>
              Batal
            </Button>
            <Button
              onClick={handleSaveEdit}
              loading={updateTicket.isPending}
              disabled={!editFormValid || updateTicket.isPending}
            >
              Simpan
            </Button>
          </>
        }
      >
        <div className="t-field">
          <Label className="text-sm" htmlFor="te-judul">
            Judul <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input id="te-judul" value={judul} onChange={(e) => setJudul(e.target.value)} maxLength={160} />
          <div className="t-hintsm">Minimal 5 karakter.</div>
        </div>
        <div className="t-field">
          <Label className="text-sm" htmlFor="te-desk">
            Deskripsi <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Textarea
            className="text-sm"
            id="te-desk"
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            maxLength={4000}
          />
          <div className="t-hintsm">Minimal 15 karakter.</div>
        </div>
        <div className="t-field">
          <Label className="text-sm">Prioritas</Label>
          <div className="t-priorow">
            {PRIORITIES.map((p) => (
              <button
                key={p}
                type="button"
                className={`t-priochip${prioritas === p ? " is-sel" : ""}`}
                style={
                  prioritas === p
                    ? {
                        borderColor: `hsl(${PRIORITY_CONFIG[p].hsl})`,
                        color: `hsl(${PRIORITY_CONFIG[p].hsl})`,
                        boxShadow: `0 0 0 3px hsl(${PRIORITY_CONFIG[p].hsl} / .1)`,
                      }
                    : undefined
                }
                onClick={() => setPrioritas(p)}
              >
                {PRIORITY_CONFIG[p].label}
              </button>
            ))}
          </div>
        </div>
        <div className="t-field">
          <Label className="text-sm" htmlFor="te-lok">
            Lokasi <span style={{ fontWeight: 400 }}>(opsional)</span>
          </Label>
          <Input id="te-lok" value={lokasi} onChange={(e) => setLokasi(e.target.value)} maxLength={160} />
        </div>
        {formError && (
          <div style={{ fontSize: 13, color: "hsl(var(--feedback-danger))", marginTop: 4 }}>{formError}</div>
        )}
      </Drawer>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          if (!open) setDeleteOpen(false);
        }}
        variant="destructive"
        showReason={false}
        title="Hapus Tiket"
        confirmLabel="Hapus"
        busy={deleteTicket.isPending}
        error={deleteError}
        onConfirm={handleDelete}
        description={`Yakin ingin menghapus tiket "${ticket.judul}" secara permanen? Tindakan ini tidak dapat dibatalkan.`}
      />
    </div>
  );
}
