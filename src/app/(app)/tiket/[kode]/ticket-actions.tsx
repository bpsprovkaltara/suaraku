"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@bpsprovkaltara/design-system";

import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStatus } from "@/generated/prisma/client";
import { Icon } from "@/presentation/components/icon";
import {
  useAssignTicket,
  useChangeTicketStatus,
  useCloseTicket,
  useReplyTicket,
} from "@/presentation/hooks/use-tickets";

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
}: {
  kode: string;
  status: TicketStatus;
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
          <Button size="sm" variant="success" loading={mutation.isPending} onClick={() => run("SELESAI")}>
            <Icon name="check" size={14} /> Tandai Selesai
          </Button>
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

export function AssignButton({ kode }: { kode: string }) {
  const mutation = useAssignTicket(kode);
  const [err, setErr] = useState<string | null>(null);

  async function assign() {
    setErr(null);
    try {
      await mutation.mutateAsync();
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <>
      <button
        type="button"
        className="t-link"
        style={{ fontSize: 12, marginTop: 8, background: "none", border: "none", padding: 0 }}
        disabled={mutation.isPending}
        onClick={assign}
      >
        + Tugaskan ke saya
      </button>
      <ErrorLine msg={err} />
    </>
  );
}

export function ReplyBox({
  kode,
  isAdmin,
}: {
  kode: string;
  isAdmin: boolean;
}) {
  const mutation = useReplyTicket(kode);
  const [teks, setTeks] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErr(null);
    try {
      await mutation.mutateAsync(teks);
      setTeks("");
      formRef.current?.reset();
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} className="t-replybox">
      <textarea
        className="t-textarea"
        style={{ minHeight: 80 }}
        placeholder={
          isAdmin ? "Tulis balasan untuk pelapor…" : "Tambahkan komentar atau informasi…"
        }
        value={teks}
        onChange={(event) => setTeks(event.target.value)}
        required
      />
      <ErrorLine msg={err} />
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Button type="submit" loading={mutation.isPending}>
          <Icon name="send" size={15} /> Kirim Balasan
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

export function RatingClose({ kode }: { kode: string }) {
  const mutation = useCloseTicket(kode);
  const [rating, setRating] = useState(0);
  const [ulasan, setUlasan] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErr(null);
    try {
      await mutation.mutateAsync({
        rating,
        ulasan: ulasan.trim() || null,
      });
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <form
      onSubmit={submit}
      className="t-replybox"
      style={{ borderColor: "hsl(var(--feedback-success))" }}
    >
      <div style={{ fontWeight: 700, fontSize: 14, color: "hsl(var(--content-primary))" }}>
        Tiket telah diselesaikan admin
      </div>
      <div style={{ fontSize: 13, color: "hsl(var(--content-secondary))" }}>
        Beri penilaian dan konfirmasi untuk menutup tiket.
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 4 }}>
        <span style={{ fontSize: 13, fontWeight: 600 }}>Penilaian:</span>
        <StarInput value={rating} onChange={setRating} />
      </div>
      <textarea
        className="t-textarea"
        style={{ minHeight: 70 }}
        placeholder="Ulasan singkat (opsional)…"
        value={ulasan}
        onChange={(event) => setUlasan(event.target.value)}
      />
      <ErrorLine msg={err} />
      <Button type="submit" variant="success" loading={mutation.isPending} disabled={!rating}>
        <Icon name="check" size={15} /> Konfirmasi &amp; Tutup Tiket
      </Button>
    </form>
  );
}
