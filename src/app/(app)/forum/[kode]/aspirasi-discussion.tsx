"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Textarea } from "@/presentation/components/ui/textarea";

import { formatDate, formatRelative } from "@/application/format";
import { Icon } from "@/presentation/components/icon";
import { Avatar } from "@/presentation/components/ticket-atoms";
import { useNewKeys } from "@/presentation/hooks/use-new-keys";
import { ALERT_IN, FADE_IN, POP_IN, REVEAL } from "@/presentation/lib/motion-classes";
import {
  useAddForumComment,
  useForumComments,
  useMarkSolution,
  useToggleCommentVote,
  useToggleThreadVote,
} from "@/presentation/hooks/use-forum";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

/** Vote control for aspirasi — placed below post body, not in the page header. */
export function ThreadVoteButton({ kode, initialVotes }: { kode: string; initialVotes: number }) {
  const mutation = useToggleThreadVote(kode);
  const [votes, setVotes] = useState(initialVotes);
  const [voted, setVoted] = useState(false);

  async function toggle() {
    try {
      const res = await mutation.mutateAsync();
      setVotes(res.votes);
      setVoted(res.voted);
    } catch {
      /* non-critical */
    }
  }

  return (
    <button
      type="button"
      className={`t-aspirasi-vote${voted ? " is-voted" : ""}`}
      onClick={toggle}
      disabled={mutation.isPending}
      aria-label={`Dukung aspirasi ini (${votes} dukungan)`}
    >
      <Icon name="caretUp" size={16} />
      <span key={votes} className={POP_IN}>{votes}</span>
      <span>Dukung</span>
    </button>
  );
}

function CommentComposer({ kode, leadingAction }: { kode: string; leadingAction?: ReactNode }) {
  const mutation = useAddForumComment(kode);
  const [teks, setTeks] = useState("");
  const [err, setErr] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErr(null);
    try {
      await mutation.mutateAsync(teks);
      setTeks("");
    } catch (error) {
      setErr(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={submit} className="t-replybox">
      <Textarea
        className="text-sm"
        style={{ minHeight: 80 }}
        placeholder="Tulis komentar…"
        value={teks}
        onChange={(event) => setTeks(event.target.value)}
        required
      />
      {err && <div className={ALERT_IN} style={{ fontSize: 12, color: "hsl(var(--feedback-danger))" }}>{err}</div>}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>{leadingAction}</div>
        <Button type="submit" loading={mutation.isPending}>
          <Icon name="send" size={15} /> Kirim Komentar
        </Button>
      </div>
    </form>
  );
}

export function AspirasiDiscussion({
  kode,
  canDiscuss,
  canMarkSolution,
  leadingAction,
}: {
  kode: string;
  canDiscuss: boolean;
  canMarkSolution: boolean;
  leadingAction?: ReactNode;
}) {
  const { data: comments = [], isLoading } = useForumComments(kode);
  const isNewComment = useNewKeys(comments.map((c) => c.id), !isLoading);
  const voteComment = useToggleCommentVote(kode);
  const markSolution = useMarkSolution(kode);

  return (
    <div style={{ marginTop: 26 }}>
      <div
        className="t-meta-row__k"
        style={{ marginBottom: 16, display: "flex", alignItems: "center", gap: 8 }}
      >
        <span>Diskusi</span>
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
          {comments.length} komentar
        </span>
      </div>

      {isLoading ? (
        <div className="t-skel" style={{ width: "100%", height: 64 }} />
      ) : comments.length === 0 ? (
        <div style={{ fontSize: 13, color: "hsl(var(--content-tertiary))", padding: "0 0 8px" }}>
          Belum ada komentar. Jadilah yang pertama berdiskusi.
        </div>
      ) : (
        <div className={FADE_IN} style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18 }}>
          {comments.map((c) => (
            <div
              key={c.id}
              className={isNewComment(c.id) ? REVEAL : undefined}
              style={{
                background: c.solusi ? "hsl(var(--feedback-success-bg))" : "hsl(var(--surface-raised))",
                border: `1.5px solid ${c.solusi ? "hsl(var(--feedback-success))" : "hsl(var(--border-subtle))"}`,
                borderRadius: 12,
                padding: 16,
                boxShadow: "var(--shadow-xs)",
                transition: "var(--t-transition-ui-base)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
                <Avatar inisial={c.author.inisial} nama={c.author.nama} size={28} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <span style={{ fontWeight: 700, fontSize: 13.5, color: "hsl(var(--content-primary))" }}>
                      {c.author.nama}
                    </span>
                    {c.solusi && (
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          background: "hsl(var(--feedback-success) / .12)",
                          color: "hsl(var(--feedback-success))",
                          padding: "2px 7px",
                          borderRadius: 6,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                        }}
                      >
                        <Icon name="checkCircle" size={11} /> Solusi
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: 11.5, color: "hsl(var(--content-tertiary))", marginTop: 1 }}>
                    {formatRelative(c.createdAt)} · {formatDate(c.createdAt, true)}
                  </div>
                </div>
              </div>

              <div
                style={{
                  fontSize: 14,
                  color: "hsl(var(--content-primary))",
                  whiteSpace: "pre-wrap",
                  lineHeight: 1.6,
                }}
              >
                {c.teks}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 12 }}>
                <button
                  type="button"
                  onClick={() => voteComment.mutate(c.id)}
                  disabled={voteComment.isPending}
                  className="transition-[color,transform] duration-fast ease-out motion-safe:active:scale-95"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    background: "none",
                    border: "none",
                    padding: 0,
                    cursor: "pointer",
                    fontSize: 12.5,
                    fontWeight: 700,
                    color: c.hasVoted ? "hsl(var(--brand-primary))" : "hsl(var(--content-tertiary))",
                  }}
                >
                  <Icon name="caretUp" size={15} />{" "}
                  <span key={c.votes} className={POP_IN}>{c.votes}</span>
                </button>
                {canMarkSolution && (
                  <button
                    type="button"
                    onClick={() => markSolution.mutate({ commentId: c.id, solusi: !c.solusi })}
                    disabled={markSolution.isPending}
                    className="t-link"
                    style={{ background: "none", border: "none", padding: 0, fontSize: 12.5, cursor: "pointer" }}
                  >
                    {c.solusi ? "Batalkan solusi" : "Tandai sebagai solusi"}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {canDiscuss ? (
        <CommentComposer kode={kode} leadingAction={leadingAction} />
      ) : (
        leadingAction && (
          <div style={{ marginTop: 18, display: "flex", justifyContent: "flex-start" }}>
            {leadingAction}
          </div>
        )
      )}
    </div>
  );
}
