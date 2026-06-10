"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@bpsprovkaltara/design-system";

import {
  addReplyAction,
  assignToMeAction,
  changeStatusAction,
  closeWithRatingAction,
  type ActionState,
} from "@/application/tickets/actions";
import { STATUS_CONFIG } from "@/application/tickets/status";
import type { TicketStatus } from "@/generated/prisma/client";
import { Icon } from "@/presentation/components/icon";

const INITIAL: ActionState = { error: null };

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
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  const run = (next: TicketStatus) =>
    start(async () => {
      const r = await changeStatusAction(kode, next);
      setErr(r.error);
    });

  const forward: TicketStatus | null =
    status === "BARU" ? "DIPROSES" : status === "DIPROSES" ? "SELESAI" : status === "TERTUNDA" ? "DIPROSES" : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
      {forward &&
        (forward === "SELESAI" ? (
          <Button size="sm" variant="success" loading={pending} onClick={() => run("SELESAI")}>
            <Icon name="check" size={14} /> Tandai Selesai
          </Button>
        ) : (
          <Button size="sm" loading={pending} onClick={() => run(forward)}>
            Tandai {STATUS_CONFIG[forward].label}
          </Button>
        ))}
      {status !== "TERTUNDA" && (
        <Button size="sm" variant="outline" loading={pending} onClick={() => run("TERTUNDA")}>
          Tunda
        </Button>
      )}
      <ErrorLine msg={err} />
    </div>
  );
}

export function AssignButton({ kode }: { kode: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        className="t-link"
        style={{ fontSize: 12, marginTop: 8, background: "none", border: "none", padding: 0 }}
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await assignToMeAction(kode);
            setErr(r.error);
          })
        }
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
  const action = addReplyAction.bind(null, kode);
  const [state, formAction, pending] = useActionState(action, INITIAL);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="t-replybox">
      <textarea
        className="t-textarea"
        name="teks"
        style={{ minHeight: 80 }}
        placeholder={
          isAdmin ? "Tulis balasan untuk pelapor…" : "Tambahkan komentar atau informasi…"
        }
        required
      />
      <ErrorLine msg={state.error} />
      <div style={{ display: "flex", justifyContent: "flex-end" }}>
        <Button type="submit" loading={pending}>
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
  const action = closeWithRatingAction.bind(null, kode);
  const [state, formAction, pending] = useActionState(action, INITIAL);
  const [rating, setRating] = useState(0);

  return (
    <form
      action={formAction}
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
      <input type="hidden" name="rating" value={rating} />
      <textarea
        className="t-textarea"
        name="ulasan"
        style={{ minHeight: 70 }}
        placeholder="Ulasan singkat (opsional)…"
      />
      <ErrorLine msg={state.error} />
      <Button type="submit" variant="success" loading={pending} disabled={!rating}>
        <Icon name="check" size={15} /> Konfirmasi &amp; Tutup Tiket
      </Button>
    </form>
  );
}
