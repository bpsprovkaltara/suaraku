"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/presentation/components/ui/button";
import { Input } from "@/presentation/components/ui/input";
import { Label } from "@/presentation/components/ui/label";
import { Textarea } from "@/presentation/components/ui/textarea";

import { PRIORITY_CONFIG } from "@/application/tickets/status";
import {
  formatBytes,
  MAX_ATTACHMENTS_PER_TICKET,
  validateAttachmentInput,
} from "@/core/services/tickets/attachment-policy";
import type { Priority } from "@/core/entities/enums";
import { Icon, type IconName } from "@/presentation/components/icon";
import { CategoryGridSkeleton } from "@/presentation/components/skeleton";
import { useBidangList } from "@/presentation/hooks/use-bidang";
import { useKategoriList } from "@/presentation/hooks/use-kategori";
import { uploadTicketAttachmentFile, useCreateTicket } from "@/presentation/hooks/use-tickets";
import { SwitchReveal } from "@/presentation/components/switch-reveal";
import { ALERT_IN } from "@/presentation/lib/motion-classes";

const STEPS = ["Kategori", "Detail", "Tinjau"] as const;
const PRIORITIES: Priority[] = ["RENDAH", "SEDANG", "TINGGI", "KRITIS"];
const ATTACHMENT_ACCEPT =
  "image/jpeg,image/png,image/gif,image/webp,.pdf,.doc,.docx,.xls,.xlsx";

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Terjadi kesalahan. Coba lagi.";
}

function fileKey(file: File): string {
  return `${file.name}-${file.size}-${file.lastModified}`;
}

function useAttachmentPreviewUrls(files: File[]): Map<string, string> {
  const imageFiles = useMemo(
    () => files.filter((file) => file.type.startsWith("image/")),
    [files],
  );

  const previewUrls = useMemo(() => {
    const next = new Map<string, string>();
    for (const file of imageFiles) {
      next.set(fileKey(file), URL.createObjectURL(file));
    }
    return next;
  }, [imageFiles]);

  useEffect(() => {
    return () => {
      for (const url of previewUrls.values()) URL.revokeObjectURL(url);
    };
  }, [previewUrls]);

  return previewUrls;
}

