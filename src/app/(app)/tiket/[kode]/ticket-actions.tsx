"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/presentation/components/ui/select";
import { Textarea } from "@/presentation/components/ui/textarea";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStatus } from "@/core/entities/enums";
import { ALLOWED_ATTACHMENT_MIMES, formatBytes } from "@/core/services/tickets/attachment-policy";
import { Icon } from "@/presentation/components/icon";
import { Modal } from "@/presentation/components/modal";
import {
  uploadTicketAttachmentFile,
  useAssignTicket,
  useBidangHandlers,
  useChangeTicketStatus,
  useCloseTicket,
  useReplyTicket,
} from "@/presentation/hooks/use-tickets";

const ACCEPT_ATTACHMENTS = Array.from(ALLOWED_ATTACHMENT_MIMES).join(",");

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

function ErrorLine({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div style={{ fontSize: 12, color: "hsl(var(--feedback-danger))" }}>{msg}</div>
  );
}

/** Admin/super forward status transitions (sidebar). */
export function StatusControls({
  kode,
  status,
  canResolve,
}: {
  kode: string;
  status: TicketStatus;
  canResolve: boolean;
}) {
  const mutation = useChangeTicketStatus(kode);
  const [err, setErr] = useState<string | null>(null);

  async function run(next: TicketStatus) {
    setErr(null);
    try {
      await mutation.mutateAsync({ status: next });
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  const forward: TicketStatus | null =
    status === "BARU" ? "DIPROSES" : status === "DIPROSES" ? "SELESAI" : status === "TERTUNDA" ? "DIPROSES" : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      {forward &&
        (forward === "SELESAI" ? (
          <>
            <Button
              size="sm"
              variant="success"
              loading={mutation.isPending}
              disabled={!canResolve}
              onClick={() => run("SELESAI")}
            >
              <Icon name="check" size={14} /> Tandai Selesai
            </Button>
            {!canResolve && (
              <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))" }}>
                Berikan jawaban kepada pelapor sebelum menandai selesai.
              </div>
            )}
          </>
        ) : (
          <Button size="sm" loading={mutation.isPending} onClick={() => run(forward)}>
            Tandai {STATUS_CONFIG[forward].label}
          </Button>
        ))}
      {status !== "TERTUNDA" && (
        <Button size="sm" variant="outline" loading={mutation.isPending} onClick={() => run("TERTUNDA")}>
          Tunda
        </Button>
      )}
      <ErrorLine msg={err} />
    </div>
  );
}

