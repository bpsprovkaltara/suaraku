"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button, Label } from "@bpsprovkaltara/design-system";

import { PRIORITY_CONFIG } from "@/application/tickets/status";
import type { Priority } from "@/generated/prisma/client";
import { Icon, type IconName } from "@/presentation/components/icon";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import { useCreateTicket } from "@/presentation/hooks/use-tickets";

const STEPS = ["Kategori", "Detail", "Tinjau"] as const;
const PRIORITIES: Priority[] = ["RENDAH", "SEDANG", "TINGGI", "KRITIS"];

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

export function Wizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [slug, setSlug] = useState<string>("");
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [prioritas, setPrioritas] = useState<Priority>("SEDANG");
  const [lokasi, setLokasi] = useState("");
  const [error, setError] = useState<string | null>(null);

  const { data: kategoriRows = [], isLoading: kategoriLoading } = useKategoriList({ aktif: true });
  const { data: bidangRows = [] } = useBidangList();
  const createTicket = useCreateTicket();

  const bidangById = useMemo(
    () => new Map(bidangRows.map((bidang) => [bidang.id, bidang])),
    [bidangRows],
  );
  const kategori = useMemo(
    () =>
      kategoriRows.map((k) => {
        const bidang = bidangById.get(k.bidangId);
        return {
          ...k,
          bidangLabel: bidang?.label ?? "Bidang terkait",
          bidangColor: bidang?.color ?? "210 80% 45%",
        };
      }),
    [bidangById, kategoriRows],
  );

  const cat = kategori.find((k) => k.slug === slug);
  const step2Valid = judul.trim().length >= 5 && deskripsi.trim().length >= 15;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    try {
      const created = await createTicket.mutateAsync({
        kategoriSlug: slug,
        judul,
        deskripsi,
        prioritas,
        lokasi: lokasi.trim() || null,
      });
      router.push(`/tiket/${created.kode}?created=1`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="t-wizard">
      <Link href="/tiket-saya" className="t-back">
        <Icon name="arrowLeft" size={16} /> Kembali
      </Link>
      <div className="t-pagehead">
        <h1>Buat Tiket</h1>
        <p>Laporkan kendala atau permintaan Anda dalam tiga langkah.</p>
      </div>

      {/* step indicator */}
      <div className="t-steps">
        {STEPS.map((label, i) => (
          <div key={label} style={{ display: "contents" }}>
            <div className={`t-step${i === step ? " is-active" : i < step ? " is-done" : ""}`}>
              <span className="t-step__num">{i < step ? <Icon name="check" size={14} /> : i + 1}</span>
              <span className="t-step__lbl">{label}</span>
            </div>
            {i < STEPS.length - 1 && (
              <span className={`t-step__line${i < step ? " is-done" : ""}`} />
            )}
          </div>
        ))}
      </div>

      {/* Step 1 — category */}
      {step === 0 && (
        <>
          {kategoriLoading ? (
            <div className="t-panel" style={{ padding: 18 }}>Memuat kategori...</div>
          ) : (
            <div className="t-catgrid">
              {kategori.map((k) => (
                <button
                  key={k.slug}
                  type="button"
                  className={`t-catopt${slug === k.slug ? " is-sel" : ""}`}
                  onClick={() => setSlug(k.slug)}
                >
                  <span
                    className="t-catopt__ico"
                    style={{
                      background: `hsl(${k.bidangColor} / .12)`,
                      color: `hsl(${k.bidangColor})`,
                    }}
                  >
                    {k.icon && <Icon name={k.icon as IconName} size={19} />}
                  </span>
                  <div>
                    <h4>{k.label}</h4>
                    {k.deskripsi && <p>{k.deskripsi}</p>}
                  </div>
                </button>
              ))}
            </div>
          )}
          <div className="t-wizard__foot">
            <span />
            <Button type="button" disabled={!slug} onClick={() => setStep(1)}>
              Lanjut <Icon name="chevronRight" size={16} />
            </Button>
          </div>
        </>
      )}

      {/* Step 2 — detail */}
      {step === 1 && (
        <>
          <div className="t-field">
            <Label className="label" htmlFor="w-judul">
              Judul ringkas
            </Label>
            <input
              id="w-judul"
              className="t-textarea"
              style={{ minHeight: 0, height: 44 }}
              value={judul}
              onChange={(e) => setJudul(e.target.value)}
              placeholder="mis. Tidak bisa akses VPN dari rumah"
            />
            <div className="t-hintsm">Minimal 5 karakter.</div>
          </div>

          <div className="t-field">
            <Label className="label" htmlFor="w-desk">
              Deskripsi
            </Label>
            <textarea
              id="w-desk"
              className="t-textarea"
              value={deskripsi}
              onChange={(e) => setDeskripsi(e.target.value)}
              placeholder="Jelaskan kendala atau permintaan Anda selengkap mungkin…"
            />
            <div className="t-hintsm">Minimal 15 karakter.</div>
          </div>

          <div className="t-field">
            <Label className="label">Prioritas</Label>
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
            <Label className="label" htmlFor="w-lok">
              Lokasi <span style={{ fontWeight: 400 }}>(opsional)</span>
            </Label>
            <input
              id="w-lok"
              className="t-textarea"
              style={{ minHeight: 0, height: 44 }}
              value={lokasi}
              onChange={(e) => setLokasi(e.target.value)}
              placeholder="mis. Lantai 3, ruang pengolahan"
            />
          </div>

          <div className="t-wizard__foot">
            <Button type="button" variant="ghost" onClick={() => setStep(0)}>
              <Icon name="chevronLeft" size={16} /> Kembali
            </Button>
            <Button type="button" disabled={!step2Valid} onClick={() => setStep(2)}>
              Tinjau <Icon name="chevronRight" size={16} />
            </Button>
          </div>
        </>
      )}

      {/* Step 3 — review & submit */}
      {step === 2 && (
        <form onSubmit={submit}>
          <div className="t-review">
            <div className="t-review__row">
              <span className="t-review__k">Kategori</span>
              <span className="t-review__v">
                {cat?.label}{" "}
                <span style={{ color: "hsl(var(--content-tertiary))", fontWeight: 400 }}>
                  · ditangani {cat?.bidangLabel}
                </span>
              </span>
            </div>
            <div className="t-review__row">
              <span className="t-review__k">Judul</span>
              <span className="t-review__v">{judul}</span>
            </div>
            <div className="t-review__row">
              <span className="t-review__k">Prioritas</span>
              <span className="t-review__v">{PRIORITY_CONFIG[prioritas].label}</span>
            </div>
            {lokasi.trim() && (
              <div className="t-review__row">
                <span className="t-review__k">Lokasi</span>
                <span className="t-review__v">{lokasi}</span>
              </div>
            )}
            <div className="t-review__row">
              <span className="t-review__k">Deskripsi</span>
              <span className="t-review__v" style={{ whiteSpace: "pre-wrap" }}>
                {deskripsi}
              </span>
            </div>
          </div>

          {error && (
            <div style={{ marginTop: 12, fontSize: 13, color: "hsl(var(--feedback-danger))" }}>
              {error}
            </div>
          )}

          <div className="t-wizard__foot">
            <Button type="button" variant="ghost" onClick={() => setStep(1)} disabled={createTicket.isPending}>
              <Icon name="chevronLeft" size={16} /> Kembali
            </Button>
            <Button type="submit" loading={createTicket.isPending}>
              <Icon name="send" size={15} /> Kirim Tiket
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
