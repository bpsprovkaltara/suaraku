"use client";

import { useState } from "react";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";
import { useToast } from "@/presentation/hooks/use-toast";

import { ApiClientError } from "@/presentation/lib/api-client";
import { useSubmitAnonFeedback } from "@/presentation/hooks/use-anon-feedback";
import { useFeedbackKategoriList } from "@/presentation/hooks/use-feedback-kategori";
import { Icon } from "@/presentation/components/icon";

// Mirror src/shared/validations/anon-feedback.validation.ts — keep in sync.
const MIN = 5;
const MAX = 4000;

export function FeedbackForm() {
  const [isi, setIsi] = useState("");
  const [kategori, setKategori] = useState<string | null>(null);

  const { toast } = useToast();
  const mutation = useSubmitAnonFeedback();
  const { data: kategoriList = [] } = useFeedbackKategoriList({ aktif: true });

  const count = isi.length;
  const trimmedLen = isi.trim().length;
  const tooShort = trimmedLen > 0 && trimmedLen < MIN;
  const overMax = count > MAX;
  const remaining = MAX - count;
  const canSubmit = trimmedLen >= MIN && !overMax;

  function handleSubmit() {
    mutation.mutate(
      { isi: isi.trim(), kategoriBebas: kategori },
      {
        onSuccess: () =>
          toast({
            title: "Masukan terkirim secara anonim",
            description: "Terima kasih atas masukan Anda.",
          }),
      },
    );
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
          <h1>Ide dan Masukan</h1>
          <p>Sampaikan masukan secara anonim — tanpa identitas, tanpa jejak.</p>
        </div>

        <div className="t-success">
          <div className="t-success__ico">
            <Icon name="checkCircle" size={28} />
          </div>
          <div>
            <p className="t-success__title">Masukan terkirim secara anonim.</p>
            <p className="t-success__sub">
              Tidak ada yang dapat menautkan masukan ini kepada Anda.
            </p>
          </div>
          {kategori && <span className="t-labelchip">Kategori: {kategori}</span>}
          <Button variant="ghost" onClick={handleReset}>
            <Icon name="send" size={15} /> Kirim lagi
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="t-wizard">
      <div className="t-pagehead">
        <h1>Ide dan Masukan</h1>
        <p>Sampaikan masukan secara anonim — tanpa identitas, tanpa jejak.</p>
      </div>

      {/* Privacy banner */}
      <div className="t-anon-banner">
        <div className="t-anon-banner__ico">
          <Icon name="shield" size={20} />
        </div>
        <div>
          <h3>Sepenuhnya anonim</h3>
          <p>
            Identitas Anda tidak disimpan, tidak dilacak, dan tidak dapat
            dikaitkan dengan masukan ini.
          </p>
          <div className="t-anon-checks">
            <span className="t-anon-check">
              <Icon name="eyeOff" size={13} /> Tanpa identitas
            </span>
            <span className="t-anon-check">
              <Icon name="lock" size={13} /> Tanpa jejak perangkat
            </span>
            <span className="t-anon-check">
              <Icon name="calendar" size={13} /> Tanggal dibulatkan ke hari
            </span>
          </div>
        </div>
      </div>

      {/* Category chips */}
      {kategoriList.length > 0 && (
        <div className="t-field">
          <Label className="text-sm">Kategori (opsional)</Label>
          <div className="t-priorow t-priorow--wrap">
            {kategoriList.map((kat) => (
              <button
                key={kat.id}
                type="button"
                aria-pressed={kategori === kat.label}
                className={`t-priochip t-priochip--compact${kategori === kat.label ? " is-sel" : ""}`}
                onClick={() => setKategori(kategori === kat.label ? null : kat.label)}
              >
                {kat.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Feedback textarea */}
      <div className="t-field">
        <Label className="text-sm" htmlFor="ks-isi">
          Masukan Anda
        </Label>
        <Textarea
          className="text-sm"
          id="ks-isi"
          value={isi}
          onChange={(e) => setIsi(e.target.value)}
          placeholder="Tuliskan kritik, saran, atau masukan Anda di sini…"
          maxLength={MAX}
          aria-describedby="ks-hint ks-counter"
          aria-invalid={tooShort || undefined}
        />
        <div className="t-field__meta">
          <span id="ks-hint" className={`t-hintsm${tooShort ? " is-err" : ""}`}>
            {tooShort
              ? `Kurang ${MIN - trimmedLen} karakter lagi.`
              : "Minimal 5 karakter."}
          </span>
          <span
            id="ks-counter"
            aria-live="polite"
            className={`t-charcount${overMax ? " is-over" : remaining <= 200 ? " is-warn" : ""}`}
          >
            {count} / {MAX}
          </span>
        </div>
      </div>

      {errorMessage && (
        <div className="t-formerr">
          <Icon name="alert" size={15} />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="t-wizard__foot">
        <span />
        <Button
          onClick={handleSubmit}
          loading={mutation.isPending}
          disabled={!canSubmit}
        >
          <Icon name="send" size={15} /> Kirim Masukan
        </Button>
      </div>
    </div>
  );
}