/** Delegation picker — admin/super assigns the ticket to a bidang handler. */
export function AssignButton({ kode }: { kode: string }) {
  const { data: handlers, isLoading } = useBidangHandlers(kode);
  const mutation = useAssignTicket(kode);
  const [assigneeId, setAssigneeId] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function assign() {
    if (!assigneeId) return;
    setErr(null);
    try {
      await mutation.mutateAsync({ assigneeId });
      setAssigneeId("");
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
      <Select value={assigneeId || undefined} onValueChange={setAssigneeId}>
        <SelectTrigger>
          <SelectValue placeholder={isLoading ? "Memuat…" : "— Pilih penerima —"} />
        </SelectTrigger>
        <SelectContent>
          {(handlers ?? []).map((h) => (
            <SelectItem key={h.id} value={h.id}>
              {h.nama} · {h.role === "ADMIN" ? "Admin" : "Pegawai"}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button
        size="sm"
        loading={mutation.isPending}
        disabled={!assigneeId}
        onClick={assign}
      >
        <Icon name="user" size={14} /> Tugaskan
      </Button>
      <ErrorLine msg={err} />
    </div>
  );
}

export function ReplyBox({
  kode,
  isAdmin,
  leadingAction,
}: {
  kode: string;
  isAdmin: boolean;
  leadingAction?: ReactNode;
}) {
  const qc = useQueryClient();
  const mutation = useReplyTicket(kode);
  const [teks, setTeks] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function addFiles(picked: FileList | null) {
    if (!picked) return;
    setFiles((cur) => [...cur, ...Array.from(picked)]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeFile(idx: number) {
    setFiles((cur) => cur.filter((_, i) => i !== idx));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErr(null);
    try {
      const { eventId } = await mutation.mutateAsync(teks);
      if (files.length > 0) {
        setUploading(true);
        for (const file of files) {
          await uploadTicketAttachmentFile(kode, file, eventId);
        }
        await qc.invalidateQueries({ queryKey: ["tickets"] });
      }
      setTeks("");
      setFiles([]);
      formRef.current?.reset();
    } catch (error) {
      setErr(getErrorMessage(error));
    } finally {
      setUploading(false);
    }
  }

  const busy = mutation.isPending || uploading;

  return (
    <form ref={formRef} onSubmit={submit} className="t-replybox">
      <Textarea
        className="text-sm"
        style={{ minHeight: 80 }}
        placeholder={
          isAdmin ? "Tulis jawaban untuk pelapor…" : "Tambahkan komentar atau informasi…"
        }
        value={teks}
        onChange={(event) => setTeks(event.target.value)}
        required
      />

      {files.length > 0 && (
        <div className="t-attach-chips">
          {files.map((f, i) => (
            <span key={`${f.name}-${i}`} className="t-attach-chip" title={f.name}>
              <Icon name="paperclip" size={14} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {f.name}
              </span>
              <span style={{ color: "hsl(var(--content-tertiary))", fontSize: 11 }}>
                {formatBytes(f.size)}
              </span>
              <button
                type="button"
                onClick={() => removeFile(i)}
                aria-label={`Hapus ${f.name}`}
                style={{ background: "none", border: "none", cursor: "pointer", display: "flex", padding: 0, color: "inherit" }}
              >
                <Icon name="x" size={13} />
              </button>
            </span>
          ))}
        </div>
      )}

      <ErrorLine msg={err} />

      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={ACCEPT_ATTACHMENTS}
        onChange={(e) => addFiles(e.target.files)}
        style={{ display: "none" }}
      />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {leadingAction}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
          >
            <Icon name="paperclip" size={15} /> Lampirkan
          </Button>
        </div>
        <Button type="submit" loading={busy}>
          <Icon name="send" size={15} /> Kirim {isAdmin ? "Jawaban" : "Komentar"}
        </Button>
      </div>
    </form>
  );
}

function StarInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <span className="t-stars">
      {[1, 2, 3, 4, 5].map((n) => {
        const on = (hover || value) >= n;
        return (
          <span
            key={n}
            className={`t-star is-interactive${on ? " is-on" : ""}`}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onClick={() => onChange(n)}
          >
            <Icon name="star" size={24} style={{ fill: on ? "currentColor" : "none" }} />
          </span>
        );
      })}
    </span>
  );
}

/**
 * Reporter rating + close, presented in a modal. The trigger button is meant
 * to sit to the left of the composer's submit button (see ReplyBox leadingAction).
 */
export function RatingCloseTrigger({ kode }: { kode: string }) {
  const mutation = useCloseTicket(kode);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [ulasan, setUlasan] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function submit() {
    setErr(null);
    try {
      await mutation.mutateAsync({ rating, ulasan: ulasan.trim() || null });
      setOpen(false);
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <>
      <Button type="button" variant="success" onClick={() => setOpen(true)}>
        <Icon name="check" size={15} /> Konfirmasi &amp; Tutup Tiket
      </Button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        icon="check"
        title="Konfirmasi &amp; Tutup Tiket"
        desc="Beri penilaian atas penanganan tiket ini, lalu konfirmasi untuk menutupnya."
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)} disabled={mutation.isPending}>
              Batal
            </Button>
            <Button
              variant="success"
              onClick={submit}
              loading={mutation.isPending}
              disabled={!rating}
            >
              <Icon name="check" size={15} /> Konfirmasi &amp; Tutup
            </Button>
          </>
        }
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <Label className="text-sm">Penilaian:</Label>
            <StarInput value={rating} onChange={setRating} />
          </div>
          <div>
            <Label className="text-sm" htmlFor="tr-ulasan" style={{ marginBottom: 7 }}>
              Ulasan <span style={{ color: "hsl(var(--content-tertiary))", fontWeight: 400 }}>(opsional)</span>
            </Label>
            <Textarea
              className="text-sm"
              id="tr-ulasan"
              style={{ minHeight: 90 }}
              placeholder="Ceritakan singkat pengalaman penanganan tiket ini…"
              value={ulasan}
              onChange={(event) => setUlasan(event.target.value)}
            />
          </div>
          <ErrorLine msg={err} />
        </div>
      </Modal>
    </>
  );
}
