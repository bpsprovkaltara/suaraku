"use client";

import { useState } from "react";
import { Button, Label } from "@bpsprovkaltara/design-system";

import { ApiClientError } from "@/presentation/lib/api-client";
import { useSubmitAnonFeedback } from "@/presentation/hooks/use-anon-feedback";
import { Icon } from "@/presentation/components/icon";

const KATEGORI_CHIPS = ["Fasilitas", "Layanan", "Sistem", "SDM", "Lainnya"] as const;

export function FeedbackForm() {
  const [isi, setIsi] = useState("");
  const [kategori, setKategori] = useState<string | null>(null);

  const mutation = useSubmitAnonFeedback();

  function handleSubmit() {
    mutation.mutate({ isi: isi.trim(), kategoriBebas: kategori });
  }

  function handleReset() {
    setIsi("");
    setKategori(null);
    mutation.reset();
  }

  const errorMessage =
    mutation.error instanceof ApiClientError
      ? mutation.error.message
      : mutation.error instanceof Error
        ? mutation.error.message
        : null;

  if (mutation.isSuccess) {
    return (
      <div className="t-wizard">
        <div className="t-pagehead">
          <h1>Kritik &amp; Saran</h1>
          <p>Sampaikan masukan secara anonim — tanpa identitas, tanpa jejak.</p>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            padding: "40px 0",
            textAlign: "center",
          }}
        >
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: "50%",
              background: "hsl(var(--feedback-success) / .12)",
              color: "hsl(var(--feedback-success))",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="check" size={26} />
          </div>
          <div>
            <p style={{ fontWeight: 600, marginBottom: 4 }}>
              Masukan terkirim secara anonim.
            </p>
            <p style={{ color: "hsl(var(--content-tertiary))", fontSize: 14 }}>
              Terima kasih atas masukan Anda.
            </p>
          </div>
          <Button variant="ghost" onClick={handleReset}>
            Kirim lagi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="t-wizard">
      <div className="t-pagehead">
        <h1>Kritik &amp; Saran</h1>
        <p>Sampaikan masukan secara anonim — tanpa identitas, tanpa jejak.</p>
      </div>

      {/* Privacy banner */}
      <div
        style={{
          background: "hsl(var(--surface-overlay, var(--surface-secondary)))",
          border: "1px solid hsl(var(--border-subtle, var(--border)))",
          borderRadius: 8,
          padding: "10px 14px",
          display: "flex",
          alignItems: "flex-start",
          gap: 10,
          marginBottom: 4,
          fontSize: 13,
          color: "hsl(var(--content-secondary))",
        }}
      >
        <Icon
          name="shield"
          size={15}
          style={{ color: "hsl(var(--content-tertiary))", flexShrink: 0, marginTop: 1 }}
        />
        <span>
          Formulir ini sepenuhnya anonim. Identitas Anda tidak disimpan, tidak dilacak, dan tidak
          dapat dikaitkan dengan masukan ini.
        </span>
      </div>

      {/* Category chips */}
      <div className="t-field">
        <Label className="label">Kategori (opsional)</Label>
        <div className="t-priorow">
          {KATEGORI_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              className={`t-priochip${kategori === chip ? " is-sel" : ""}`}
              onClick={() => setKategori(kategori === chip ? null : chip)}
            >
              {chip}
            </button>
          ))}
        </div>
      </div>

      {/* Feedback textarea */}
      <div className="t-field">
        <Label className="label" htmlFor="ks-isi">
          Masukan Anda
        </Label>
        <textarea
          id="ks-isi"
          className="t-textarea"
          value={isi}
          onChange={(e) => setIsi(e.target.value)}
          placeholder="Tuliskan kritik, saran, atau masukan Anda di sini…"
        />
        <div className="t-hintsm">Minimal 5 karakter.</div>
      </div>

      {errorMessage && (
        <div style={{ marginTop: 4, fontSize: 13, color: "hsl(var(--feedback-danger))" }}>
          {errorMessage}
        </div>
      )}

      <div className="t-wizard__foot">
        <span />
        <Button
          onClick={handleSubmit}
          loading={mutation.isPending}
          disabled={isi.trim().length < 5}
        >
          <Icon name="send" size={15} /> Kirim Masukan
        </Button>
      </div>
    </div>
  );
}