function ReviewAttachmentList({
  files,
  previewUrls,
}: {
  files: File[];
  previewUrls: Map<string, string>;
}) {
  const images = files.filter((f) => previewUrls.has(fileKey(f)));
  const docs = files.filter((f) => !previewUrls.has(fileKey(f)));

  return (
    <div className="t-review-attach-wrap">
      {images.length > 0 && (
        <div className="t-review-img-grid">
          {images.map((file) => {
            const url = previewUrls.get(fileKey(file))!;
            return (
              <div key={fileKey(file)} className="t-review-img-item">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={file.name} className="t-review-img-thumb" />
                <span className="t-review-img-name">{file.name}</span>
              </div>
            );
          })}
        </div>
      )}
      {docs.length > 0 && (
        <ul className="t-attach-list t-review-attach-list">
          {docs.map((file) => (
            <li key={fileKey(file)} className="t-attach-item">
              <div className="t-attach-item__link" style={{ cursor: "default" }}>
                <span className="t-attach-icon">
                  <Icon name="fileText" size={18} />
                </span>
                <span className="t-attach-item__meta">
                  <span className="t-attach-item__name">{file.name}</span>
                  <span className="t-attach-item__sub">{formatBytes(file.size)}</span>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function WizardBack({ step, onBack }: { step: number; onBack: () => void }) {
  if (step === 0) {
    return (
      <Link href="/tiket-saya" className="t-back">
        <Icon name="arrowLeft" size={16} /> Kembali
      </Link>
    );
  }

  return (
    <button type="button" className="t-back" onClick={onBack}>
      <Icon name="arrowLeft" size={16} /> Kembali
    </button>
  );
}

export function Wizard() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [slug, setSlug] = useState<string>("");
  const [judul, setJudul] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [prioritas, setPrioritas] = useState<Priority>("SEDANG");
  const [lokasi, setLokasi] = useState("");
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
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
  const attachmentPreviewUrls = useAttachmentPreviewUrls(pendingFiles);

  function handleBack() {
    if (step === 2) setStep(1);
    else if (step === 1) setStep(0);
  }

  function addPendingFiles(incoming: File[]) {
    if (incoming.length === 0) return;
    setAttachmentError(null);

    const next = [...pendingFiles];
    for (const file of incoming) {
      const validationMsg = validateAttachmentInput({
        namaFile: file.name,
        mime: file.type || "application/octet-stream",
        size: file.size,
      });
      if (validationMsg) {
        setAttachmentError(validationMsg);
        return;
      }
      if (next.length >= MAX_ATTACHMENTS_PER_TICKET) {
        setAttachmentError(`Maksimal ${MAX_ATTACHMENTS_PER_TICKET} lampiran per tiket.`);
        return;
      }
      const duplicate = next.some(
        (f) => f.name === file.name && f.size === file.size && f.lastModified === file.lastModified,
      );
      if (!duplicate) next.push(file);
    }
    setPendingFiles(next);
  }

  function removePendingFile(index: number) {
    setPendingFiles((prev) => prev.filter((_, i) => i !== index));
    setAttachmentError(null);
  }

  function handleAttachmentInputChange(event: React.ChangeEvent<HTMLInputElement>) {
    addPendingFiles(Array.from(event.target.files ?? []));
    event.target.value = "";
  }

  function handleAttachmentDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragOver(false);
    addPendingFiles(Array.from(event.dataTransfer.files ?? []));
  }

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

      let uploadError: string | null = null;
      for (const file of pendingFiles) {
        try {
          await uploadTicketAttachmentFile(created.kode, file);
        } catch (err) {
          uploadError = getErrorMessage(err);
          break;
        }
      }

      router.push(`/tiket/${created.kode}?created=1${uploadError ? "&uploadError=1" : ""}`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <div className="t-wizard">
      <WizardBack step={step} onBack={handleBack} />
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

      <SwitchReveal switchKey={step}>
        {/* Step 1 — category */}
        {step === 0 && (
          <>
            {kategoriLoading ? (
              <CategoryGridSkeleton items={6} />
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
              <Label className="text-sm" htmlFor="w-judul">
                Judul ringkas
              </Label>
              <Input
                id="w-judul"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="mis. Tidak bisa akses VPN dari rumah"
              />
              <div className="t-hintsm">Minimal 5 karakter.</div>
            </div>

            <div className="t-field">
              <Label className="text-sm" htmlFor="w-desk">
                Deskripsi
              </Label>
              <Textarea
                className="text-sm"
                id="w-desk"
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan kendala atau permintaan Anda selengkap mungkin…"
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
              <Label className="text-sm" htmlFor="w-lok">
                Lokasi <span style={{ fontWeight: 400 }}>(opsional)</span>
              </Label>
              <Input
                id="w-lok"
                value={lokasi}
                onChange={(e) => setLokasi(e.target.value)}
                placeholder="mis. Lantai 3, ruang pengolahan"
              />
            </div>

            <div className="t-field">
              <Label className="text-sm">
                Lampiran <span style={{ fontWeight: 400 }}>(opsional)</span>
              </Label>
              <label
                htmlFor="w-attach"
                className={`t-dropzone${dragOver ? " is-active" : ""}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragOver(true);
                }}
                onDragLeave={() => setDragOver(false)}
                onDrop={handleAttachmentDrop}
              >
                <input
                  id="w-attach"
                  type="file"
                  multiple
                  accept={ATTACHMENT_ACCEPT}
                  className="sr-only"
                  onChange={handleAttachmentInputChange}
                />
                <span style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: "50%",
                      background: "hsl(var(--brand-primary) / .1)",
                      color: "hsl(var(--brand-primary))",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Icon name="paperclip" size={18} />
                  </span>
                  <span style={{ fontWeight: 600, color: "hsl(var(--content-primary))" }}>
                    Unggah dokumen atau foto
                  </span>
                  <span style={{ fontSize: 12, color: "hsl(var(--content-secondary))" }}>
                    PDF, Word, Excel, atau gambar (JPG/PNG). Maks. 10 MB per berkas.
                  </span>
                </span>
              </label>
              {attachmentError && (
                <div style={{ fontSize: 12, color: "hsl(var(--feedback-danger))", marginTop: 8 }}>
                  {attachmentError}
                </div>
              )}
              {pendingFiles.length > 0 && (
                <ul className="t-attach-list" style={{ marginTop: 12 }}>
                  {pendingFiles.map((file, index) => (
                    <li key={`${file.name}-${file.size}-${file.lastModified}`} className="t-attach-item">
                      <div className="t-attach-item__link" style={{ cursor: "default" }}>
                        <span className="t-attach-icon">
                          <Icon name="fileText" size={18} />
                        </span>
                        <span className="t-attach-item__meta">
                          <span className="t-attach-item__name">{file.name}</span>
                          <span className="t-attach-item__sub">{formatBytes(file.size)}</span>
                        </span>
                        <button
                          type="button"
                          className="t-attach-action"
                          aria-label={`Hapus ${file.name}`}
                          onClick={() => removePendingFile(index)}
                        >
                          <Icon name="x" size={14} />
                          Hapus
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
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
              {pendingFiles.length > 0 && (
                <div className="t-review__row t-review__row--stack">
                  <span className="t-review__k">Lampiran</span>
                  <span className="t-review__v">
                    {pendingFiles.length} berkas
                    <ReviewAttachmentList files={pendingFiles} previewUrls={attachmentPreviewUrls} />
                  </span>
                </div>
              )}
            </div>

            {error && (
              <div className={ALERT_IN} style={{ marginTop: 12, fontSize: 13, color: "hsl(var(--feedback-danger))" }}>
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
      </SwitchReveal>
    </div>
  );
}
