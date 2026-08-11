"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Input, Label, Textarea } from "@bpsprovkaltara/design-system";

import { formatDate, formatRelative } from "@/application/format";
import { isWithinEditWindow } from "@/core/use-cases/edit-window";
import { Icon } from "@/presentation/components/icon";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { Drawer } from "@/presentation/components/drawer";
import { Modal } from "@/presentation/components/modal";
import { TicketDetailSkeleton } from "@/presentation/components/skeleton";
import { useAspirasi, useDeleteAspirasi, useUpdateAspirasi } from "@/presentation/hooks/use-aspirasi";
import { ApiClientError } from "@/presentation/lib/api-client";
import { AspirasiAttachments } from "./aspirasi-attachments";
import { AspirasiDiscussion, ThreadVoteButton } from "./aspirasi-discussion";

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiClientError) return error.message;
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

export function AspirasiDetail({ kode, viewerId }: { kode: string; viewerId: string }) {
  const router = useRouter();
  const { data: aspirasi, isLoading, isError, error } = useAspirasi(kode);

  const updateAspirasi = useUpdateAspirasi(kode);
  const deleteAspirasi = useDeleteAspirasi();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [lokasi, setLokasi] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (isLoading) return <TicketDetailSkeleton />;

  if (isError || !aspirasi) {
    const message =
      error instanceof ApiClientError ? error.message : "Detail aspirasi tidak dapat dimuat.";
    return (
      <div className="t-panel" style={{ padding: 18 }}>
        <div>{message}</div>
      </div>
    );
  }

  const isOwner = aspirasi.pelaporId === viewerId;
  const canEdit = isOwner && isWithinEditWindow(new Date(aspirasi.createdAt));
  const formValid = judul.trim().length >= 5 && deskripsi.trim().length >= 15;

  function openEdit() {
    if (!aspirasi) return;
    setJudul(aspirasi.judul);
    setDeskripsi(aspirasi.deskripsi);
    setLokasi(aspirasi.lokasi ?? "");
    setFormError(null);
    setEditOpen(true);
  }

  async function handleSave() {
    setFormError(null);
    try {
      await updateAspirasi.mutateAsync({ judul, deskripsi, lokasi: lokasi.trim() || null });
      setEditOpen(false);
    } catch (e) {
      setFormError(getErrorMessage(e));
    }
  }

  async function handleDelete() {
    setDeleteError(null);
    try {
      await deleteAspirasi.mutateAsync(kode);
      router.push("/forum");
    } catch (e) {
      setDeleteError(getErrorMessage(e));
    }
  }

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <Link href="/forum" className="t-back">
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
          {aspirasi.kode}
        </span>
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
        {aspirasi.judul}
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
        <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
          Dibuat {formatDate(aspirasi.createdAt, true)}
        </span>
        {aspirasi.lokasi && (
          <>
            <span className="t-dot-sep" />
            <span style={{ fontSize: 12.5, color: "hsl(var(--content-tertiary))" }}>
              <Icon name="mapPin" size={12} /> {aspirasi.lokasi}
            </span>
          </>
        )}
        {canEdit && (
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, flexShrink: 0 }}>
            <Button variant="ghost" size="sm" onClick={openEdit}>
              <Icon name="edit" size={15} /> Ubah
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setDeleteError(null); setDeleteOpen(true); }}
              style={{ color: "hsl(var(--feedback-danger))" }}
            >
              <Icon name="trash" size={15} /> Hapus
            </Button>
          </div>
        )}
      </div>

      {/* original post */}
      <div className="t-aspirasi-post">
          <div className="t-panel" style={{ padding: 0 }}>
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
            <Avatar inisial={aspirasi.pelapor.inisial} nama={aspirasi.pelapor.nama} size={28} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <span style={{ fontWeight: 700, fontSize: 13 }}>{aspirasi.pelapor.nama}</span>
              <span style={{ fontSize: 12, color: "hsl(var(--content-tertiary))" }}>
                {" "}
                membuat aspirasi ini
              </span>
            </div>
            <span style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", flexShrink: 0 }}>
              {formatRelative(aspirasi.createdAt)}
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
            {aspirasi.deskripsi}
          </div>
          <AspirasiAttachments kode={aspirasi.kode} attachments={aspirasi.attachments ?? []} embedded />
        </div>

        <div className="t-aspirasi-votebar">
          {(aspirasi.attachments ?? []).length > 0 ? (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
                fontSize: 12,
                fontWeight: 600,
                color: "hsl(var(--content-tertiary))",
              }}
            >
              <Icon name="paperclip" size={13} />
              {aspirasi.attachments!.length} lampiran
            </span>
          ) : (
            <span />
          )}
          <div style={{ marginLeft: "auto" }}>
            <ThreadVoteButton kode={aspirasi.kode} initialVotes={aspirasi.voteCount} />
          </div>
        </div>
        </div>

        <AspirasiDiscussion kode={aspirasi.kode} canDiscuss canMarkSolution={isOwner} />

      {/* Edit drawer */}
      <Drawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        icon="edit"
        title="Ubah Aspirasi"
        desc="Perbarui aspirasi Anda. Hanya bisa dalam 24 jam sejak dibuat."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditOpen(false)} disabled={updateAspirasi.isPending}>
              Batal
            </Button>
            <Button onClick={handleSave} loading={updateAspirasi.isPending} disabled={!formValid || updateAspirasi.isPending}>
              Simpan
            </Button>
          </>
        }
      >
        <div className="t-field">
          <Label className="text-sm" htmlFor="ae-judul">
            Judul <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Input id="ae-judul" value={judul} onChange={(e) => setJudul(e.target.value)} maxLength={160} />
          <div className="t-hintsm">Minimal 5 karakter.</div>
        </div>
        <div className="t-field">
          <Label className="text-sm" htmlFor="ae-desk">
            Deskripsi <span style={{ color: "hsl(var(--feedback-danger))" }}>*</span>
          </Label>
          <Textarea
            className="text-sm"
            id="ae-desk"
            value={deskripsi}
            onChange={(e) => setDeskripsi(e.target.value)}
            maxLength={4000}
          />
          <div className="t-hintsm">Minimal 15 karakter.</div>
        </div>
        <div className="t-field">
          <Label className="text-sm" htmlFor="ae-lok">
            Lokasi <span style={{ fontWeight: 400 }}>(opsional)</span>
          </Label>
          <Input id="ae-lok" value={lokasi} onChange={(e) => setLokasi(e.target.value)} maxLength={160} />
        </div>
        {formError && (
          <div style={{ fontSize: 13, color: "hsl(var(--feedback-danger))", marginTop: 4 }}>{formError}</div>
        )}
      </Drawer>

      {/* Delete confirm */}
      <Modal
        className="t-modal--confirm"
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        icon="trash"
        title="Hapus Aspirasi"
        desc={`Yakin ingin menghapus aspirasi "${aspirasi.judul}" secara permanen?`}
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={deleteAspirasi.isPending}>
              Batal
            </Button>
            <Button
              onClick={handleDelete}
              loading={deleteAspirasi.isPending}
              disabled={deleteAspirasi.isPending}
              style={{ background: "hsl(var(--feedback-danger))", color: "#fff", border: "none" }}
            >
              Hapus
            </Button>
          </>
        }
      >
        <p style={{ fontSize: 13.5, color: "hsl(var(--content-secondary))", lineHeight: 1.55, margin: 0 }}>
          Tindakan ini tidak dapat dibatalkan. Komentar dan dukungan pada aspirasi ini juga akan terhapus.
        </p>
        {deleteError && (
          <div style={{ marginTop: 14, fontSize: 13, color: "hsl(var(--feedback-danger))", fontWeight: 600 }}>
            {deleteError}
          </div>
        )}
      </Modal>
    </div>
  );
}
